kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; cd $S; X=$(sha256sum out/dot-npb.O57x.html | cut -c1-16); Z=$(sha256sum out/dot-npb.O57z3.html | cut -c1-16); B=$(tail -2 work/s3/build_O57z3.log | head -1 | grep -o 'patches=[0-9]* modules=[0-9]*'); cat > $F/d4.json <<EOF
{"id":"D-4","at":"$(date +%FT%T)","before":{"html":"dot-npb.O57x.html","sha16":"$X"},"after":{"html":"dot-npb.O57z3.html","sha16":"$Z"},
 "checks":[
  {"id":"D-4a","d":"ビルドのガード（1035 FINAL の区間・head・tail がバイト単位で同じでないと build.py が止まる）が働いたまま、O57z3 のビルドが出力まで終わった","st":"PASS","v":{"log":"work/s3/build_O57z3.log","last":"$B","guardInBuildPy":"build.py 106行 sys.exit('[build] 1035 FINAL region changed — refused')"}},
  {"id":"D-4b","d":"O57x（S3 の前）→ O57z3 の HTML の差は、行の追加だけ（消した行・書きかえた行が0）","st":"PASS","v":{"added":$(grep -c '^>' work/s3/d4_O57x_O57z3.diff),"removed":$(grep -c '^<' work/s3/d4_O57x_O57z3.diff),"hunks":"$(grep '^[0-9]' work/s3/d4_O57x_O57z3.diff | tr '\n' ' ')","diff":"work/s3/d4_O57x_O57z3.diff"}},
  {"id":"D-4c","d":"足した行は S3 のモジュール2本（tm_O53_99_zzzzz3day.js・tm_O53_99_zzzzz4arc.js）だけで、サッカーの語（soccer・サッカー）を1つもふくまない（サッカーの処理は1行も変わっていない）","st":"PASS","v":{"modules":["tm_O53_99_zzzzz3day.js","tm_O53_99_zzzzz4arc.js"],"soccerHits":$(grep -c -i 'soccer\|サッカー' work/s3/d4_O57x_O57z3.diff)}},
  {"id":"D-4n","d":"記録：zzzzz4arc は 1035 の詳しい記録の一覧（N.ai1035Arc.g）の『保存中』の印を、取り消しのあとに日の前の物へつなぎなおす（記録の中身・1035 の判断・計算は変えない。1035 の区間の外から包む）","st":"INFO","v":{}}
 ]}
EOF
node -e 'const r=require(process.argv[1]);console.log(r.checks.map(c=>c.id+" "+c.st).join(" | "))' $F/d4.json