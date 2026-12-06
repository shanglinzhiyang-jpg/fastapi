kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp -p ci4_memo.js bak_v3/ci4_memo.js.v1; python3 - <<'EOF'
p='ci4_memo.js'; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a)); s=s.replace(a,b)
rep("//   P-1h 時間（記録だけ）：なし・ありの1回目・2回目、当たり・外れの数、メモの件数。\n",
    "//   P-1h 時間（記録だけ）：なし・ありの1回目・2回目、当たり・外れの数、メモの件数。\n"
    "// 版2（2026-12-06 17:00 測り方の直し）：M-2 で、命令の返事の包み（run）にある ms（かかった時間）と requestId まで比べていたため、時間がちがうだけで「ちがう」になった\n"
    "//   （版1：headless152c の本物の記録で M-2 が不合格。getBatteryTable X・getReasonAudit 2つ・getLeadDictionary・detail のメモあり／なし）。\n"
    "//   → 比べる前に、包みの ms と requestId だけを除く（中身は全部比べる。基準「次の呼び出しは同じ」は変えない）。ちがったときは、ちがう上のキーも記録する。\n")
rep("const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);\n",
    "const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);\n"
    "const body = r => { if (!r || typeof r !== 'object' || Array.isArray(r)) return r; const { ms, requestId, ...x } = r; return x; };   // 版2：run の包みの時間と番号を除く\n"
    "const hr = r => hh(body(r)), dk = (a, b) => { const A = body(a) || {}, B = body(b) || {}; return [...new Set([...Object.keys(A), ...Object.keys(B)])].filter(k => hh(A[k]) !== hh(B[k])); };\n")
rep("const bad = []; for (const [c, ar] of cmds) { const r1 = await H.run({ command: c, args: ar }), h1 = hh(r1); wreck(r1); const r2 = await H.run({ command: c, args: ar }); if (hh(r2) !== h1) bad.push(c + JSON.stringify(ar)); }",
    "const bad = [], badKeys = {}; for (const [c, ar] of cmds) { const r1 = await H.run({ command: c, args: ar }), h1 = hr(r1), k1 = JSON.stringify(body(r1)); wreck(r1); const r2 = await H.run({ command: c, args: ar }); if (hr(r2) !== h1) { bad.push(c + JSON.stringify(ar)); badKeys[c + JSON.stringify(ar)] = dk(JSON.parse(k1), r2).slice(0, 8); } }")
rep("ctl({ off: true }); const offAud = hh((await H.run({ command: 'getReasonAudit', args: { detail: true } }))); ctl({ off: false }); const onAud = hh((await H.run({ command: 'getReasonAudit', args: { detail: true } })));",
    "ctl({ off: true }); const offR = await H.run({ command: 'getReasonAudit', args: { detail: true } }), offAud = hr(offR); ctl({ off: false }); const onR = await H.run({ command: 'getReasonAudit', args: { detail: true } }), onAud = hr(onR);")
rep("{ frozen, bad, auditDetail: offAud === onAud });", "{ frozen, bad, badKeys, auditDetail: offAud === onAud, auditDiffKeys: offAud === onAud ? [] : dk(offR, onR).slice(0, 8) });")
open(p+'.tmp.js','w',encoding='utf-8').write(s); print('OK')
EOF
node --check ci4_memo.js.tmp.js && mv ci4_memo.js.tmp.js ci4_memo.js && echo INSTALLED; pgrep -af '^node ci4_memo' | cut -c1-80