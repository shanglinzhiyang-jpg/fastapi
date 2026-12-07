#!/usr/bin/env node
// DOT-NPB　AI DIRECT COMMAND 1.0 の入口。node ai-manager.mjs <コマンド> [--オプション 値] ...
// 結果は標準出力に JSON（1つ）。診断は標準エラー。終了コード：成功 0・失敗 1。
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { AiDirect, HELP } = require('./ai-direct.js');
const argv = process.argv.slice(2);
const camel = s => s.replace(/-([a-z])/g, (m, c) => c.toUpperCase());
function parse(list) { const a = {}; let cmd = null; for (let i = 0; i < list.length; i++) { const s = list[i];
  if (s.startsWith('--')) { const eq = s.indexOf('='); let k, v; if (eq > 0) { k = s.slice(2, eq); v = s.slice(eq + 1); } else { k = s.slice(2); const nx = list[i + 1]; if (nx != null && !nx.startsWith('--')) { v = nx; i++; } else v = true; }
    k = camel(k); if (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v) && !['requestId', 'player', 'pitcher', 'batter', 'game', 'lineup', 'rotation', 'closer', 'nextStarter', 'team', 'emergency', 'spRestFor'].includes(k)) v = Number(v); a[k] = v; }
  else if (!cmd) cmd = s; else (a._ = a._ || []).push(s); } return { cmd, a }; }
let { cmd, a } = parse(argv);
// 出力をすべて書き終えてから終了する（パイプのとき、process.exit を先に呼ぶと大きな JSON が途中で切れるため）
const finish = (o, pretty, code) => { process.stdout.write(JSON.stringify(o, null, pretty ? 2 : 0) + '\n', () => process.exit(code)); };
if (!cmd || cmd === 'help' || (a.help && !cmd)) finish({ schemaVersion: '1.0', ok: true, command: 'help', help: HELP }, true, 0);
else if (a.help) finish({ schemaVersion: '1.0', ok: true, command: 'help', help: { usage: HELP.usage, command: cmd, options: HELP.commands[cmd] || '（そのコマンドはありません）', common: HELP.common } }, true, 0);
else await main();
async function main() {
if (cmd === 'advance-month') { cmd = 'advance'; a.until = 'month-end'; }
if (cmd === 'resume') cmd = 'status';
const D = new AiDirect({ save: a.save, mode: a.mode });
const res = await D.run(cmd, a);
finish(res, !!a.pretty, res.ok ? 0 : 1);
}
