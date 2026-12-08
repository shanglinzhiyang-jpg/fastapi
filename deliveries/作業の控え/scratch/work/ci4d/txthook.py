# CI4 第1段.3 C-T8：写真の道具の写しを作る。写真を撮る前に、球跡タブのパネル（dotPanel の slot 'trk'）に描いた文字（K.text）を JSON に書き出す数行を足すだけ。
# ゲームは変えない（__TM_TEST のときだけある __tmEval で、ページの中の dotKit・dotPanel を包む。パネルの絵の置き場 V.__dot を空にして描きなおさせる。乱数・試合の状態にさわらない）。
# python3 -I txthook.py <元の道具> <写し>
import sys
src, dst = sys.argv[1], sys.argv[2]; s = open(src, encoding='utf-8').read()
a = "    const shoot = async (sc, s) => {\n      const shots = [];\n"
assert s.count(a) == 1, 'pattern'
hook = r'''      try { const T = await p.evaluate(async () => { window.__tmEval("(()=>{ if (globalThis.__txtHook) return; globalThis.__txtHook = 1; const _k = dotKit, _p = dotPanel; let cur = null; dotPanel = function (c, V, slot) { const o = cur; cur = slot; try { return _p.apply(this, arguments); } finally { cur = o; } }; dotKit = function (W, H, dry) { const K = _k.apply(this, arguments); if (!dry && cur) { const L = []; (globalThis.__dotTxt = globalThis.__dotTxt || {})[cur] = { W, L }; const t = K.text; K.text = function (s, x, y, col, o) { const z = (o && o.size) || 16; let w = null; try { w = K.tw(String(s), z); } catch (e) { } L.push([String(s), x, y, z, w]); return t.apply(this, arguments); }; } return K; }; })()"); const V = window.__lv; window.__dotTxt = {}; if (V) V.__dot = {}; await new Promise(r => setTimeout(r, 900)); return window.__dotTxt.trk || null; });
        fs.writeFileSync(path.join(outDir, `${name}_${sc}_${vp.w}x${vp.h}_txt.json`), JSON.stringify(T)); } catch (e) { fs.writeFileSync(path.join(outDir, `${name}_${sc}_${vp.w}x${vp.h}_txt.json`), JSON.stringify({ error: String(e).slice(0, 300) })); }
'''
s = s.replace(a, a + hook)
s = s.replace('\n', '\n// （CI4 第1段.3 の写し：work/ci4d/txthook.py が、写真の前に描いた文字を *_txt.json に書き出す行を足した）\n', 1)
open(dst, 'w', encoding='utf-8').write(s); print('OK', dst)
