import hashlib
import json
import sqlite3
from pathlib import Path


ROOT = Path(__file__).resolve().parent


def main():
    manifest = json.loads((ROOT / '文件校验.json').read_text(encoding='utf-8'))
    for relative, expected in manifest.items():
        source = ROOT / relative
        if hashlib.sha256(source.read_bytes()).hexdigest() != expected:
            raise SystemExit(f'文件校验失败：{relative}')
    seed = ROOT / 'bundled-data'
    with sqlite3.connect((seed / 'study.sqlite3').as_uri() + '?mode=ro', uri=True) as connection:
        connection.row_factory = sqlite3.Row
        decks = connection.execute('SELECT * FROM decks').fetchall()
        tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if tables != {'decks'} or len(decks) != 14 or sum(deck['page_count'] for deck in decks) != 772:
            raise SystemExit('课件数量或干净数据库结构不符合预期。')
        for deck in decks:
            if deck['position'] != 1:
                raise SystemExit('内置数据库不能包含个人阅读进度。')
            original = seed / 'files' / (deck['id'] + '.pdf')
            if hashlib.sha256(original.read_bytes()).hexdigest() != deck['sha256']:
                raise SystemExit(f"课件 PDF 校验失败：{deck['filename']}")
            parsed = json.loads((seed / 'files' / (deck['id'] + '.json')).read_text(encoding='utf-8'))
            if len(parsed['slides']) != deck['page_count']:
                raise SystemExit('原文索引页数不匹配。')
            visual = seed / 'visuals' / deck['id']
            for number in range(1, deck['page_count'] + 1):
                for filename in (f'page-{number}.png', f'thumb-{number}.jpg'):
                    if not (visual / filename).is_file():
                        raise SystemExit(f'缺少原页资源：{filename}')
            if not (visual / 'original-layout.pdf').is_file():
                raise SystemExit('缺少原布局 PDF。')
    print(f'校验通过：{len(manifest)} 个文件；14 份资料、772 页；无个人学习记录。')


if __name__ == '__main__':
    main()
