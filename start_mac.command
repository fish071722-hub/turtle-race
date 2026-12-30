#!/bin/bash
# Double-click to start the turtle race on this Mac.
cd "$(dirname "$0")" || exit 1
if [ -x /usr/bin/perl ]; then
  /usr/bin/caffeinate -di /usr/bin/perl server.pl
elif xcode-select -p >/dev/null 2>&1 || [ -x /opt/homebrew/bin/python3 ] || [ -x /usr/local/bin/python3 ]; then
  PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" /usr/bin/caffeinate -di python3 server.py
else
  echo "Perl 또는 Python 3가 필요합니다. https://www.python.org/downloads/ 에서 Python을 설치한 뒤 다시 열어 주세요."
fi
echo; read -r -p "Enter를 누르면 창을 닫습니다. "
