# CI4 第2段.2c-1 の写真の道具：第1段.3 の写真の道具（work/ci4d/ci4_c2shot2_txt.js・ci4_c2shotF_txt.js・ci4_c2shotR_txt.js）の写しを作り、記録を2つ足す。書いた時刻はファイルの保存の時刻を見ること。元の道具は変えない。
#  (1) 球跡タブのパネル（dotPanel の slot 'trk'）を描くとき、文字の行に「揃え（align）」と「色」を足し、塗った四角（K.rect。K.box・K.line も K.rect を呼ぶ）のうち
#      水色 #a5eeee（合意の枠と印）・黄色 #f5c956（最初のサインの十字と印）・灰色 #8c97b8（球の順の点線と凡例の見本）・白 #ffffff（ゾーンの枠）を R に書く。*_txt.json の R。
#  (2) 場面の元のデータ（PROBE）に、球数の値を足す：V.cur.pc・V.cnt.n（対戦タブの「球数」＝lv5VsTab の V.cur.pc + V.cnt.n）と、球跡タブの行が読む (V.cur||V.lastE).F.pc。
#  ゲームは変えない（__TM_TEST のときだけある __tmEval で読むだけ。乱数・試合の状態にさわらない）。
# python3 -I hook2.py <元の道具> <写し>
import sys
src, dst = sys.argv[1], sys.argv[2]; s = open(src, encoding='utf-8').read()
def one(a, b, what):
    global s
    if s.count(a) != 1: sys.exit('HOOK_FAIL %s count=%d' % (what, s.count(a)))
    s = s.replace(a, b)
one("L.push([String(s), x, y, z, w]); return t.apply(this, arguments); }; }",
    "L.push([String(s), x, y, z, w, (o && o.align) || '', String(col)]); return t.apply(this, arguments); }; const RC = globalThis.__dotTxt[cur].R = [], r0 = K.rect, WANT = { '#a5eeee': 1, '#f5c956': 1, '#8c97b8': 1, '#ffffff': 1 }; K.rect = function (x, y, w, h, col) { const cc = String(col).toLowerCase(); if (WANT[cc]) RC.push([x, y, w, h, cc]); return r0.apply(this, arguments); }; }", 'hook')
one("\n  return out;\n})()`;",
    "\n  try { const ce = V.cur || null, le = V.lastE || null, wh = ce || le || {}; out.pcInfo = { curPc: ce ? ce.pc : null, cntN: V.cnt ? V.cnt.n : null, vsTabPc: ce && V.cnt ? ce.pc + V.cnt.n : null, rowFpc: wh.F ? wh.F.pc : null, rowFrom: ce ? 'cur' : le ? 'lastE' : null, curPid: ce ? ce.pid : null, lastPid: le ? le.pid : null }; } catch (x) { out.pcInfoErr = String(x).slice(0, 200); }\n  return out;\n})()`;", 'pc')
s = s.replace('\n', '\n// （CI4 第2段.2c-1 の写し：work/ci4f/hook2.py が、塗った四角（水色・黄色・灰色・白）・文字の揃えと色・球数の値を足した）\n', 1)
open(dst, 'w', encoding='utf-8').write(s); print('OK', dst)
