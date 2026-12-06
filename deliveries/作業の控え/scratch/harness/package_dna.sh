#!/bin/bash
# Package FRANCHISE DNA deliverables (P4). Run after all p4 tests.
set -e
SP=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
D=$SP/out/deliver_dna
mkdir -p $D
cp $SP/out/dot-npb.P4.html $D/dot-npb.html
cp $SP/out/deliver/変更報告書_FRANCHISE_DNA_1.0.md $D/
python3 -I $SP/harness/fd_report.py $SP/out $D
cp $SP/out/p4/fd_portrait_dna.png "$D/画面_球団DNA_縦.png"
cp $SP/out/p4/fd_portrait_league.png "$D/画面_球団DNA_リーグ_縦.png"
cd $D
{ sha256sum dot-npb.html
  echo "c28a1666c28d588893b20dcede8baddaa685ad1e374a1a458669c6080d61b053  （TEAM MANAGEMENT AI v1.5 最終版 dot-npb.html：前回の提出物）"
  echo "fc2352919363528ecb49ad0fab1912704c571df0fce7b50b4553b6ed480ebbf6  （元の dot-npb.html）"; } > SHA256SUMS.txt
rm -f *.zip
zip -q -9 "DOT-NPB_FRANCHISE_DNA_1.0_導入版.zip" dot-npb.html 変更報告書_FRANCHISE_DNA_1.0.md 検証結果_FRANCHISE_DNA.md 画面_*.png SHA256SUMS.txt
mkdir -p src && cp -r $SP/build src/build && cp -r $SP/harness src/harness && rm -rf src/harness/node_modules && cp $SP/out/manifest.P4.json src/ 2>/dev/null || true
(cd src && zip -q -9 -r "../DOT-NPB_FRANCHISE_DNA_1.0_ソース（ビルド・試験）.zip" .)
rm -rf src
ls -la
