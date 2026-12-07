# CI4 第3段.1：修正51 のモジュール tm_O53_99_zplog.js に R1〜R7（計画 deliveries/CI4/第3段/CI4_S3_1_PLAN.md §1・§6.3）を当てる。
# python3 -I fix_s31.py <src tm_O53_99_zplog.js> <dst>
# 置きかえる文はそれぞれ1回だけ見つかること。コメントを除いた乱数の関数・時計の数が同じこと。書いた時刻はファイルの保存の時刻を見ること。
import sys, re
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read(); o = s
def rep(a, b):
    global s
    n = s.count(a); assert n == 1, (n, a[:90]); s = s.replace(a, b)

# 頭の注
rep("//  ・同じ試合をやり直したとき（イニングの頭からの復元・試合のやり直し）は、やり直した打席から先の記録を消してから記録しなおす（二重に数えない）。\n",
    "//  ・同じ試合をやり直したとき（イニングの頭からの復元・試合のやり直し）は、やり直した打席から先の記録を消してから記録しなおす（二重に数えない）。\n"
    "//  ・CI4 第3段.1（計画 deliveries/CI4/第3段/CI4_S3_1_PLAN.md）：1球に4文字を足す（G.s は変えず、同じ順の別の文字列 G.x）。\n"
    "//    4文字＝24 ビット：合意の球種 at（5）・区画 az（4）・最初のサインの球種 it（5）・区画 iz（4）・出どころ src（2：C・P・M・無い）・首振りの数 rej（2：0〜3 以上）・空き（2）。\n"
    "//    値はゲームが hrpPitch に渡す1球の判断 d（agreed・initial・source・rejects）をそのまま書くだけ（作らない）。球種の番号は年の別の表 Y.xt（G.s の表 Y.tp は変えない）。\n"
    "//    G.xo＝G.x が始まった球の番号（前の版で始めた試合をこの版で続けたとき）。G.xs＝最後に書いたときの G.s の長さ。G.xb＝ずれの印（前の版がこの試合に球を足した・消した）。\n"
    "//    長さ（G.x＝4×(G.n−G.xo)、G.s＝G.xs）がずれた試合は、書かずに G.xb を付け、読むときも足した値を使わない（前の版で進めた試合の足した値を読まない）。Y.xv＝足した値の版。\n")

# R1：4文字の作り方（球種は Y.xt。無い値 31・15、src 3）
rep("// 試合の記録の打席の区切り（打席の番号）を読む\n",
    "// CI4 第3段.1：1球に足す4文字（合意・最初のサイン・出どころ・首振り）。d が無いときは「無い」の値\n"
    "const PLOG_XSRC = ['C', 'P', 'M'];\n"
    "function plogXType(Y, t) { if (t == null || t === '') return 31; if (!Array.isArray(Y.xt)) Y.xt = []; const i = plogCode(Y, 'xt', String(t), 29); return i < 0 ? 30 : i; }\n"
    "function plogXCode(Y, d) {\n"
    "  const ag = d && d.agreed, ini = d && d.initial, zz = v => Number.isInteger(v) && v >= 0 && v < 13 ? v : 15;\n"
    "  const at = ag ? plogXType(Y, ag.t) : 31, az = ag ? zz(ag.z) : 15, it = ini ? plogXType(Y, ini.t) : 31, iz = ini ? zz(ini.z) : 15;\n"
    "  const si = d ? PLOG_XSRC.indexOf(d.source) : -1, src = si < 0 ? 3 : si, rj = d ? Math.min(3, Math.max(0, Math.floor(num(d.rejects)))) : 0;\n"
    "  return plogC(at + 32 * (az + 16 * (it + 32 * (iz + 16 * (src + 4 * rj)))), 4);\n"
    "}\n"
    "// 試合の記録の打席の区切り（打席の番号）を読む\n")

# R4：やり直しで G.s から消した球の数だけ G.x の終わりからも消す（G.xo より前まで消えたら G.xo を小さくする）
rep("G.s = G.s.slice(0, segs[k][0]); Y.redo = num(Y.redo) + 1; G.p = k > 0 ? segs[k - 1][1] : 0; }",
    "G.s = G.s.slice(0, segs[k][0]); Y.redo = num(Y.redo) + 1; G.p = k > 0 ? segs[k - 1][1] : 0;\n"
    "          if (typeof G.x === 'string' && !G.xb) { const keep = G.n - num(G.xo); if (keep >= 0) G.x = G.x.slice(0, 4 * keep); else { G.x = ''; G.xo = G.n; } G.xs = G.s.length; } }   // 第3段.1 R4")

# R5 のための G.s の長さ（やり直しのあと・打席の頭の前）
rep("      { // 打席の頭", "      const xs0 = G.s.length;   // 第3段.1：前の書きこみの G.xs と比べる\n      { // 打席の頭")
# R1・R3・R5・R7：1球を書いたあと（G.n を足す前）に G.x へ4文字（G.xs＝書いたあとの G.s の長さ。次に書くとき・読むときに、前の版が G.s を変えていないかを見る）
rep("      G.n++; Y.n++;\n    } catch (e) { }",
    "      // 第3段.1：足す4文字。R3 前の版で始めた試合は G.xo＝いまの球の数から。R5 長さがずれていたら（前の版が球を足した・消した）この試合は書かずに G.xb\n"
    "      if (!G.xb) {\n"
    "        if (typeof G.x !== 'string') { G.x = ''; if (G.n > 0) G.xo = G.n; }\n"
    "        if (G.x.length === 4 * (G.n - num(G.xo)) && (G.xs == null ? G.x === '' : G.xs === xs0)) { G.x += plogXCode(Y, d); G.xs = G.s.length; Y.xv = 1; } else { G.xb = 1; G.x = ''; delete G.xs; }\n"
    "      }\n"
    "      G.n++; Y.n++;\n    } catch (e) { }")

# R6：読む（足した列と hx。キャッシュの鍵に G.x の長さ）
rep("  let len = 0; for (const G of Y.g) len += G.s ? G.s.length : 0;\n  const key = String(y), c0 = PLOG_CACHE.get(key); if (c0 && c0.Y === Y && c0.len === len && c0.ng === Y.g.length) return c0;",
    "  let len = 0, xl = 0; for (const G of Y.g) { len += G.s ? G.s.length : 0; xl += typeof G.x === 'string' && !G.xb ? G.x.length + 1 + num(G.xs) : 0; }   // 第3段.1：xl＝足した値の長さ\n"
    "  const key = String(y), c0 = PLOG_CACHE.get(key); if (c0 && c0.Y === Y && c0.len === len && c0.xl === xl && c0.ng === Y.g.length) return c0;")
rep("rk: new Int8Array(np), b: new Int8Array(np), s: new Int8Array(np), ibb: new Int8Array(np) };",
    "rk: new Int8Array(np), b: new Int8Array(np), s: new Int8Array(np), ibb: new Int8Array(np),\n"
    "    at: new Int8Array(np).fill(31), az: new Int8Array(np).fill(15), it: new Int8Array(np).fill(31), iz: new Int8Array(np).fill(15), src: new Int8Array(np).fill(3), rej: new Int8Array(np), hx: new Int8Array(np) };   // 第3段.1")
rep("    const s = G.s || ''; let i = 0;\n    while (i < s.length) {",
    "    const s = G.s || '', gxo = num(G.xo), gx = typeof G.x === 'string' && !G.xb && G.x.length === 4 * (num(G.n) - gxo) && (G.xs == null || G.xs === s.length) ? G.x : ''; let i = 0, j = 0;   // 第3段.1：j＝この試合の何球目（0 から）\n"
    "    while (i < s.length) {")
rep("P.rk[pi] = v % 64; v = Math.floor(v / 64); P.b[pi] = v % 4; v = Math.floor(v / 4); P.s[pi] = v % 4; v = Math.floor(v / 4); P.ibb[pi] = v % 2; A.n[ai]++; pi++;",
    "P.rk[pi] = v % 64; v = Math.floor(v / 64); P.b[pi] = v % 4; v = Math.floor(v / 4); P.s[pi] = v % 4; v = Math.floor(v / 4); P.ibb[pi] = v % 2;\n"
    "      if (j >= gxo && 4 * (j - gxo) + 4 <= gx.length) { let w = plogR(gx, 4 * (j - gxo), 4); P.at[pi] = w % 32; w = Math.floor(w / 32); P.az[pi] = w % 16; w = Math.floor(w / 16); P.it[pi] = w % 32; w = Math.floor(w / 32); P.iz[pi] = w % 16; w = Math.floor(w / 16); P.src[pi] = w % 4; w = Math.floor(w / 4); P.rej[pi] = w % 4; P.hx[pi] = 1; }   // 第3段.1\n"
    "      j++; A.n[ai]++; pi++;")
rep("const C = { Y, len, ng: Y.g.length, y: +y, np: pi, na: ai + 1, P, A, id: Y.id.slice(), tp: Y.tp.slice(), rk: Y.rk.slice(),",
    "const C = { Y, len, xl, ng: Y.g.length, y: +y, np: pi, na: ai + 1, P, A, id: Y.id.slice(), tp: Y.tp.slice(), rk: Y.rk.slice(), xt: Array.isArray(Y.xt) ? Y.xt.slice() : [],")
rep("k, c: c || '', b: P.b[i], s: P.s[i], ibb: P.ibb[i] };",
    "k, c: c || '', b: P.b[i], s: P.s[i], ibb: P.ibb[i],\n"
    "    hx: P.hx[i], at: P.hx[i] && P.at[i] < 30 ? C.xt[P.at[i]] : null, az: P.hx[i] && P.az[i] < 13 ? P.az[i] : null, it: P.hx[i] && P.it[i] < 30 ? C.xt[P.it[i]] : null, iz: P.hx[i] && P.iz[i] < 13 ? P.iz[i] : null,\n"
    "    src: P.hx[i] && P.src[i] < 3 ? PLOG_XSRC[P.src[i]] : null, rej: P.hx[i] ? P.rej[i] : null };   // 第3段.1")

def strip(t):
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); return re.sub(r'(^|[^:])//[^\n]*', r'\1', t)
for f in ['Math.random', 'RND(', 'gauss(', 'chance(', 'sRand(', 'duelRandom', 'Date.now', 'performance.now', 'new Date']:
    assert strip(o).count(f) == strip(s).count(f), f
assert "G.s += plogPitchCode(Y," in s and s.count("G.s +=") == strip(o).count("G.s +=")
open(dst, 'w', encoding='utf-8').write(s); print('OK', len(o), '->', len(s))
