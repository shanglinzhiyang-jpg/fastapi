// ===== S1-B：ドラフトの記録を、記録した時点の独立した写しにする（2026-12-06） =====
// 前の版：入団の処理（元のゲームの draftTake・draftRest、オフの offDrJoin、育成の offIkJoin）が、ドラフトの候補の記録の p を
//   そのまま選手（N.L.players[id]）にするので、記録と選手が同じオブジェクトになっていた。常駐ではあとの成長・開幕後の項目が記録にも見え、
//   セーブを読みなおすと見えない（JSON にすると別々になる）。
// この版：入団の処理のすぐあとで、記録の側の p だけを、その時点の写し（JSON の往復＝セーブと同じ形）に置きかえる。
//   選手のオブジェクトはそのまま（ほかの参照を切らない）。引数・戻り値は元のまま。新しいセーブのキーは足さない。
//   古いセーブは、読みこんだ時点で記録と選手が別々のオブジェクトなので、変換しない。
{
  const s1drClone = o => JSON.parse(JSON.stringify(o));
  const s1drFix = (C, L) => { let n = 0; if (!C || typeof C !== 'object') return 0; for (const cid of Object.keys(C)) { const c = C[cid]; if (!c || typeof c !== 'object' || !c.p || typeof c.p !== 'object') continue; const id = c.p.id != null ? c.p.id : cid; if (L[id] === c.p || L[cid] === c.p) { c.p = s1drClone(c.p); n++; } } return n; };
  // 記録と選手の共有を切る（切った数を返す）。対象：オフのドラフトの全年度の候補、元のゲームのドラフト（N.S.draft）の候補
  var s1drDetach = function (N) {
    let n = 0;
    try {
      const L = N && N.L && N.L.players; if (!L) return 0;
      const D = N.tm && N.tm.off && N.tm.off.dr; if (D && typeof D === 'object') for (const y of Object.keys(D)) { const R = D[y]; if (R && typeof R === 'object') n += s1drFix(R.cands, L); }
      const SD = N.S && N.S.draft; if (SD && typeof SD === 'object') n += s1drFix(SD.cands, L);
      // 入団を断ってアマチュアで続ける選手（dr.later）：その年の候補の記録と同じオブジェクトだと、何年かあとに候補へ戻るときの書きかえ（年齢など）が、
      // 前の年の記録にも入る。later の側を、その時点の写しにする（前の年の記録はそのまま）
      if (D && Array.isArray(D.later)) for (const x of D.later) { if (!x || !x.c || typeof x.c !== 'object') continue; const R = D[String(x.y)], c0 = R && R.cands && R.cands[x.c.id]; if (c0 === x.c) { x.c = s1drClone(x.c); n++; } }
    } catch (e) { }
    S1DR.cut += n; return n;
  };
  var S1DR = { cut: 0, calls: 0 };
  const s1drWrap = (orig, nOf) => function () { const r = orig.apply(this, arguments); try { S1DR.calls++; const N = nOf(arguments); if (N) s1drDetach(N); } catch (e) { } return r; };
  if (typeof draftTake === 'function') draftTake = s1drWrap(draftTake, a => a[0]);
  if (typeof draftRest === 'function') draftRest = s1drWrap(draftRest, a => a[0]);
  if (typeof offDrJoin === 'function') offDrJoin = s1drWrap(offDrJoin, a => a[0]);
  if (typeof offIkJoin === 'function') offIkJoin = s1drWrap(offIkJoin, a => a[0]);
  if (typeof offDrNegotiate === 'function') offDrNegotiate = s1drWrap(offDrNegotiate, a => a[0]);
}
