// 修正32の試験の共通部分：オリジナル球団（「チームを一から作る」）のゲームをヘッドレスで作る
const path = require('path');
function newCustom(H, slot, opt = {}) {
  H._act && H._act();
  const st = { v: 1, solo: 1, name: '検証 監督', day: 1, clock: { min: 420 }, money: 1000000, fame: 0, fans: 0, stamina: 100, maxStamina: 100, life: { stress: 15, hunger: 70 },
    profile: { familyName: '検証', givenName: '監督', age: 45, gender: 'm' }, look: { hair: 'short', hairColor: 'black', skin: 'fair' }, flags: {}, route: 'mgr', evInit: 'off', mode: 'mgr', realRoster: true, mgrTeam: slot,
    custom: { slot, name: opt.name || 'ドット・ドリームス', short: opt.short || 'ドット', color: '#c8102e', budget: 'free' } };
  H.lsOf && H.lsOf(st);
  const G = H.G; G.state = st; G.stack = []; G.morningNotes = []; H.API.openNPB(G);
  return H._N();
}
const SC = (picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.right ? '：' + x.right : '')), note: opt && opt.note }); const v = picks[i++]; if (v === undefined) throw new Error('台本の終わり: ' + t); return v; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; };
module.exports = { newCustom, SC };
