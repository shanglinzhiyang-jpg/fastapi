kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp s3_browser.js $S/work/s3/s3_browser.v1.bak; python3 - <<'EOF'
p='s3_browser.js'; s=open(p).read()
# 1) B-0: show which keys differ
s=s.replace("const { items, sameItems, h, normMark } = require('./s3_lib.js');","const { items, sameItems, h, normMark, diffKeys, dropMsKeys } = require('./s3_lib.js');")
s=s.replace("{ diff: cmp(c1.s1, c2.s1), draws: [c1.r.draws, c2.r.draws], spans: c1.sp.filter(s => s.to >= s.from).length, snapDraws: c1.s0.snapDraws });",
"{ diff: cmp(c1.s1, c2.s1), keys: cmp(c1.s1, c2.s1).length ? diffKeys(JSON.parse(c1.s1.json), JSON.parse(c2.s1.json)) : [], draws: [c1.r.draws, c2.r.draws], spans: c1.sp.filter(s => s.to >= s.from).length, snapDraws: c1.s0.snapDraws });")
# 2) dense scan selection: replace pick() with scan(): span first/mid/last + N evenly spaced over the whole range
old=s[s.index("    const pick = (sp, max, base0) =>"):s.index("\n", s.index("    const pick = (sp, max, base0) =>"))]
new="""    const pick = (sp, max, base0, total) => { const set = new Map(); for (const s of sp) { const len = s.to - s.from + 1; if (len <= 0) continue; for (const k of [s.from, s.from + 1, s.from + Math.floor(len / 2), s.to - 1, s.to]) if (k >= s.from && k <= s.to) set.set(k - base0, { K: k - base0, hook: s.hook, day: s.day }); }
      const tot = total || 0; for (let i = 0; i < SCAN; i++) { const K = 1 + Math.floor((i + 0.5) * tot / SCAN); const s = sp.find(x => K + base0 >= x.from && K + base0 <= x.to); if (!set.has(K)) set.set(K, { K, hook: s ? s.hook : 'host', day: s ? s.day : null }); } return [...set.values()].sort((a, b) => a.K - b.K); };"""
s=s.replace(old,new)
s=s.replace("const MODES = (modesA || 'legacy,shadow,physics-v1').split(','), MAXP = +(maxA || 7);","const MODES = (modesA || 'legacy,shadow,physics-v1').split(','), MAXP = +(maxA || 8), SCAN = 24; // MAXP：取り消しが起きた点のうち、全部を比べる点の数（1日・1週間それぞれ）。SCAN：等間隔に試す点の数")
s=s.replace("const base0 = c1.s0.rcnt; const pts1 = pick(c1.sp, MAXP, base0);","const base0 = c1.s0.rcnt; const pts1 = pick(c1.sp, MAXP, base0, c1.r.draws);")
s=s.replace("const ptsW = pick(cwSp, MAXP, w0.rcnt);","const ptsW = pick(cwSp, MAXP, w0.rcnt, cw.draws);")
open(p,'w').write(s)
EOF
grep -n "for (const q of pts1)\|for (const q of ptsW)" s3_browser.js | cut -c1-120