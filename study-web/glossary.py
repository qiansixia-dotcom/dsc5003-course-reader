import re
import unicodedata

from database_content import TERMS


def normalize(text):
    return unicodedata.normalize("NFKC", str(text)).casefold()


GLOSSARY = {
    identifier: {"id": identifier, "name": name, "chinese": chinese, "aliases": aliases,
                 "definition": definition, "example": scene}
    for identifier, name, chinese, aliases, definition, title, scene, steps, caution in TERMS
}


def term_matches(text):
    normalized = normalize(text)
    matches = []
    for entry in GLOSSARY.values():
        positions = []
        for alias in entry["aliases"]:
            pattern = re.escape(normalize(alias))
            if alias.isascii():
                pattern = r"(?<![a-z0-9])" + pattern + r"(?![a-z0-9])"
            found = re.search(pattern, normalized)
            if found:
                positions.append(found.start())
        if positions:
            matches.append({**entry, "position": min(positions)})
    return sorted(matches, key=lambda entry: entry["position"])


def candidates(text):
    known = {normalize(alias) for entry in GLOSSARY.values() for alias in entry["aliases"]}
    return list(dict.fromkeys(phrase for phrase in re.findall(r"\b[A-Z]{2,8}\b", text) if normalize(phrase) not in known and phrase not in {"DSC", "PDF", "SQL"}))[:12]
