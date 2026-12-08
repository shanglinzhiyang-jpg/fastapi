// 修正28-2：体調のページの「故障の記録」の表で、長い故障名を言葉の切れ目で折り返す（表示だけ。字は消さない）。計画 deliveries/修正28-2/修正28-2_計画.md §2・§5
//   切れ目（U1）：「による」のあと・「への」のあと・「右」「左」の前・「の」のあと・「（」の前。
//   切れ目ごとに行をつめ、行を改行でつないだ文字にして、元の tmTbLayout でもう一度並べる（入らない行だけ今までの字ごとの折り返し）。
//   印 injBrk は毎回作りなおす表の物に付ける（セーブ・記録には入らない）。乱数・時計・セーブにさわらない。tmTbLayout・wrap の中身は変えない。
{
  const injBrkOk = (s, i) => i > 0 && i < s.length && (s.slice(0, i).endsWith('による') || s.slice(0, i).endsWith('への') || s[i] === '右' || s[i] === '左' || s[i - 1] === 'の' || s[i] === '（');
  const injSegs = s => { const out = []; let a = 0; for (let i = 1; i < s.length; i++) if (injBrkOk(s, i)) { out.push(s.slice(a, i)); a = i; } out.push(s.slice(a)); return out; };
  const injWM = new WeakMap();
  if (typeof bdCardBlocks === 'function') {
    const _bd = bdCardBlocks;
    bdCardBlocks = function (N, id) {
      const bl = _bd.apply(this, arguments);
      try { if (Array.isArray(bl)) for (const b of bl) if (b && b.t === 'table' && Array.isArray(b.head) && b.head[0] === '日付' && b.head[1] === '故障' && b.head[2] === '離脱') b.injBrk = 1; } catch (e) { }
      return bl;
    };
  }
  if (typeof tmTbLayout === 'function') {
    const _tl = tmTbLayout;
    tmTbLayout = function (c, b, w) {
      const T = _tl.apply(this, arguments);
      if (!b || !b.injBrk || !T || !Array.isArray(b.rows) || !b.rows.length) return T;
      try {
        const hit = injWM.get(T); if (hit) return hit;
        let any = false;
        const rows = b.rows.map((r, ri) => {
          const ls = T.L[ri] && T.L[ri][1];
          if (!r || !Array.isArray(r.c) || !ls || ls.length < 2) return r;
          const v = r.c[1], cl = rbCell(v), s = String(cl.s);
          if (s.indexOf('\n') >= 0) return r;
          const size = Math.round(T.sizeOf(cl, 1) * T.fs * 10) / 10, bold = T.boldOf(cl, 1), aw = T.cw[1] - T.pad * 2 - 3 - T.lg(1);
          const L = []; let cur = '';
          for (const g of injSegs(s)) { if (cur && tw(c, cur + g, size, bold) > aw) { L.push(cur); cur = g; } else cur += g; }
          if (cur) L.push(cur);
          if (L.length < 2 || L.join('') !== s) return r;
          any = true;
          const s2 = L.join('\n');
          return Object.assign({}, r, { c: r.c.map((x, i) => i !== 1 ? x : (x && typeof x === 'object' ? Object.assign({}, x, { s: s2 }) : s2)) });
        });
        const T2 = any ? _tl.call(this, c, Object.assign({}, b, { rows, injBrk: 0 }), w) : T;
        injWM.set(T, T2);
        return T2;
      } catch (e) { console.error('[injwrap]', e); return T; }
    };
  }
}
