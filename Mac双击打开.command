#!/bin/sh
cd "$(dirname "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then
    python3 启动5003.py
else
    echo "需要先安装 Python 3.10 或更新版本，再重新双击。"
fi
if [ "$?" != 0 ]; then echo "启动失败，请查看上面的提示。"; fi
printf '
按回车关闭此窗口（网页服务仍会运行）...'
read reply
