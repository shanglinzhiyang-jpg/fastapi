#!/bin/bash
# Package deliverables. Run after report.py.
set -e
SP=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
D=$SP/out/deliver
cp $SP/out/dot-npb.P3.html $D/dot-npb.html
for p in P0 P1 P2; do cp $SP/out/dot-npb.$p.html $D/dot-npb.$p.html; done
cd $D
python3 -I $SP/harness/report.py $SP/out $D
sha256sum dot-npb.html dot-npb.P0.html dot-npb.P1.html dot-npb.P2.html > SHA256SUMS.txt
echo "fc2352919363528ecb49ad0fab1912704c571df0fce7b50b4553b6ed480ebbf6  （元の dot-npb.html）" >> SHA256SUMS.txt
rm -f *.zip
zip -q -9 "DOT-NPB_TEAM_MANAGEMENT_AI_v1.5_最終版.zip" dot-npb.html 変更報告書_TEAM_MANAGEMENT_AI_v1.5.md 検証結果_受入試験84項目.md 受入試験84項目_一覧.md 仕様書v1.5_全45ページ_復元テキスト.md 仕様書v1.5_15-45ページ_復元版.pdf 画面_*.png SHA256SUMS.txt
zip -q -9 "DOT-NPB_TEAM_MANAGEMENT_AI_v1.5_段階別成果物_P0-P2.zip" dot-npb.P0.html dot-npb.P1.html dot-npb.P2.html SHA256SUMS.txt
mkdir -p src && cp -r $SP/build src/build && cp -r $SP/harness src/harness && rm -rf src/harness/node_modules && cp $SP/out/manifest.*.json src/ 2>/dev/null || true
(cd src && zip -q -9 -r "../DOT-NPB_TEAM_MANAGEMENT_AI_v1.5_ソース（ビルド・試験）.zip" .)
rm -rf src
ls -la *.zip
