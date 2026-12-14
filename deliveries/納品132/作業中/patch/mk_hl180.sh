#!/bin/bash
# 納品132：headless180 の作り方。headless179（納品131）を写し、版 4（ASC）・再開の直し（v4b）・説明の記録の直し（v4c）・危険度の blk の直し（v4d）・採用の決め方の結果の既定（v4e）・説明書きの直しを当てる。
# 使い方: bash mk_hl180.sh <headless179 のフォルダ> <作る先のフォルダ>
set -e; H=$(cd "$(dirname "$0")" && pwd); SRC=$1; DST=$2
rm -rf "$DST"; mkdir -p "$DST"; cp -r "$SRC"/. "$DST"/
python3 "$H/patch_v4.py" "$DST/headless-campaign.js" "$H/asc_funcs.js"
python3 "$H/patch_v4b.py" "$DST/headless-campaign.js"
python3 "$H/patch_v4c.py" "$DST/headless-campaign.js"
python3 "$H/patch_v4d.py" "$DST/headless-campaign.js"
python3 "$H/patch_v4e.py" "$DST/headless-campaign.js"
python3 "$H/patch_docs_v4.py" "$DST"
