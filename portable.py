import argparse
import json
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
import webbrowser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit


ROOT = Path(__file__).resolve().parent
DATA = ROOT / '.study-web-data'


def prepare():
    if (DATA / 'study.sqlite3').is_file():
        return
    if DATA.exists():
        raise SystemExit('数据目录不完整，请先备份并重命名 .study-web-data，再重新启动。')
    seed = ROOT / 'bundled-data'
    if not (seed / 'study.sqlite3').is_file():
        raise SystemExit('内置课件不完整，请下载并解压整个仓库，而不是只下载网页代码。')
    with tempfile.TemporaryDirectory(prefix='.initialize-', dir=ROOT) as temporary:
        copied = Path(temporary) / 'data'
        shutil.copytree(seed, copied)
        copied.rename(DATA)
    DATA.chmod(0o700)


def running():
    try:
        details = json.loads((DATA / 'launch-info.json').read_text(encoding='utf-8'))
        address = urlsplit(details['url'])
        if address.scheme != 'http' or address.hostname != '127.0.0.1':
            return None
        token = parse_qs(address.query)['token'][0]
        request = urllib.request.Request(
            f'http://127.0.0.1:{address.port}/api/settings',
            headers={'X-Study-Token': token},
        )
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with opener.open(request, timeout=2) as response:
            if response.status == 200:
                return details['url']
    except (OSError, ValueError, KeyError):
        return None


def main():
    parser = argparse.ArgumentParser(description='知页 · DSC5003 课件阅读站')
    parser.add_argument('--no-browser', action='store_true')
    parser.add_argument('--prepare-only', action='store_true')
    arguments = parser.parse_args()
    prepare()
    if arguments.prepare_only:
        print('本地课件已初始化；未启动服务器。')
        return
    address = running()
    if not address:
        (DATA / 'launch-info.json').unlink(missing_ok=True)
        options = {'creationflags': subprocess.CREATE_NO_WINDOW} if sys.platform == 'win32' else {'start_new_session': True}
        with (DATA / 'server.log').open('ab') as output:
            process = subprocess.Popen(
                [sys.executable, str(ROOT / 'study-web/server.py'), '--port', '0', '--data-root', str(DATA)],
                cwd=ROOT, stdin=subprocess.DEVNULL, stdout=output, stderr=output, **options,
            )
        for attempt in range(60):
            time.sleep(0.2)
            address = running()
            if address or process.poll() is not None:
                break
    if not address:
        raise SystemExit('启动失败，请查看 .study-web-data/server.log。')
    if not arguments.no_browser:
        webbrowser.open(address)
    print('5003 课件阅读站已启动。以下地址仅限本机使用，请勿公开分享访问令牌。')
    print(address)


if __name__ == '__main__':
    main()
