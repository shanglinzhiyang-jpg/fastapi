// 読み直したあとに、エンジンの中の記憶を作りなおす「直し」の候補（試験用）
module.exports = {
  tpace: H => H.ev(`(()=>{ khPace(CUR_G || window.__game, CUR_N || window.__game.state.npb); return Object.keys(KM_TPACE).length; })()`),
};
