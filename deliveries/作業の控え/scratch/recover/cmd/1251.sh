kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; for f in s3_b30.js s3_browser.js s3_review_br.js s3_idle.js; do cp -p $f bak_v3/$f.preM5; done; python3 - <<'EOF'
STOP="try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { } "
def patch(p, a, b, hdr_after=None, hdr=None):
    s=open(p,encoding='utf-8').read(); assert s.count(a)==1,(p,a[:50],s.count(a)); s=s.replace(a,b)
    if hdr: 
        assert s.count(hdr_after)==1,(p,'hdr'); s=s.replace(hdr_after, hdr_after+hdr)
    open(p+'.tmp.js','w',encoding='utf-8').write(s); print('patched',p)
H5="// M5（2026-12-06 17:05）：開く前にタイトルの花火（window.__TitleFX）を止める。本物の流れ（新しく始める・続きから）はタイトルを出るとき FX('stop') を呼ぶが、\n//   試験はタイトルを通らず openNPB を直接呼ぶので、花火が裏で動きつづけ、Math.random（試験では数える乱数）を引いていた（s3_idle：3モードとも 3 秒で 1300〜2300 回）。\n"
patch('s3_b30.js', "const G = window.__game; window.__reseed('load'); G.state = JSON.parse(j);", "const G = window.__game; "+STOP+"window.__reseed('load'); G.state = JSON.parse(j);", "const { chromium } = require('playwright');\n", H5)
patch('s3_browser.js', "  open(j) { window.__reseed('load');", "  open(j) { "+STOP+"window.__reseed('load');", "const { chromium } = require('playwright');\n", H5)
patch('s3_review_br.js', "  open(j, keepHold) { window.__reseed('load');", "  open(j, keepHold) { "+STOP+"window.__reseed('load');", "const { chromium } = require('playwright');\n", H5)
patch('s3_idle.js', "await p.evaluate(j => { window.__reseed('load');", "await p.evaluate(([j, sf]) => { if (sf) { "+STOP+"} window.__reseed('load');", "const { chromium } = require('playwright');\n",
 "// 版2（M5 の確かめ）：6番目の引数 stopfx=1 で、開く前にタイトルの花火を止める（s3_browser などの M5 と同じ）\n")
EOF
python3 - <<'EOF'
p='s3_idle.js.tmp.js'; s=open(p,encoding='utf-8').read()
a="if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; }, ST);"; assert s.count(a)==1, s.count(a); s=s.replace(a,"if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; }, [ST, STOPFX]);")
a="const [html, physF, outF, modesA, waitA] = process.argv.slice(2);"; assert s.count(a)==1; s=s.replace(a,"const [html, physF, outF, modesA, waitA, stopA] = process.argv.slice(2); const STOPFX = stopA === 'stopfx=1';")
a="const R = { html: path.basename(html), wait: WAIT, runs: {} };"; assert s.count(a)==1; s=s.replace(a,"const R = { html: path.basename(html), wait: WAIT, stopfx: STOPFX, runs: {} };")
open(p,'w',encoding='utf-8').write(s); print('idle args ok')
EOF
for f in s3_b30 s3_browser s3_review_br s3_idle; do node --check $f.js.tmp.js && mv $f.js.tmp.js $f.js && echo "OK $f"; done; grep -c '__TitleFX' s3_b30.js s3_browser.js s3_review_br.js s3_idle.js