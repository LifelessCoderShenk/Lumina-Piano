#!/bin/zsh
cd "${0:A:h}/.."
if [[ -f .mac-tools/activate ]]; then source .mac-tools/activate; fi
if curl -fsS --max-time 2 http://127.0.0.1:5176/Studio/ 2>/dev/null | grep -q 'Performance Studio'; then
  open http://127.0.0.1:5176/Studio/
else
  node Studio/server.mjs
fi
