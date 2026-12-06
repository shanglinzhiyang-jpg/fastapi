// 試験の入力の保護（2026-12-06、ユーザーの指示「試験入力の保護、ハッシュ管理、再生成手順の記録」）
// きっかけ：回帰試験の出力のフォルダ（out/r76〜r96）を片づけたとき、その中にあった試験の入力 out/r76/pq_state.json も消した。
// node inputs_protect.js add <path> <kind> "<作りなおし方>" ["<使う試験>"]   台帳に足し、ハッシュをとり、保管の写し（gzip）を作る
// node inputs_protect.js check [--restore]                                  全部を確かめる。無いものは --restore で保管の写しから戻す（ログに出す）。中身がちがうものは不合格
// node inputs_protect.js list
// 台帳：$S/inputs/MANIFEST.json。保管の写し：$S/inputs/store/<sha256>.gz。フォルダ（headless）は、中の全ファイルのハッシュから作るハッシュだけ（写しは作らない）。
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad', I = S + '/inputs', MF = I + '/MANIFEST.json', ST = I + '/store';
fs.mkdirSync(ST, { recursive: true });
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const rel = p => { const a = path.resolve(S + '/harness', p.replace(/^\$S\//, S + '/')); if (!a.startsWith(S + '/')) throw new Error('作業場所の外：' + p); return a.slice(S.length + 1); };
const walk = d => { const out = []; for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) { const f = path.join(d, e.name); if (e.isDirectory()) out.push(...walk(f).map(x => e.name + '/' + x)); else out.push(e.name); } return out; };
const dirHash = a => { const files = walk(a); return { sha256: sha(files.map(f => f + ' ' + sha(fs.readFileSync(path.join(a, f)))).join('\n')), files: files.length }; };
const load = () => { try { return JSON.parse(fs.readFileSync(MF, 'utf8')); } catch (e) { return { note: '試験の入力の台帳。消さない・書きかえない。作りなおしたら add で台帳も新しくする', entries: [] }; } };
const saveMF = m => { const t = MF + '.tmp'; fs.writeFileSync(t, JSON.stringify(m, null, 1)); fs.renameSync(t, MF); };
const [cmd, ...a] = process.argv.slice(2);
if (cmd === 'add') {
  const [p, kind, regen, usedBy] = a, r = rel(p), abs = S + '/' + r, m = load(); const st = fs.statSync(abs);
  const e = { path: r, kind, regen: regen || '未記録', usedBy: usedBy || '', added: new Date().toISOString().slice(0, 10) };
  if (st.isDirectory()) Object.assign(e, { type: 'dir' }, dirHash(abs));
  else { const b = fs.readFileSync(abs); Object.assign(e, { type: 'file', size: b.length, sha256: sha(b) }); const sf = ST + '/' + e.sha256 + '.gz'; if (!fs.existsSync(sf)) { fs.writeFileSync(sf + '.tmp', zlib.gzipSync(b, { level: 6 })); fs.renameSync(sf + '.tmp', sf); } e.store = 'inputs/store/' + e.sha256 + '.gz'; }
  m.entries = m.entries.filter(x => x.path !== r).concat([e]).sort((x, y) => x.path.localeCompare(y.path)); saveMF(m);
  console.log('add', r, e.type, e.sha256.slice(0, 16), e.size || e.files);
} else if (cmd === 'check') {
  const restore = a.includes('--restore'), m = load(); let bad = 0, miss = 0, rest = 0;
  for (const e of m.entries) { const abs = S + '/' + e.path; let ok = false, why = '';
    try { const st = fs.statSync(abs); if (e.type === 'dir') { const h = dirHash(abs); ok = h.sha256 === e.sha256; if (!ok) why = `中身がちがう（ファイル ${h.files}／台帳 ${e.files}）`; }
      else { const h = sha(fs.readFileSync(abs)); ok = h === e.sha256; if (!ok) why = '中身がちがう'; } }
    catch (x) { why = '無い';
      if (restore && e.type === 'file' && e.store && fs.existsSync(S + '/' + e.store)) { const b = zlib.gunzipSync(fs.readFileSync(S + '/' + e.store)); if (sha(b) === e.sha256) { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, b); ok = true; rest++; why = '無かったので保管の写しから戻した（ハッシュ一致）'; } } }
    if (!ok) { if (why === '無い') miss++; else bad++; }
    if (!ok || why) console.log(`${ok ? 'RESTORED' : 'FAIL'} ${e.path}：${why}${ok ? '' : `。作りなおし方：${e.regen}`}`); }
  console.log(`INPUTS ${m.entries.length} 件：不合格 ${bad + miss}（無い ${miss}・ちがう ${bad}）・戻した ${rest}`); process.exit(bad + miss ? 1 : 0);
} else if (cmd === 'list') { for (const e of load().entries) console.log(e.type.padEnd(4), (e.sha256 || '').slice(0, 16), e.path, '|', e.regen.slice(0, 80)); }
else { console.log('使い方：add <path> <kind> "<作りなおし方>" ["<使う試験>"] | check [--restore] | list'); process.exit(2); }
