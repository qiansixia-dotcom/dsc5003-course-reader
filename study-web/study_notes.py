import json
import re
from functools import lru_cache
from pathlib import Path

from database_content import CHAPTERS
from glossary import term_matches
from practice import chapter
from teaching import plain


ROOT = Path(__file__).resolve().parent.parent
DEFAULT_PAGES = {
    "4.1": [4,5,6,7,8,9], "4.2": [10,11,12,13,14], "4.3": [4,5,6,7],
    "4.4": [15,16,17], "4.6": [24,25,26,27,28,29,30,31],
    "4.12": list(range(63,75)), "4.15": [3],
    "5.1": list(range(4,14)), "5.2": list(range(7,14)),
    "5.3": list(range(14,25)), "5.4": list(range(25,35)),
    "6.1": list(range(4,10)), "6.2": list(range(10,15)),
    "6.5": [43,44,64,65], "6.6": list(range(57,65)),
    "6.8": [36,65], "6.9": [64,65],
    "7.1": list(range(4,18)), "7.3": [18], "7.4": list(range(19,28)), "7.5": list(range(29,39)),
    "8.1": list(range(6,14)), "8.3": list(range(15,20)), "8.4": [4,5,20,21], "8.5": [22],
    "9.1": [2,3,4,5], "9.2": list(range(6,14)), "9.3": [14,15,16,17],
    "9.4": list(range(18,25)), "9.9": list(range(42,48)), "9.10": [48,49,50],
    "10.1": list(range(3,12)), "10.2": [6,7,8,9,10], "10.4": [15,16,17,18],
    "10.5": list(range(19,26)), "10.8": [26,27,28], "10.11": [29,30,31,32],
    "11.1": list(range(3,11)), "11.2": list(range(11,26)), "11.4": list(range(26,33)),
    "11.5": list(range(33,40)), "11.7": list(range(53,68)),
    "12.1": list(range(4,21)), "12.2": list(range(22,38)) + list(range(46,59)),
    "12.6": [60], "12.7": [59,60], "12.8": [49,50,57,58,61],
}


def page_numbers(title):
    found = re.search(r"[（(][^）)]*?p(\d[^）)]*)[）)]", title, re.IGNORECASE)
    if not found:
        return None
    pages = []
    for token in re.findall(r"\d+(?:[–—-]\d+)?", found.group(1)):
        bounds = re.split(r"[–—-]", token)
        pages.extend(range(int(bounds[0]), int(bounds[-1]) + 1))
    return sorted(set(pages))


@lru_cache(maxsize=1)
def notes():
    audit = json.loads((ROOT / "import-audit.json").read_text(encoding="utf-8"))
    sources = {entry["chapter"]: entry for entry in audit if entry.get("chapter")}
    output = []
    for filename in ("基础三章中文讲义.md", "知识点完整版.md"):
        text = (ROOT / "sources" / filename).read_text(encoding="utf-8")
        sections = re.split(r"^### (\d+\.\d+) ([^\n]+)\n", text, flags=re.MULTILINE)
        for offset in range(1, len(sections), 3):
            identifier, title, body = sections[offset:offset + 3]
            number = int(identifier.split(".")[0])
            body = re.split(r"^## Topic ", body, maxsplit=1, flags=re.MULTILINE)[0].strip()
            pages = page_numbers(title)
            if pages is None:
                pages = DEFAULT_PAGES.get(identifier, [])
            source = sources[number]
            if any(page < 1 or page > source["pages"] for page in pages):
                raise ValueError("讲义页码越界：" + identifier)
            output.append({"id": identifier, "chapter": number, "title": title,
                           "markdown": body, "pages": pages, "filename": source["filename"],
                           "sha256": source["sha256"], "guide_source": filename})
    return output


def catalog(store):
    decks = store.listing()["decks"]
    identifiers = {deck["sha256"]: deck["id"] for deck in decks}
    return {"sections": [{**section, "deck_id": identifiers.get(section["sha256"])} for section in notes()],
            "chapters": [{"number": number, "title": content[0], "intro": content[1], "scene": content[2]} for number, content in CHAPTERS.items()],
            "notice": "讲义是中文教学解读，不是逐页逐句全文翻译。原有小抄中的扩展内容保留原标注；实际考纲和考试形式尚未核实。"}


def page_guide(metadata, slide):
    number = chapter(metadata["filename"])
    if number is None:
        if "原页合集" not in metadata["filename"]:
            return None
        index = json.loads((ROOT / "sources/exercise-source-index.json").read_text(encoding="utf-8"))
        references = [entry for entry in index if entry["collection_page"] == slide["number"]]
        related = []
        for entry in references:
            related.extend(section for section in notes() if section["chapter"] == entry["topic"] and entry["source_page"] in section["pages"])
        related = list({section["id"]: section for section in related}.values())
        terms = [{**term, **plain(term)} for term in term_matches(slide["text"])]
        return {"chapter": references[0]["topic"] if references else 4,
                "chapter_title": "原课件练习 · 看原题条件，再查中文解题思路",
                "intro": "一页可能包含两张原课件，请先核对题目中的表、图、条件与原页标记。",
                "scene": "练习合集像把各章例题装订在一本册子；相关讲义和下方页码会带回各章原始PDF，不把合集页码与原课件页码混用。",
                "terms": terms[:6], "related": related,
                "notice": "讲解来自对应章节复习讲义，非老师认证标准答案；原题缺少的条件不会擅自补成唯一结论。"}
    title, intro, scene = CHAPTERS[number]
    terms = [{**term, **plain(term)} for term in term_matches(slide["text"])]
    related = [section for section in notes() if section["chapter"] == number and slide["number"] in section["pages"]]
    return {"chapter": number, "chapter_title": title, "intro": intro, "scene": scene,
            "terms": terms[:6], "related": related,
            "notice": "右侧为关联中文讲解与生活例子，不是本页逐句全文译文；标题和图表仍请与左侧原页核对。"}
