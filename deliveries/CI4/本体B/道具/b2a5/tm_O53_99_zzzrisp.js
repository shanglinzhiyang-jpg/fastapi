// 選手カードの3つの不具合の修正（ユーザーの指摘 2026-12-08）。表示だけ。シミュレーション・AI・乱数・セーブは変えない。
//  1) 「能力」タブの順位のタイル「得点圏打率」が、終盤接戦の打率（CLH／CLAB）になっていた → 得点圏の打数・安打（RAB／RH、「指標」タブの得点圏打率と同じ式 rispOf）にする。
//  2) そのタイルの「規定未満」：規定は終盤接戦の打数で見ていた → 得点圏の打数で見る。基準は「指標」タブと同じ（得点圏 40 打数以上）。シーズンの途中は、打席の規定の 15％（下限 10）が 40 より小さいあいだはそれを使う。
//  3) 「指標」タブの「二軍成績」をタップしても開かない：指標タブのブロックは uMemo で覚えていて、二軍成績を開いたかどうか（FS_OPEN）が変わっても同じ物が返っていた → 覚える鍵に開閉の状態を足す。
// 乱数を呼ばない。セーブに書かない（FS_OPEN はこの起動のあいだだけ覚える物で、もとからある）。最上位で document・window にさわらない。
{
  const _rk = rkSummary;
  rkSummary = function (N, S, id) {
    const out = _rk.apply(this, arguments) || [];
    try {
      const blk = out.find(b => b && b.t === 'tiles' && Array.isArray(b.items) && b.items.some(it => it && it.lab === '得点圏打率')); if (!blk || !S) return out;
      const it = blk.items.find(x => x && x.lab === '得点圏打率'), p = id === 'ME' ? N.me && N.me.p : N.L.players[id]; if (!p || p.pos === 'P') return out;
      const a = S.bs[id], t = id === 'ME' ? N.me.team : p.team, lg = TEAM[t] ? TEAM[t].lg : null; if (!a || !lg) return out;
      const prog = Math.max(0.05, num(S.done) / num(S.N, 143)), qB = Math.floor(num(S.N, 143) * 3.1 * prog), thr = Math.min(40, Math.max(10, Math.floor(qB * 0.15)));
      const inLg = Object.entries(S.bs).filter(([i2]) => { const q2 = i2 === 'ME' ? N.me.team : (N.L.players[i2] || {}).team; if (!TEAM[q2] || TEAM[q2].lg !== lg) return false; const pp = i2 === 'ME' ? N.me.p : N.L.players[i2]; return pp && pp.pos !== 'P'; });
      const list = uMemo(`rkrisp|${uSKey(S)}|${lg}|${thr}`, () => inLg.filter(([, x]) => mv(x, B.RAB) >= thr).map(([i2, x]) => [i2, rispOf(x)]).sort((x, y) => y[1] - x[1]));
      const v = rispOf(a), P2 = rkPlace(list, id, v, 1), ok = P2.q;
      it.val = fmtAvg(v); it.sub = ok ? `${rkLgS(lg)}${P2.rank}位` : '規定未満';
      it.col = ok && P2.rank <= 3 ? NU.gold : ok && P2.rank <= 10 ? '#ffffff' : ok ? '#c9d2e6' : NU.t3;
    } catch (e) { }
    return out;
  };
  const _um = uMemo;
  uMemo = function (key, fn) {
    try { if (typeof key === 'string' && key.startsWith('mtp|') && typeof FS_OPEN !== 'undefined') { const id = key.slice(key.lastIndexOf('|') + 1); if (FS_OPEN[id]) key += '|farmopen'; } } catch (e) { }
    return _um.call(this, key, fn);
  };
}
