// =============================================================================================
//  物理エンジン（physics-v1）の本塁打にも、強打者の飛距離の範囲を当てはめる（ユーザーの指示 2026-12-10）
//  ・物理の打球で本塁打かどうかを決めたあと（bp4HrD：本塁打の記録を作るところ）で、記録・画面に出す飛距離だけを範囲の中にする。
//    本塁打かどうか・打球の軌道・守備・試合の結果は変えない。打球速度は飛距離から計算しなおす（hrlFix。tm_O53_99_zzhrleg.js）
//  ・名前の順で物理（tm_O53_99_zzzephys.js）より後に読む必要があるので、別のモジュールにした
// =============================================================================================
{
  if (typeof bp4HrD === 'function' && typeof hrlFix === 'function') {
    const _h = bp4HrD; bp4HrD = function (st, rec) {
      const h = _h.apply(this, arguments);
      try {
        const b = st && st.b; if (h && b && hrlRange(b)) { const L = (rec && rec.launch) || {};
          hrlFix(h, b, `bp|${b.id}|${st.inn}|${st.bottom ? 1 : 0}|${st.outs}|${st.pa != null ? st.pa : ''}|${L.v}|${L.th}|${L.ph}`); }
      } catch (e) { console.error('[hrl] phys', e); }
      return h;
    };
  }
}
