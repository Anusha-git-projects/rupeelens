#!/bin/sh
set -eu
if [ "${VERCEL_ENV:-}" = production ]; then
  if ! command -v uv >/dev/null; then
    python3 -m pip install --quiet --target /tmp/rl-tools uv
    export PATH="/tmp/rl-tools/bin:$PATH"
  fi
  uv run --python 3.12 --no-project --with-requirements requirements.txt --with httpx==0.28.1 python scripts/verify_host.py
fi
