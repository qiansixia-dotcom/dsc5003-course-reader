from database_content import TERMS


CASES = {identifier: {"title": title, "scene": scene, "steps": steps, "caution": caution}
         for identifier, name, chinese, aliases, definition, title, scene, steps, caution in TERMS}


def plain(term):
    example = CASES[term["id"]]
    return {"plain": example["scene"], "trap": example["caution"], "case": example}
