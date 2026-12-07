import json
import platform
import re
import shutil
import subprocess
import tempfile
import threading
from pathlib import Path



ROOT = Path(__file__).resolve().parent
PDF_RENDERER = ROOT / "bin/render-pdf"


def restore_embedded_rasters(source, document, directory):
    from lxml import etree
    from pptx import Presentation
    from pptx.enum.shapes import MSO_SHAPE_TYPE
    from embedded_raster import png_in_metafile

    presentation = Presentation(source)
    slides = document.xpath('//div[contains(concat(" ",normalize-space(@class)," ")," slide ")]')
    if len(slides) != len(presentation.slides):
        raise ValueError("预览与源课件页数不一致。")
    restored = []
    for number, (slide, element) in enumerate(zip(presentation.slides, slides), 1):
        for shape in slide.shapes:
            if shape.shape_type != MSO_SHAPE_TYPE.PICTURE or shape.image.ext not in {"emf", "wmf"} or shape.rotation:
                continue
            raster = png_in_metafile(shape.image.blob)
            if raster is None:
                continue
            filename = f"Attachment{900000 + len(restored)}.png"
            if (directory / filename).exists():
                raise ValueError("恢复图片的文件名冲突，已停止。")
            (directory / filename).write_bytes(raster)
            frame = etree.SubElement(element, "div")
            frame.set("style", f"position:absolute;overflow:hidden;left:{100 * shape.left / presentation.slide_width}%;top:{100 * shape.top / presentation.slide_height}%;width:{100 * shape.width / presentation.slide_width}%;height:{100 * shape.height / presentation.slide_height}%;")
            image = etree.SubElement(frame, "img", src=filename)
            width = 1 - shape.crop_left - shape.crop_right
            height = 1 - shape.crop_top - shape.crop_bottom
            if width <= 0 or height <= 0:
                raise ValueError("嵌入图片裁剪范围无效。")
            image.set("style", f"position:absolute;max-width:none;width:{100 / width}%;height:{100 / height}%;left:{-100 * shape.crop_left / width}%;top:{-100 * shape.crop_top / height}%;")
            restored.append({"page": number, "shape": shape.name})
    return restored


def run(arguments, timeout=180):
    result = subprocess.run([str(argument) for argument in arguments], capture_output=True, timeout=timeout)
    if result.returncode:
        raise ValueError("本机原页转换未成功；可从 PPT 软件导出 PDF 后导入。")
    return result.stdout.decode(errors="replace")


def render(source, destination, count):
    from lxml import html
    from pypdf import PdfReader
    from PIL import Image

    if not PDF_RENDERER.exists():
        raise ValueError("本机 PDF 渲染工具尚未准备好。")
    with tempfile.TemporaryDirectory(prefix="zhiye-render-") as temporary:
        work = Path(temporary)
        output = work / "pages"
        output.mkdir()
        restored = []
        if source.suffix.lower() == ".pdf":
            rendered_count = int(run([PDF_RENDERER, source, output]).strip())
            renderer = "macOS PDFKit · PDF 原页栅格化"
            if rendered_count != count:
                raise ValueError("PDF 页数核验未通过。")
            shutil.copyfile(source, output / "original-layout.pdf")
        else:
            run(["/usr/bin/qlmanage", "-p", "-o", work, source])
            preview = next(work.glob("*.qlpreview/Preview.html"), None)
            if preview is None or preview.stat().st_size > 20 * 1024 * 1024:
                raise ValueError("系统未生成可用的 PPT 预览。请用 WPS/PowerPoint 导出 PDF。")
            document = html.fromstring(preview.read_bytes())
            for element in list(document.iter()):
                if element.tag not in {"html", "head", "body", "meta", "style", "div", "p", "span", "br", "b", "i", "u", "sup", "sub", "table", "thead", "tbody", "tr", "td", "th", "img", "a"}:
                    element.drop_tree()
                    continue
                for attribute in list(element.attrib):
                    if attribute.lower().startswith("on") or attribute in {"href", "srcset", "http-equiv"}:
                        del element.attrib[attribute]
                if element.tag == "img":
                    filename = element.get("src", "")
                    if not re.fullmatch(r"Attachment[0-9]+\.(png|jpe?g|gif|pdf)", filename, re.IGNORECASE):
                        raise ValueError("系统预览包含未知资源引用，已停止。")
                    resource = preview.parent / filename
                    if resource.suffix.lower() == ".pdf":
                        target = work / (resource.stem + "-raster")
                        run([PDF_RENDERER, resource, target])
                        raster = preview.parent / (resource.stem + "-rendered.png")
                        shutil.copyfile(target / "page-1.png", raster)
                        element.set("src", raster.name)
                for value in [element.get("style", ""), element.text or "" if element.tag == "style" else ""]:
                    for resource in re.findall(r"url\(['\"]?([^)'\"]+)", value, re.IGNORECASE):
                        if not re.fullmatch(r"Attachment[0-9]+\.(png|jpe?g|gif)", resource, re.IGNORECASE):
                            raise ValueError("预览样式包含未知资源，已停止。")
                    if re.search(r"@import|https?://|javascript:", value, re.IGNORECASE):
                        raise ValueError("预览样式包含不允许的内容。")
            restored = restore_embedded_rasters(source, document, preview.parent)
            preview.write_bytes(html.tostring(document, encoding="utf-8"))
            run(["node", ROOT / "render_slides.cjs", preview, output, count], timeout=300)
            renderer = "macOS Quick Look 原布局预览 · Chromium 渲染"
        if len(PdfReader(output / "original-layout.pdf").pages) != count:
            raise ValueError("生成 PDF 页数不一致，未发布预览。")
        if len(list(output.glob("page-*.png"))) != count:
            raise ValueError("转换页面不完整，未使用不完整的预览。")
        for number in range(1, count + 1):
            with Image.open(output / f"page-{number}.png") as image:
                image.thumbnail((180, 140))
                image.convert("RGB").save(output / f"thumb-{number}.jpg", quality=75)
        manifest = {"pages": count, "renderer": renderer, "restored_rasters": restored, "boundary": "原布局预览不是 PowerPoint 官方渲染；字体、动画与复杂对象仍可能不同。静态画面不支持直接选词，搜索与术语基于抽取文本。"}
        (output / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False))
        if destination.exists():
            shutil.rmtree(destination)
        shutil.copytree(output, destination)
        return manifest


class Visuals:
    def __init__(self, store):
        self.store = store
        self.root = store.root / "visuals"
        self.root.mkdir(mode=0o700, exist_ok=True)
        self.lock = threading.Lock()
        self.jobs = {}

    def status(self, identifier):
        self.store.metadata(identifier)
        manifest = self.root / identifier / "manifest.json"
        if manifest.exists():
            return {"status": "ready", **json.loads(manifest.read_text())}
        with self.lock:
            return dict(self.jobs.get(identifier, {"status": "missing"}))

    def build(self, identifier):
        metadata = self.store.metadata(identifier)
        existing = self.status(identifier)
        if existing["status"] in {"ready", "building"}:
            return existing
        if platform.system() != "Darwin":
            raise ValueError("内置课程原页可直接看。当前系统暂不支持生成新课件原页，请用 PowerPoint/WPS 导出 PDF 后在阅读器外打开对照；文字导入与练习不受影响。")
        with self.lock:
            if any(job["status"] == "building" for job in self.jobs.values()):
                raise ValueError("另有课件正在生成原页，请稍后再试。")
            self.jobs[identifier] = {"status": "building"}
        def worker():
            try:
                source = self.store.files / (identifier + Path(metadata["filename"]).suffix.lower())
                render(source, self.root / identifier, metadata["page_count"])
                with self.lock:
                    self.jobs[identifier] = {"status": "ready"}
            except Exception:
                with self.lock:
                    self.jobs[identifier] = {"status": "failed", "error": "原页转换失败；可用 WPS / PowerPoint 导出 PDF 后导入。不影响文字阅读、笔记与练习。"}
        threading.Thread(target=worker, daemon=True).start()
        return {"status": "building"}

    def image(self, identifier, number):
        metadata = self.store.metadata(identifier)
        if not 1 <= number <= metadata["page_count"] or self.status(identifier)["status"] != "ready":
            raise LookupError("原页未生成。")
        return self.root / identifier / f"page-{number}.png"
