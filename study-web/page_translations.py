import hashlib
import json
from functools import lru_cache
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent


@lru_cache(maxsize=1)
def entries():
    path = ROOT / 'sources' / 'page-translations.json'
    return json.loads(path.read_text(encoding='utf-8'))


def source_digest(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def aligned_translation(metadata, slide):
    key = f"{metadata['sha256']}:{slide['number']}"
    entry = entries().get(key)
    result = {'status': 'pending', 'page': slide['number'],
              'filename': metadata['filename'], 'pairs': [],
              'notice': '本页尚未完成准确译文；下方术语和章节补充不是本页翻译。'}
    if entry is None:
        return result
    if entry['source_sha256'] != source_digest(slide['text']):
        result.update(status='source_changed', notice='本页原文已变化，旧译文已隐藏，需重新核对。')
        return result
    status = entry.get('status', 'text_draft')
    result.update(status=status, pairs=entry['pairs'],
                  explanation=entry['explanation'], warnings=entry.get('warnings', []),
                  notice=('原资料为中文，此处为原文，不计新增翻译。' if status == 'original_chinese' else '本页中文译稿：已按文件、页码和原文校验绑定，不是章节概述。尚未完成全部逐句、图表与公式核校；代码和数值保留原文。'))
    return result
