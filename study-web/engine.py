import hashlib
import html
import json
import os
import random
import re
import shutil
import sqlite3
import sys
import threading
import uuid
import zipfile
from contextlib import contextmanager
from datetime import datetime
from pathlib import Path

from glossary import GLOSSARY, candidates, normalize, term_matches
from practice import build_questions
from teaching import plain
from curated import ORIGIN, for_deck
from assignments import catalog, questions as assignment_questions


STUDY = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(STUDY / ".tools"))
import base64


MAX_UPLOAD = 40 * 1024 * 1024
MAX_PAGES = 500


def now():
    return datetime.now().astimezone().isoformat(timespec="seconds")


def clean_name(filename):
    filename = str(filename).replace("\\", "/").split("/")[-1].strip()
    filename = "".join(char for char in filename if ord(char) >= 32)[:180]
    if not filename or Path(filename).suffix.lower() not in {".pptx", ".pdf"}:
        raise ValueError("请上传 .pptx 或 .pdf；旧 .ppt 请先另存为 PPTX/PDF。")
    return filename


def safe_zip(source):
    with zipfile.ZipFile(source) as archive:
        files = archive.infolist()
        if len(files) > 6000 or sum(item.file_size for item in files) > 180 * 1024 * 1024:
            raise ValueError("课件解压后的内容过大，请拆分后导入。")
        if "ppt/presentation.xml" not in archive.namelist():
            raise ValueError("文件不是有效的 PPTX 演示文稿。")
        for item in files:
            if item.file_size > 30 * 1024 * 1024:
                raise ValueError("课件包含过大的单个资源，请压缩图片后重试。")


def pictures(shapes, warnings, budget):
    from pptx.enum.shapes import MSO_SHAPE_TYPE

    result = []
    for shape in shapes:
        if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
            result.extend(pictures(shape.shapes, warnings, budget))
        elif shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
            image = shape.image
            if image.content_type in {"image/png", "image/jpeg", "image/gif"} and len(image.blob) < 4 * 1024 * 1024 and budget[0] + len(image.blob) < 24 * 1024 * 1024:
                budget[0] += len(image.blob)
                result.append({"src": "data:" + image.content_type + ";base64," + base64.b64encode(image.blob).decode("ascii"), "label": shape.name})
            else:
                warnings.append(f"图片 {shape.name} 格式或大小暂不支持，请查看原文件。")
        elif shape.has_chart:
            warnings.append("含原生图表；文字抽取不能还原完整图表，请查看原文件。")
    return result


def parse_deck(source, filename):
    slides = []
    if source.suffix.lower() == ".pptx":
        try:
            from build_bilingual_reader import effective_paragraphs, paragraph_html, plain_text
            from pptx import Presentation
        except ImportError as error:
            raise ValueError("导入新 PPTX 需先安装可选依赖：python portable.py --install-import。内置课件可直接阅读。") from error
        safe_zip(source)
        presentation = Presentation(source)
        if not presentation.slides or len(presentation.slides) > MAX_PAGES:
            raise ValueError(f"课件须包含 1 至 {MAX_PAGES} 页。")
        budget = [0]
        for number, slide in enumerate(presentation.slides, 1):
            paragraphs = list(effective_paragraphs(slide._element))
            paragraphs = [paragraph for paragraph in paragraphs if plain_text(paragraph).strip() not in {"", str(number)}]
            text = "\n".join(plain_text(paragraph) for paragraph in paragraphs)
            rendered = "".join("<p>" + paragraph_html(paragraph) + "</p>" for paragraph in paragraphs)
            warnings = []
            images = pictures(slide.shapes, warnings, budget)
            notes = ""
            if slide.has_notes_slide and slide.notes_slide.notes_text_frame is not None:
                notes = slide.notes_slide.notes_text_frame.text.strip()
            if not text.strip():
                warnings.append("未提取到正文；图片文字和扫描内容需要另行 OCR。")
            slides.append({"number": number, "title": next((line.strip() for line in text.splitlines() if line.strip()), f"第 {number} 页")[:140], "text": text[:60000], "html": rendered, "notes": notes[:20000], "pictures": images, "warnings": warnings})
    else:
        try:
            from pypdf import PdfReader
        except ImportError as error:
            raise ValueError("导入新 PDF 需先安装可选依赖：python portable.py --install-import。内置课件可直接阅读。") from error
        reader = PdfReader(source)
        if reader.is_encrypted:
            raise ValueError("暂不支持加密 PDF，请提供解密后的副本。")
        if not reader.pages or len(reader.pages) > MAX_PAGES:
            raise ValueError(f"PDF 须包含 1 至 {MAX_PAGES} 页。")
        for number, page in enumerate(reader.pages, 1):
            text = (page.extract_text() or "")[:60000]
            slides.append({"number": number, "title": next((line.strip() for line in text.splitlines() if line.strip()), f"第 {number} 页")[:140], "text": text, "html": "".join("<p>" + html.escape(line) + "</p>" for line in text.splitlines() if line.strip()), "notes": "", "pictures": [], "warnings": ["PDF 仅抽取文本；原版排版、图片与公式请打开原文件核对。"] + ([] if text.strip() else ["本页无可提取文本，可能需要 OCR。"])})
    return {"filename": filename, "slides": slides, "page_count": len(slides)}


class Store:
    def __init__(self, root):
        self.root = Path(root)
        self.root.mkdir(parents=True, exist_ok=True)
        self.root.chmod(0o700)
        self.files = self.root / "files"
        self.files.mkdir(exist_ok=True)
        self.database = self.root / "study.sqlite3"
        self.lock = threading.RLock()
        self.cache = {}
        with self.connect() as connection:
            connection.executescript("""
                CREATE TABLE IF NOT EXISTS decks (id TEXT PRIMARY KEY, filename TEXT NOT NULL, title TEXT NOT NULL, sha256 TEXT UNIQUE NOT NULL, page_count INTEGER NOT NULL, imported TEXT NOT NULL, archived INTEGER NOT NULL DEFAULT 0, position INTEGER NOT NULL DEFAULT 1);
                CREATE TABLE IF NOT EXISTS annotations (deck_id TEXT NOT NULL, page INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '', starred INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(deck_id,page));
                CREATE TABLE IF NOT EXISTS attempts (id TEXT PRIMARY KEY, deck_id TEXT NOT NULL, term_id TEXT NOT NULL, question_id TEXT NOT NULL, answer INTEGER NOT NULL, correct INTEGER NOT NULL, created TEXT NOT NULL, result TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS translations (deck_id TEXT NOT NULL, page INTEGER NOT NULL, content TEXT NOT NULL, origin TEXT NOT NULL, PRIMARY KEY(deck_id,page));
            """)
        self.database.chmod(0o600)

    @contextmanager
    def connect(self):
        connection = sqlite3.connect(self.database, timeout=15)
        connection.row_factory = sqlite3.Row
        try:
            with connection:
                yield connection
        finally:
            connection.close()

    def listing(self):
        with self.connect() as connection:
            decks = [dict(row) for row in connection.execute("SELECT * FROM decks WHERE archived=0 ORDER BY imported DESC,id")]
            total = connection.execute("SELECT COUNT(*) AS total, COALESCE(SUM(a.correct),0) AS correct FROM attempts a JOIN decks d ON a.deck_id=d.id WHERE d.archived=0").fetchone()
            notes = connection.execute("SELECT COUNT(*) FROM annotations a JOIN decks d ON a.deck_id=d.id WHERE a.starred=1 AND d.archived=0").fetchone()[0]
        return {"decks": decks, "attempts": total["total"], "correct": total["correct"], "bookmarks": notes, "mistakes": len(self.mistakes())}

    def import_bytes(self, filename, content):
        filename = clean_name(filename)
        if not content or len(content) > MAX_UPLOAD:
            raise ValueError("文件为空或超过 40 MB 限制。")
        if shutil.disk_usage(self.root).free < 120 * 1024 * 1024:
            raise ValueError("本机磁盘剩余空间不足 120 MB，请先清理空间。")
        digest = hashlib.sha256(content).hexdigest()
        with self.lock:
            with self.connect() as connection:
                existing = connection.execute("SELECT id FROM decks WHERE sha256=?", (digest,)).fetchone()
                if existing:
                    connection.execute("UPDATE decks SET archived=0 WHERE id=?", (existing["id"],))
                    return {"id": existing["id"], "duplicate": True}
            identifier = uuid.uuid4().hex
            temporary = self.files / (identifier + Path(filename).suffix.lower())
            temporary.write_bytes(content)
            temporary.chmod(0o600)
            parsed_path = self.files / (identifier + ".json")
            try:
                parsed = parse_deck(temporary, filename)
                parsed_path.write_text(json.dumps(parsed, ensure_ascii=False), encoding="utf-8")
                parsed_path.chmod(0o600)
                with self.connect() as connection:
                    connection.execute("INSERT INTO decks(id,filename,title,sha256,page_count,imported) VALUES(?,?,?,?,?,?)", (identifier, filename, Path(filename).stem, digest, parsed["page_count"], now()))
                    for number, page in for_deck(digest, parsed["page_count"]).items():
                        page["source"] = {"filename": filename, "page": number, "sha256": digest}
                        connection.execute("INSERT INTO translations VALUES(?,?,?,?)", (identifier, number, json.dumps(page, ensure_ascii=False), ORIGIN))
            except Exception:
                temporary.unlink(missing_ok=True)
                parsed_path.unlink(missing_ok=True)
                raise
            return {"id": identifier, "duplicate": False}

    def metadata(self, identifier):
        if not re.fullmatch(r"[a-f0-9]{32}", identifier):
            raise ValueError("课件编号无效。")
        with self.connect() as connection:
            row = connection.execute("SELECT * FROM decks WHERE id=? AND archived=0", (identifier,)).fetchone()
        if not row:
            raise LookupError("没有找到这份课件。")
        return dict(row)

    def parsed(self, identifier):
        self.metadata(identifier)
        with self.lock:
            if identifier not in self.cache:
                self.cache[identifier] = json.loads((self.files / (identifier + ".json")).read_text(encoding="utf-8"))
                while len(self.cache) > 6:
                    del self.cache[next(iter(self.cache))]
            return self.cache[identifier]

    def terms(self, identifier):
        entries = {}
        for slide in self.parsed(identifier)["slides"]:
            for term in term_matches(slide["text"] + "\n" + slide["notes"]):
                if term["id"] not in entries:
                    entries[term["id"]] = {key: value for key, value in term.items() if key != "position"}
                    entries[term["id"]].update(plain(term))
                    entries[term["id"]]["pages"] = []
                entries[term["id"]]["pages"].append(slide["number"])
        return list(entries.values())

    def detail(self, identifier):
        metadata = self.metadata(identifier)
        from practice import chapter
        metadata["chapter"] = chapter(metadata["filename"])
        parsed = self.parsed(identifier)
        metadata["assignment"] = catalog(metadata)
        with self.connect() as connection:
            annotations = {row["page"]: dict(row) for row in connection.execute("SELECT * FROM annotations WHERE deck_id=?", (identifier,))}
        return {**metadata, "slides": [{"number": slide["number"], "title": slide["title"], "warnings": len(slide["warnings"]), "starred": bool(annotations.get(slide["number"], {}).get("starred", 0))} for slide in parsed["slides"]], "terms": self.terms(identifier)}

    def page(self, identifier, number):
        metadata = self.metadata(identifier)
        if not 1 <= number <= metadata["page_count"]:
            raise ValueError("页码超出课件范围。")
        slide = dict(self.parsed(identifier)["slides"][number - 1])
        with self.connect() as connection:
            translated = connection.execute("SELECT content,origin FROM translations WHERE deck_id=? AND page=?", (identifier, number)).fetchone()
            annotation = connection.execute("SELECT note,starred FROM annotations WHERE deck_id=? AND page=?", (identifier, number)).fetchone()
        slide["translation"] = json.loads(translated["content"]) if translated else None
        slide["translation_origin"] = translated["origin"] if translated else None
        slide["annotation"] = dict(annotation) if annotation else {"note": "", "starred": 0}
        slide["terms"] = [term["id"] for term in term_matches(slide["text"] + "\n" + slide["notes"])]
        slide["candidates"] = candidates(slide["text"])
        from study_notes import page_guide
        slide["study_guide"] = page_guide(metadata, slide)
        from page_translations import aligned_translation
        slide["aligned_translation"] = aligned_translation(metadata, slide)
        return slide

    def save_translation(self, identifier, number, content, origin):
        self.page(identifier, number)
        with self.connect() as connection:
            connection.execute("INSERT INTO translations VALUES(?,?,?,?) ON CONFLICT(deck_id,page) DO UPDATE SET content=excluded.content,origin=excluded.origin", (identifier, number, json.dumps(content, ensure_ascii=False), origin))

    def position(self, identifier, number):
        self.page(identifier, number)
        with self.connect() as connection:
            connection.execute("UPDATE decks SET position=? WHERE id=?", (number, identifier))

    def annotate(self, identifier, number, note, starred):
        self.page(identifier, number)
        if not isinstance(note, str) or len(note) > 15000:
            raise ValueError("笔记过长，请限制在 15000 字以内。")
        with self.connect() as connection:
            connection.execute("INSERT INTO annotations VALUES(?,?,?,?) ON CONFLICT(deck_id,page) DO UPDATE SET note=excluded.note,starred=excluded.starred", (identifier, number, note, int(bool(starred))))

    def search(self, identifier, query):
        if not isinstance(query, str) or not 1 <= len(query.strip()) <= 160:
            raise ValueError("请输入 1–160 字的搜索内容。")
        term_ids = [term["id"] for term in term_matches(query)]
        needles = [normalize(query)] + [normalize(alias) for identifier in term_ids for alias in GLOSSARY[identifier]["aliases"]]
        results = []
        with self.connect() as connection:
            translations = {row["page"]: row["content"] for row in connection.execute("SELECT page,content FROM translations WHERE deck_id=?", (identifier,))}
        for slide in self.parsed(identifier)["slides"]:
            original = normalize(slide["text"] + "\n" + slide["notes"])
            translated = normalize(translations.get(slide["number"], ""))
            if any(needle in original or needle in translated for needle in needles):
                results.append({"page": slide["number"], "title": slide["title"], "quote": slide["text"][:340], "original_match": any(needle in original for needle in needles)})
        return results[:100]

    def questions(self, identifier, term_id=None):
        metadata = self.metadata(identifier)
        if catalog(metadata):
            return [question for question in assignment_questions(metadata) if not term_id or question["term_id"] == term_id]
        terms = self.terms(identifier)
        if term_id:
            terms = [term for term in terms if term["id"] == term_id]
        questions = build_questions(metadata, self.parsed(identifier)["slides"])
        if term_id:
            questions = [question for question in questions if question["term_id"] == term_id or term_id in question.get("concepts", [])]
        for term in terms:
            seed = metadata["sha256"] + ":" + term["id"]
            generator = random.Random(seed)
            other = [entry for key, entry in GLOSSARY.items() if key != term["id"]]
            distractors = generator.sample(other, 3)
            options = [{"id": entry["id"], "text": entry["definition"]} for entry in [term, *distractors]]
            generator.shuffle(options)
            questions.append({"id": hashlib.sha256(seed.encode()).hexdigest()[:20], "term_id": term["id"], "prompt": f"下面哪一项最符合 {term['name']}（{term['chinese']}）？", "options": [entry["text"] for entry in options], "answer": next(index for index, entry in enumerate(options) if entry["id"] == term["id"]), "explanation": term["definition"] + "\n" + term["example"], "pages": term["pages"], "kind": "术语热身 · 补充词典知识；出处只验证术语出现", "level": "热身", "response_type": "choice", "hint": "先回忆这个概念解决什么问题。"})
        return questions

    def public_questions(self, identifier, term_id=None):
        return [{key: value for key, value in question.items() if key not in {"answer", "explanation", "tolerance", "keyword"}} for question in self.questions(identifier, term_id)]

    def answer(self, identifier, question_id, selected, attempt_id):
        if not re.fullmatch(r"[a-f0-9-]{20,40}", str(attempt_id)):
            raise ValueError("答题提交无效。")
        self.metadata(identifier)
        question = next((question for question in self.questions(identifier) if question["id"] == question_id), None)
        if not question:
            raise ValueError("题目不存在或已过期，请重新打开练习。")
        if question["response_type"] == "numeric":
            import math
            if not isinstance(selected, str) or not re.fullmatch(r"[-+]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)", selected.strip()) or len(selected) > 40:
                raise ValueError("请填数值（概率请用小数，例如 0.25），不支持公式输入。")
            correct = math.isfinite(float(selected)) and abs(float(selected) - question["answer"]) <= question.get("tolerance", 0.001)
        else:
            if type(selected) is not int or selected not in range(4):
                raise ValueError("请选择一个选项。")
            correct = selected == question["answer"]
        result = {"correct": correct, "answer": question["answer"], "selected": selected, "explanation": question["explanation"], "pages": question["pages"], "term_id": question["term_id"], "attempt_id": attempt_id}
        with self.lock:
            with self.connect() as connection:
                old = connection.execute("SELECT * FROM attempts WHERE id=?", (attempt_id,)).fetchone()
                if old:
                    if old["deck_id"] != identifier or old["question_id"] != question_id or json.loads(old["result"])["selected"] != selected:
                        raise ValueError("重复提交的答题内容不一致。")
                    return json.loads(old["result"])
                connection.execute("INSERT INTO attempts VALUES(?,?,?,?,?,?,?,?)", (attempt_id, identifier, question["term_id"], question_id, selected, int(result["correct"]), now(), json.dumps(result, ensure_ascii=False)))
        return result

    def mistakes(self):
        with self.connect() as connection:
            rows = connection.execute("SELECT a.*,d.filename FROM attempts a JOIN decks d ON a.deck_id=d.id WHERE d.archived=0 AND a.rowid=(SELECT MAX(b.rowid) FROM attempts b WHERE b.deck_id=a.deck_id AND b.question_id=a.question_id) AND a.correct=0 ORDER BY a.rowid DESC").fetchall()
        return [{"deck_id": row["deck_id"], "filename": row["filename"], "term_id": row["term_id"], "term": GLOSSARY.get(row["term_id"], {}).get("chinese", "计算 / 应用题"), "created": row["created"], "question_id": row["question_id"]} for row in rows]

    def archive(self, identifier):
        self.metadata(identifier)
        with self.connect() as connection:
            connection.execute("UPDATE decks SET archived=1 WHERE id=?", (identifier,))

    def export_notes(self, identifier):
        metadata = self.metadata(identifier)
        with self.connect() as connection:
            rows = connection.execute("SELECT * FROM annotations WHERE deck_id=? ORDER BY page", (identifier,)).fetchall()
        text = f"# {metadata['filename']} — 我的笔记\n\n"
        text += "导出内容是用户笔记与书签，不是自动评定的掌握程度。\n\n"
        for row in rows:
            if row["note"] or row["starred"]:
                text += f"## 第 {row['page']} 页{' · 书签' if row['starred'] else ''}\n\n{row['note']}\n\n"
        return text

    def seed_existing(self):
        translations_path = STUDY / "SDSC5001/reader/translations.json"
        audit_path = STUDY / "SDSC5001/reader/build-audit.json"
        if not translations_path.exists() or not audit_path.exists():
            return
        translations = json.loads(translations_path.read_text())
        known = json.loads(audit_path.read_text())["deck_hashes"]
        for source in sorted((STUDY / "SDSC5001/materials/slides").glob("*.pptx")):
            if hashlib.sha256(source.read_bytes()).hexdigest() != known.get(source.name):
                continue
            imported = self.import_bytes(source.name, source.read_bytes())
            topic = "3" if "Topic 3 " in source.name else "4" if "Topic 4 " in source.name else None
            if not topic:
                continue
            for number, content in enumerate(translations[topic], 1):
                with self.connect() as connection:
                    exists = connection.execute("SELECT 1 FROM translations WHERE deck_id=? AND page=?", (imported["id"], number)).fetchone()
                if not exists:
                    self.save_translation(imported["id"], number, content, "existing-ai-reading")
