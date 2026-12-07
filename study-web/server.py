import argparse
import hmac
import json
import re
import secrets
import threading
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

from ai import AI
from engine import MAX_UPLOAD, STUDY, Store
from visual import Visuals


PUBLIC = Path(__file__).parent / "public"


class AppServer(ThreadingHTTPServer):
    daemon_threads = True

    def __init__(self, address, store, token=None):
        super().__init__(address, Handler)
        self.store = store
        self.ai = AI()
        self.visuals = Visuals(store)
        self.token = token or secrets.token_urlsafe(32)
        self.import_lock = threading.Lock()


class Handler(BaseHTTPRequestHandler):
    server_version = "StudyLocal"

    def log_message(self, format, *args):
        return

    def send(self, body, content_type="application/json; charset=utf-8", status=200, attachment=None):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        if content_type.startswith("text/html"):
            self.send_header("Set-Cookie", f"study_session={self.server.token}; HttpOnly; SameSite=Strict; Path=/")
        self.send_header("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
        if attachment:
            from urllib.parse import quote
            self.send_header("Content-Disposition", "attachment; filename*=UTF-8''" + quote(attachment))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self.dispatch()

    def do_POST(self):
        self.dispatch()

    def dispatch(self):
        try:
            host = f"127.0.0.1:{self.server.server_port}"
            if self.headers.get("Host") != host:
                self.send({"error": "只允许本机地址访问。"}, status=403)
                return
            parsed = urlsplit(self.path)
            query = parse_qs(parsed.query)
            path = parsed.path
            if self.command == "GET" and path in {"/app.js", "/database.js", "/app.css", "/reader.css", "/database.css"}:
                self.send((PUBLIC / path[1:]).read_bytes(), "text/javascript; charset=utf-8" if path.endswith("js") else "text/css; charset=utf-8")
                return
            cookies = SimpleCookie()
            cookies.load(self.headers.get("Cookie", ""))
            session = cookies.get("study_session")
            token = self.headers.get("X-Study-Token", "") if path.startswith("/api/") else query.get("token", [session.value if session else ""])[0]
            if not hmac.compare_digest(token, self.server.token):
                self.send({"error": "访问凭证失效，请用桌面启动器重新打开。"}, status=401)
                return
            if self.command == "POST" and self.headers.get("Origin") != "http://" + host:
                self.send({"error": "请求来源不匹配。"}, status=403)
                return
            if self.command == "GET" and path == "/":
                body = (PUBLIC / "index.html").read_text().replace("__TOKEN__", self.server.token)
                self.send(body.encode(), "text/html; charset=utf-8")
                return
            store = self.server.store
            if self.command == "GET":
                thumbnail = re.fullmatch(r"/preview/([a-f0-9]{32})/([0-9]+)/thumb", path)
                if thumbnail:
                    identifier, number = thumbnail.groups()
                    self.server.visuals.image(identifier, int(number))
                    source = self.server.visuals.root / identifier / f"thumb-{int(number)}.jpg"
                    return self.send(source.read_bytes(), "image/jpeg")
                if path == "/api/library":
                    return self.send(store.listing())
                if path == "/api/guide":
                    from study_notes import catalog
                    return self.send(catalog(store))
                if path == "/api/settings":
                    return self.send(self.server.ai.status())
                if path == "/api/mistakes":
                    return self.send(store.mistakes())
                match = re.fullmatch(r"/api/decks/([a-f0-9]{32})(?:/(.*))?", path)
                if match:
                    identifier, action = match.groups()
                    if action is None:
                        return self.send(store.detail(identifier))
                    if re.fullmatch(r"pages/[0-9]+", action):
                        return self.send(store.page(identifier, int(action.split("/")[1])))
                    if action == "search":
                        return self.send(store.search(identifier, query.get("q", [""])[0]))
                    if action == "questions":
                        return self.send(store.public_questions(identifier, query.get("term_id", [None])[0]))
                    if action == "visual":
                        return self.send(self.server.visuals.status(identifier))
                    if action == "visual/pdf":
                        self.server.visuals.image(identifier, 1)
                        return self.send((self.server.visuals.root / identifier / "original-layout.pdf").read_bytes(), "application/pdf", attachment="原布局课件.pdf")
                    if re.fullmatch(r"visual/[0-9]+", action):
                        image = self.server.visuals.image(identifier, int(action.split("/")[1]))
                        return self.send(image.read_bytes(), "image/png")
                    if action == "source":
                        metadata = store.metadata(identifier)
                        source = store.files / (identifier + Path(metadata["filename"]).suffix.lower())
                        return self.send(source.read_bytes(), "application/octet-stream", attachment=metadata["filename"])
                    if action == "notes/export":
                        return self.send(store.export_notes(identifier).encode(), "text/markdown; charset=utf-8", attachment="我的课件笔记.md")
            if self.command == "POST":
                length_text = self.headers.get("Content-Length", "")
                if not length_text.isdigit() or self.headers.get("Transfer-Encoding"):
                    raise ValueError("请求必须包含有效的固定文件长度。")
                length = int(length_text)
                if length > (MAX_UPLOAD if path == "/api/import" else 100000):
                    return self.send({"error": "请求内容过大，文件限制 40 MB。"}, status=413)
                self.connection.settimeout(120)
                if path == "/api/import":
                    if not self.server.import_lock.acquire(blocking=False):
                        return self.send({"error": "正在导入其他文件，请稍后。"}, status=409)
                    try:
                        content = self.rfile.read(length)
                        if len(content) != length:
                            raise ValueError("文件传输不完整。")
                        return self.send(store.import_bytes(unquote(self.headers.get("X-Filename", "")), content))
                    finally:
                        self.server.import_lock.release()
                data = json.loads(self.rfile.read(length))
                if not isinstance(data, dict):
                    raise ValueError("请求格式无效。")
                if path == "/api/settings":
                    return self.send(self.server.ai.configure(data.get("key", ""), data.get("model", "")))
                match = re.fullmatch(r"/api/decks/([a-f0-9]{32})/(position|annotation|answer|archive|ai|visual)", path)
                if match:
                    identifier, action = match.groups()
                    if action == "visual":
                        return self.send(self.server.visuals.build(identifier))
                    if action in {"position", "annotation", "ai"}:
                        number = data.get("page")
                        if type(number) is not int:
                            raise ValueError("页码无效。")
                    if action == "position":
                        store.position(identifier, number)
                    elif action == "annotation":
                        store.annotate(identifier, number, data.get("note", ""), data.get("starred", False))
                    elif action == "answer":
                        return self.send(store.answer(identifier, data.get("question_id"), data.get("selected"), data.get("attempt_id")))
                    elif action == "archive":
                        store.archive(identifier)
                    elif action == "ai":
                        if data.get("consent") is not True:
                            raise ValueError("请先确认发送当前页文本及可能的 API 费用。")
                        slide = store.page(identifier, number)
                        result = self.server.ai.run(slide["text"], data.get("question", ""), data.get("action", "explain"))
                        if data.get("action") == "translate" and result["translation"]:
                            store.save_translation(identifier, number, {"translation": result["translation"], "explain": result["answer"], "warnings": result["warnings"]}, "api:" + result["model"])
                        return self.send(result)
                    return self.send({"ok": True})
            self.send({"error": "接口不存在。"}, status=404)
        except LookupError:
            self.send({"error": "没有找到课件。"}, status=404)
        except (ValueError, TypeError, KeyError, UnicodeError) as error:
            message = str(error) if isinstance(error, ValueError) and not isinstance(error, json.JSONDecodeError) else "请求参数格式无效。"
            self.send({"error": message[:300]}, status=400)
        except Exception:
            self.send({"error": "处理失败：文件可能损坏、格式不受支持或磁盘空间不足。原文件未修改。"}, status=500)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--data-root", type=Path, default=STUDY / ".study-web-data")
    arguments = parser.parse_args()
    store = Store(arguments.data_root)
    server = AppServer(("127.0.0.1", arguments.port), store)
    info = store.root / "launch-info.json"
    info.write_text(json.dumps({"url": f"http://127.0.0.1:{server.server_port}/?token={server.token}", "port": server.server_port}))
    info.chmod(0o600)
    print(f"课件复习助手已启动，本机端口 {server.server_port}。", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
