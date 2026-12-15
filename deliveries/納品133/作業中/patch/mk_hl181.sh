#!/bin/bash
# 納品133：headless181 の作り方。headless180（納品132、固めたもの）を写し、版 5（patch_v5）と、版 5 の部品の既定（patch_v5e）・説明書きの直し（patch_docs_v5）を当てる。
# 使い方: bash mk_hl181.sh <headless180 のフォルダ> <作る先のフォルダ>
set -e; H=$(cd "$(dirname "$0")" && pwd); SRC=$1; DST=$2
rm -rf "$DST"; mkdir -p "$DST"; cp -r "$SRC"/. "$DST"/
python3 "$H/patch_v5.py" "$DST/headless-campaign.js"
for x in patch_v5b.py patch_v5c.py patch_v5d.py patch_v5e.py; do [ -f "$H/$x" ] && python3 "$H/$x" "$DST/headless-campaign.js"; done
[ -f "$H/patch_docs_v5.py" ] && python3 "$H/patch_docs_v5.py" "$DST"
node -e "require('$DST/headless-campaign.js')" && echo BUILD_OK
