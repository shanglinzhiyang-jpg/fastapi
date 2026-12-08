# CI4 PRG2 PRG-0：差しかえの所（計画 §10 D1・D5）を mods の写しに当てる。python3 -I patch_prg0.py <mods の dir> <build の dir>
#  ・zzci4a：CI4_LIVE（生中継の試合の g.final への参照。WeakMap 鍵＝ctx）を宣言し、第2段.1 の finalEvidence の包みの中で置く（読むだけ・1行）。
#            球跡タブの ci4LeadRows の結果を prg2LiveWhy に通す。パネルのメモの鍵に PRG2 の文の印（ci4L.prg2。切っているときは空）を足す。
#  ・tm_O37_10_alog.js（build の物を写す）：一球の頁の理由の文を prg2AlogRow の文にし、詳しい注に文面 ID・辞書の版・記録の文を足し、切りかえのボタンを置く。
#  ・zzci4r（この dir の tm_O53_99_zzci4r.js）を mods に写す。
#  どの所も1回だけ当たることを確かめる（当たらない・2回以上は止める）。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os, shutil
M, B = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))


def sub(path, old, new):
    s = open(path, encoding='utf-8').read()
    n = s.count(old)
    if n != 1:
        raise SystemExit(f'STOP {os.path.basename(path)}：当てる所が {n} 回（1回であること）：{old[:80]}')
    open(path, 'w', encoding='utf-8').write(s.replace(old, new))


a = os.path.join(M, 'tm_O53_99_zzci4a.js')
sub(a, 'const CI4_DEEP = new WeakMap(), CI4_DEEPS = {',
    '// CI4 PRG2 PRG-0（計画 §10 D1）：生中継の試合（ctx.live）の g.final への参照。鍵＝その試合の ctx（WeakMap）。第2段.1 の finalEvidence の包みが置く。読むだけ（PRG2 の球跡タブの文が、同じ試合の前の行を読む）\n'
    'const CI4_LIVE = new WeakMap();\n'
    'const CI4_DEEP = new WeakMap(), CI4_DEEPS = {')
sub(a, '    const out = _fe.apply(this, arguments);\n',
    '    const out = _fe.apply(this, arguments);\n'
    '    try { const s0 = r && r.st; if (s0 && s0.ctx && s0.ctx.live && s0.g && s0.g.final) CI4_LIVE.set(s0.ctx, s0.g.final); } catch (e) { }   // CI4 PRG2 PRG-0 D1：参照を置くだけ（深い検査の切りかえに関係なく）\n')
sub(a, "ci4L=shown?ci4LeadRows(d, d?null:(last&&last.final1035)||null, last, ci4Hand, d&&myPit?{sign,pitchout:!!(V.sent&&V.sent.pitchout)}:null):null;",
    "ci4L0=shown?ci4LeadRows(d, d?null:(last&&last.final1035)||null, last, ci4Hand, d&&myPit?{sign,pitchout:!!(V.sent&&V.sent.pitchout)}:null):null, ci4L=ci4L0&&typeof prg2LiveWhy==='function'?prg2LiveWhy(ci4L0, V, d, d?null:(last&&last.final1035)||null):ci4L0; /* CI4 PRG2 PRG-0 D5：理由の文だけを理由の生成 2.0 の文にする（切っているときは同じ物） */")
sub(a, 'JSON.stringify(ci4L.rows)+ci4L.why.length', "JSON.stringify(ci4L.rows)+ci4L.why.length+(ci4L.prg2||'')")

al = os.path.join(M, 'tm_O37_10_alog.js')
shutil.copyfile(os.path.join(B, 'tm_O37_10_alog.js'), al)
sub(al, "    for (const x of R) { const b = aiuiE('div', 'hrv-box', P); aiuiE('p', 'hrv-line', b, `${x.phase === 'agreement' ? '合意' : '要求'}：${x.text}`); aiuiE('p', 'aiui-note', b, `選んだ候補 ${x.ca ? alogPt(x.ca[0], x.ca[1], side) : `#${x.candidate}`}・比べた候補 ${x.aa ? alogPt(x.aa[0], x.aa[1], side) : x.alternative >= 0 ? `#${x.alternative}` : 'なし'}・寄与 ${x.delta}・観測時点 ${x.at}球・理由コード ${x.code}・型 ${x.template}・分類 ${x.group}`); } }",
    "    /* CI4 PRG2 PRG-0 D5：理由の文を理由の生成 2.0 の文にする（prg2AlogRow。切っているときは null で今までと同じ）。詳しい注に文面 ID・辞書の版・記録の文を足す */\n"
    "    const P2 = R.length && typeof prg2AlogRow === 'function' ? prg2AlogRow(N, s.o, r) : null;\n"
    "    R.forEach((x, j) => { const y = P2 && P2[j] ? P2[j] : null, b = aiuiE('div', 'hrv-box', P); aiuiE('p', 'hrv-line', b, `${x.phase === 'agreement' ? '合意' : '要求'}：${y ? y.text : x.text}`); aiuiE('p', 'aiui-note', b, `選んだ候補 ${x.ca ? alogPt(x.ca[0], x.ca[1], side) : `#${x.candidate}`}・比べた候補 ${x.aa ? alogPt(x.aa[0], x.aa[1], side) : x.alternative >= 0 ? `#${x.alternative}` : 'なし'}・寄与 ${x.delta}・観測時点 ${x.at}球・理由コード ${x.code}・型 ${x.template}・分類 ${x.group}` + (y ? `・文面 ${y.variantId}・辞書 ${PRG2_DICT}${y.text !== y.orig ? `・記録の文：${y.orig}` : ''}${y.ok ? '' : '（記録の文のまま）'}` : '')); });\n"
    "    if (R.length && typeof prg2AlogToggle === 'function') prg2AlogToggle(P, go, s); }")

shutil.copyfile(os.path.join(HERE, 'tm_O53_99_zzci4r.js'), os.path.join(M, 'tm_O53_99_zzci4r.js'))
print('PATCH_PRG0_OK')
