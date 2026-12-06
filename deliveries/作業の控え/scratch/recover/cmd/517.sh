kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='s3_fault_hl.js'; s=open(p).read()
old=s[s.index('function arm(H, K)'):s.index('\n',s.index('function arm(H, K)'))]
new="function arm(H, K) { const f = H.w.__rng, ctr = { n: 0, K, threw: 0 }; f.tr = () => { ctr.n++; if (ctr.K && ctr.n === ctr.K) { ctr.threw = ctr.n; ctr.K = 0; throw new Error('S3 試験のエラー（乱数の ' + ctr.n + ' 回目）'); } }; return { ctr, off: () => { f.tr = null; } }; } /* エンジンは読み込むときに乱数の関数をつかむので、関数の中の試験用の口（tr）で数える・投げる */"
s=s.replace(old,new)
old2=s[s.index('let ARM = 0;'):s.index('\n',s.index('let ARM = 0;'))]
new2="let ARM = 0; const P = DA.prototype, _d = P._day; P._day = function () { if (ARM) { const K = ARM; ARM = 0; const f = this.w.__rng; let c = 0; f.tr = () => { if (++c === K) { f.tr = null; throw new Error('S3 試験のエラー（AI DIRECT）'); } }; } return _d.apply(this, arguments); };"
s=s.replace(old2,new2)
s=s.replace("  P._day = _d;","  P._day = _d; /* 投げなかった回の口をはずすのは次の _day の前に ARM=0 で無効 */")
open(p,'w').write(s)
EOF
grep -n "_day\b\|_day(" ../headless143/headless-api.js | head -5; grep -n "class AiDirect\|_day\|advance" ../headless143/ai-direct.js | head -10