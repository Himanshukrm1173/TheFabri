#!/bin/zsh
set -eu
umask 077
cd "$(dirname "$0")/.."
export PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin
base=http://127.0.0.1:5208
data="$PWD/../.customer-pages-data"
mkdir -p "$data/db"
if curl --noproxy '*' -fsS "$base/api/health" 2>/dev/null | grep -q 'THE FABRI'; then
  open "$base/faq/"
  exit
fi
if lsof -nP -iTCP:27058 -iTCP:5208 -sTCP:LISTEN; then
  echo 'Port 27058 or 5208 is already occupied. Existing services left untouched.'
  exit 1
fi
env -i PATH="$PATH" HOME="$data" mongod --bind_ip 127.0.0.1 --port 27058 --dbpath "$data/db" --logpath "$data/mongo.log" --logappend >"$data/start.log" 2>&1 &
db=$!
trap 'kill "$db" 2>/dev/null || true' EXIT
for i in {1..50}; do
  kill -0 "$db"
  if nc -z 127.0.0.1 27058; then break; fi
  sleep .3
done
kill -0 "$db"
if [[ "$#" == 0 ]]; then
  (sleep 3; open "$base/faq/") &
fi
env -i PATH="$PATH" HOME="$HOME" STUDIO_LOCAL_DIR="$data" PORT=5208 BIND_HOST=127.0.0.1 FABRI_REVIEW=1 STUDIO_ADMIN=local STUDIO_ASSISTANT_ENABLED=true STUDIO_DATABASE=off STUDIO_GMAIL_ACCESS_DIR="${PWD:h}/.studio-local/access" STUDIO_LOCAL_AI=off MONGO_URI=mongodb://127.0.0.1:27058/fabri_review node --env-file-if-exists="$data/enquiry-mail.env" backend/src/index.js
