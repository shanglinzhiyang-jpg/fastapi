#!/usr/bin/env node
// DOT-NPB　AI DIRECT COMMAND の常駐の形（エンジンを読みこんだまま、命令を待つ）。
//   node ai-server.mjs [--save PATH] [--mode canonical|continuous]
// 標準入力：1行に1つの JSON の命令。例 {"id":"1","command":"advance","args":{"games":3,"report":"none"}}
//   command と args は、コマンドライン（ai-manager.mjs）のコマンドと --オプション と同じ（オプションの名前は camelCase：--request-id → requestId）。
//   args.save で別のセーブも使える（セーブごとにエンジンを1つ持つ）。
// 標準出力：1行に1つの JSON の結果（命令の id がつく）。命令は来た順に1つずつ実行する。診断は標準エラー。
// 特別な命令：ping（生きているか）・stats（読みこみ・再利用の回数）・shutdown（終わる）。標準入力が閉じたら、残りの命令を終えてから終わる。
// 速さ：エンジンの読みこみ（数秒）とセーブの読みこみは、最初の1回だけ。そのあとは、ディスクのセーブが最後に確定したものと同じで、
//   メモリのゲームの状態も同じときだけ、メモリのエンジンをそのまま使う（違えば読みこみ直す）。
// 復旧：エラーになった命令のあとは、メモリのエンジンを捨てて、最後に確定したセーブから読みこみ直す（セーブはエラーの前のまま）。
import { createRequire } from 'module';
import readline from 'readline';
const require = createRequire(import.meta.url);
const path = require('path');
const { AiDirect, TOOL_VERSION } = require('./ai-direct.js');
const argv = process.argv.slice(2), opt = {};
for (let i = 0; i < argv.length; i++) { const s = argv[i]; if (s.startsWith('--')) { const k = s.slice(2), v = argv[i + 1]; if (v != null && !v.startsWith('--')) { opt[k] = v; i++; } else opt[k] = true; } }
const defSave = path.resolve(opt.save || 'saves/current.json'), defMode = opt.mode || 'canonical';
const DS = new Map(); const getD = save => { const k = path.resolve(save || defSave); if (!DS.has(k)) DS.set(k, new AiDirect({ save: k, mode: defMode, resident: true })); return DS.get(k); };
const write = o => new Promise(r => process.stdout.write(JSON.stringify(o) + '\n', r));
const stats = () => [...DS.entries()].map(([save, D]) => ({ save, ...D.stats, cached: !!D._cache }));
let chain = Promise.resolve(), n = 0;
async function handle(line) {
  if (!line.trim()) return;
  let req; try { req = JSON.parse(line); } catch (e) { return write({ ok: false, error: { code: 'BAD_JSON', message: String(e.message || e) } }); }
  const id = req.id == null ? null : req.id; let cmd = req.command; const a = { ...(req.args || {}) }; n++;
  if (cmd === 'ping') return write({ id, ok: true, command: 'ping', tool: TOOL_VERSION, resident: true, handled: n });
  if (cmd === 'stats') return write({ id, ok: true, command: 'stats', handled: n, engines: stats() });
  if (cmd === 'shutdown') { await write({ id, ok: true, command: 'shutdown', handled: n, engines: stats() }); process.exit(0); }
  if (cmd === 'advance-month') { cmd = 'advance'; a.until = 'month-end'; } if (cmd === 'resume') cmd = 'status';
  const D = getD(a.save); D.mode = (a.mode || defMode) === 'continuous' ? 'continuous' : 'canonical';
  const s0 = { ...D.stats };
  let res; try { res = await D.run(cmd, a); } catch (e) { res = { ok: false, command: cmd, error: { code: 'ERROR', message: String(e && e.message || e) } }; }
  const used = D.stats.reused > s0.reused ? 'reused' : D.stats.loaded > s0.loaded ? 'loaded' : 'none';
  return write({ id, ...res, resident: { engine: used, discardedOnError: D.stats.discardedOnError > s0.discardedOnError } });
}
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', line => { chain = chain.then(() => handle(line)).catch(e => write({ ok: false, error: { code: 'ERROR', message: String(e && e.message || e) } })); });
rl.on('close', () => { chain.then(() => process.exit(0)); });
