import hashlib
import json
import sqlite3
import tempfile
import unittest
import uuid
from contextlib import closing
from pathlib import Path

from database_content import CHAPTERS, TERMS
from engine import Store
from glossary import GLOSSARY, term_matches
from practice import BANK, chapter
from study_notes import ROOT, catalog, notes, page_guide, page_numbers
from teaching import plain


class CourseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.store = Store(ROOT / ".study-web-data")
        cls.decks = cls.store.listing()["decks"]

    def test_source_scope_and_complete_original_pages(self):
        self.assertEqual(len(self.decks), 14)
        self.assertEqual(sum(deck["page_count"] for deck in self.decks), 772)
        self.assertEqual(sum(deck["page_count"] for deck in self.decks if chapter(deck["filename"])), 699)
        self.assertEqual({chapter(deck["filename"]) for deck in self.decks if chapter(deck["filename"])}, set(CHAPTERS))
        for deck in self.decks:
            self.assertNotIn("5001", deck["filename"])
            source = self.store.files / (deck["id"] + ".pdf")
            self.assertEqual(hashlib.sha256(source.read_bytes()).hexdigest(), deck["sha256"])
            self.assertEqual(len(self.store.parsed(deck["id"])["slides"]), deck["page_count"])
            visual = self.store.root / "visuals" / deck["id"]
            self.assertEqual(len(list(visual.glob("page-*.png"))), deck["page_count"])
            self.assertEqual(len(list(visual.glob("thumb-*.jpg"))), deck["page_count"])
            self.assertEqual(json.loads((visual / "manifest.json").read_text())["pages"], deck["page_count"])
            self.assertTrue((visual / "original-layout.pdf").is_file())

    def test_notes_boundaries_and_direct_sources(self):
        sections = notes()
        self.assertEqual(len(sections), 107)
        self.assertEqual({section["chapter"] for section in sections}, set(CHAPTERS))
        self.assertEqual(len({section["id"] for section in sections}), len(sections))
        known = {deck["sha256"]: deck for deck in self.decks}
        for section in sections:
            self.assertTrue(section["markdown"])
            self.assertTrue(section["pages"])
            self.assertTrue(all(1 <= page <= known[section["sha256"]]["page_count"] for page in section["pages"]))
        self.assertEqual(page_numbers("连接（课件 p37–43、74）"), list(range(37,44)) + [74])
        self.assertTrue(all(section["deck_id"] for section in catalog(self.store)["sections"]))
        for deck in self.decks:
            if not chapter(deck["filename"]):
                continue
            for number in {1, deck["page_count"] // 2, deck["page_count"]}:
                page = self.store.page(deck["id"], number)
                self.assertIn("不是", page["study_guide"]["notice"])
                self.assertIsNone(page["translation"])

    def test_page_translations_are_bound_to_exact_source(self):
        from page_translations import aligned_translation, entries
        self.assertEqual(len(entries()), 772)
        translated = 0
        for deck in self.decks:
            for slide in self.store.parsed(deck['id'])['slides']:
                result = aligned_translation(deck, slide)
                self.assertEqual(result['page'], slide['number'])
                self.assertIn(result['status'], ('text_draft', 'original_chinese'))
                self.assertTrue(result['pairs'])
                if chapter(deck['filename']):
                    translated += 1
                    self.assertEqual(result['pairs'][0]['english'], slide['text'])
                for pair in result['pairs']:
                    self.assertTrue(pair['chinese'])
                    if 'deck_id' in pair:
                        origin = self.store.page(pair['deck_id'], pair['page'])
                        self.assertEqual(pair['english'], origin['text'])
                        self.assertEqual(pair['chinese'], origin['aligned_translation']['pairs'][0]['chinese'])
                changed = aligned_translation(deck, {**slide, 'text': slide['text'] + ' changed'})
                self.assertEqual(changed['status'], 'source_changed')
                self.assertEqual(changed['pairs'], [])
        self.assertEqual(translated, 699)
        report = json.loads((ROOT / 'translation-coverage.json').read_text())
        self.assertEqual(report['status_counts'], {'text_draft': 760, 'original_chinese': 12})
        self.assertEqual(len(report['chapters']), 12)
        self.assertTrue(all(entry['pages'] == entry['draft_pages'] for entry in report['chapters']))

    def test_glossary_examples_are_complete(self):
        self.assertEqual(len(TERMS), len(GLOSSARY))
        for term in GLOSSARY.values():
            explanation = plain(term)
            self.assertTrue(explanation["plain"])
            self.assertTrue(explanation["trap"])
            self.assertTrue(all(explanation["case"][key] for key in ("title", "scene", "steps", "caution")))
        self.assertTrue(any(term["id"] == "bcnf" for term in term_matches("BCNF decomposition")))
        self.assertFalse(any(term["id"] == "fd" for term in term_matches("abcdefdxyz")))

    def test_practice_coverage_source_and_no_answers_leaked(self):
        self.assertEqual(len(BANK), 64)
        self.assertEqual({question["chapter"] for question in BANK}, set(CHAPTERS))
        self.assertEqual(len({question["id"] for question in BANK}), 64)
        for deck in self.decks:
            questions = self.store.questions(deck["id"])
            self.assertTrue(questions)
            for question in questions:
                self.assertTrue(all(1 <= page <= deck["page_count"] for page in question["pages"]))
                if question["response_type"] == "choice":
                    self.assertEqual(len(question["options"]), 4)
                    self.assertIn(question["answer"], range(4))
            for question in self.store.public_questions(deck["id"]):
                self.assertNotIn("answer", question)
                self.assertNotIn("explanation", question)
                self.assertNotIn("tolerance", question)

    def test_grading_uses_disposable_database_only(self):
        with tempfile.TemporaryDirectory() as directory:
            temporary = Path(directory)
            with closing(sqlite3.connect(self.store.database)) as source, closing(sqlite3.connect(temporary / "study.sqlite3")) as target:
                source.backup(target)
            (temporary / "files").symlink_to(self.store.files, target_is_directory=True)
            store = Store(temporary)
            for deck in self.decks:
                for question in [question for question in store.questions(deck["id"]) if question["level"] != "热身"]:
                    answer = str(question["answer"]) if question["response_type"] == "numeric" else question["answer"]
                    attempt = str(uuid.uuid4())
                    result = store.answer(deck["id"], question["id"], answer, attempt)
                    self.assertTrue(result["correct"], question["prompt"])
                    self.assertEqual(store.answer(deck["id"], question["id"], answer, attempt), result)
            with store.connect() as connection:
                self.assertGreaterEqual(connection.execute("SELECT COUNT(*) FROM attempts").fetchone()[0], 64)

    def test_exercise_collection_links_to_correct_original(self):
        deck = next(deck for deck in self.decks if "原页合集" in deck["filename"])
        for number in (1, 30, 61):
            slide = self.store.parsed(deck["id"])["slides"][number - 1]
            guide = page_guide(deck, slide)
            self.assertTrue(guide)
            for section in guide["related"]:
                self.assertNotEqual(section["filename"], deck["filename"])


if __name__ == "__main__":
    unittest.main()
