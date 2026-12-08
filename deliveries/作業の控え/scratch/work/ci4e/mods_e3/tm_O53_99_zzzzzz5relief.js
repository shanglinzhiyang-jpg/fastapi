// ===== 直し版 RL1：継投のあと、最初の打者の打席で前の投手の名前・球数が出る不具合（表示だけ） =====
// 試合の処理は打席の始まりに「打席」の知らせ（kind:'pa'）を出し、画面の V.cur・V.lastE はそれを指す。
// 采配の継投（または投手に代打を出したあとの投手の穴うめ）は、知らせのあとで試合の処理が行うので、
// その打者の打席が終わるまで、知らせの pid・pc・pl が前の投手のままになる。実際に投げるのは F.pit。
// ここでは lvPump と finalLoadPitch（1035 の一球の途中保存から戻す）のあとで、知らせの3つの値を F.pit に合わせる。
// 試合の処理・1035 の区間・乱数・セーブの形は変えない。新しいキーは足さない（知らせの既存の値を書きかえるだけ）。
{
  const rlSync = V => {
    try {
      const e = V && V.cur;
      if (!e || e.kind !== 'pa' || e.side !== 'pit' || V.done) return;
      const F = e.F, id = F && F.pit;
      if (!id || e.pid === id) return;
      const pg = V.ctx && V.ctx.__pg, line = pg && pg[id];
      const thrown = V.seq ? Math.max(0, V.seq.length - num(V.seqOff)) : 0; // この打席で新しい投手が投げた球
      e.pid = id;
      e.pc = Math.max(0, num(F.pc) - thrown); // 代わった時点の球数（changePitcher で 0）
      if (line) e.pl = line;
    } catch (er) { console.error('[rl] sync', er); }
  };
  if (typeof lvPump === 'function') { const _p = lvPump; lvPump = function (V, val) { try { return _p.apply(this, arguments); } finally { rlSync(V); } }; }
  if (typeof finalLoadPitch === 'function') { const _f = finalLoadPitch; finalLoadPitch = function (V, cp) { const r = _f.apply(this, arguments); rlSync(V); return r; }; }
}
