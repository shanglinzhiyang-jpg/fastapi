kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; grep -n "1035 FINAL region changed" root90/var/O57zc3/build/build.py; cat > out/ci4/f/k5.json <<'EOF'
{"id":"K-5","at":"2026-12-06T17:40","before":{"html":"dot-npb.O57z3.html","sha16":"a667ccd2e7070efa"},"after":{"html":"dot-npb.O57zc3.html","sha16":"00038ee013288a50"},
"checks":[
{"id":"K-5a","d":"ビルドのガード（1035 FINAL の区間・head・tail がバイト単位で同じでないと build.py が止まる）が働いたまま、O57zc3 のビルドが出力まで終わった","st":"PASS","v":{"log":"work/ci4/build_O57zc3.log","last":"patches=281 modules=159","guardInBuildPy":"root90/var/O57zc3/build/build.py 106行 sys.exit('[build] 1035 FINAL region changed — refused')"}},
{"id":"K-5b","d":"O57z3（CI4 なし）→ O57zc3 の HTML の差は行の追加だけ（消した行・書きかえた行が0）。足した行は CI4 のモジュール tm_O53_99_zzci4a.js（588 行）と、ビルドが付ける見出し1行・空行2行だけ","st":"PASS","v":{"added":591,"removed":0,"hunks":"134836a134837,135427","module":"work/ci4/mods_c3/tm_O53_99_zzci4a.js","diff":"work/ci4/k5_O57z3_O57zc3.diff"}},
{"id":"K-5c","d":"足した行にサッカーの語（soccer・サッカー）が1つも無い（サッカーの処理は1行も変わっていない）","st":"PASS","v":{"soccerHits":0}},
{"id":"K-5d","d":"セーブのキーが CI4 なしと同じ：静的な確かめでは決めない。K-1（1シーズン×3モード、N のキーの一覧のハッシュ keys とセーブの文字 save を比べる）の結果で判定する","st":"INFO","v":{"see":"out/ci4/f/k1_cmp.json"}}
]}
EOF
node -e 'require("'$S'/out/ci4/f/k5.json"); console.log("ok")'