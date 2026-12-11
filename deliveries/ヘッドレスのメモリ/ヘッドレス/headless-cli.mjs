#!/usr/bin/env node
// DOT-NPB AI専用ヘッドレスモード：コマンドライン（ブラウザを使わない。Node.js 18以上・追加のインストール不要）
//   node headless-cli.mjs run --input command.json [--out result.json]
//   node headless-cli.mjs build <dot-npb.html>      … ゲームのHTMLからエンジン（engine.js）を作り直す
//   node headless-cli.mjs commands                   … 使える命令の一覧
// command.json：{ "command": "advanceTo", "requestId": "...", "save": "kurose1995.json", "args": { "date": "1995-04-30" } }
//   または { "save": "...", "commands": [ {命令}, {命令}, ... ] }（順に実行し、最後にセーブ）
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url), here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const out = (o, code = 0) => { const s = JSON.stringify(o, null, 1); const f = opt('--out'); if (f) fs.writeFileSync(f, s); process.stdout.write(s + '\n'); process.exit(code); };
// P7（A1）：命令の一覧と「書きこむ命令」の表は、ヘッドレスの本体（headless-api.js）の表を使う（エンジンは読まない。本体はエンジンを使い始めるときに読む）
const { COMMANDS, WRITE_CMDS: WRITE } = require('./headless-api.js');
async function main() {
  const cmd = argv[0];
  if (cmd === 'commands') return out({ ok: true, commands: COMMANDS });
  if (cmd === 'build') { const html = argv[1]; if (!html) return out({ ok: false, error: { code: 'USAGE', message: 'node headless-cli.mjs build <dot-npb.html>' } }, 1); const { buildEngine } = require('./headless-build.js'); return out(buildEngine(html, path.join(here, 'engine.js'))); }
  if (cmd !== 'run') return out({ ok: false, error: { code: 'USAGE', message: 'node headless-cli.mjs run --input command.json  ／  build <html>  ／  commands' } }, 1);
  const inp = opt('--input'); if (!inp) return out({ ok: false, error: { code: 'USAGE', message: '--input command.json がいる' } }, 1);
  let J; try { J = JSON.parse(fs.readFileSync(inp, 'utf8')); } catch (e) { return out({ ok: false, error: { code: 'BAD_INPUT', message: String(e.message) } }, 1); }
  const list = Array.isArray(J.commands) ? J.commands : [J], save = J.save || list[0].save || null;
  let meta = null; if (save && fs.existsSync(save)) { try { meta = JSON.parse(fs.readFileSync(save, 'utf8')).meta || null; } catch (e) { return out({ ok: false, error: { code: 'BAD_SAVE', message: `セーブを読めない：${e.message}` } }, 1); } }
  const { DotHeadless } = require('./headless-api.js');
  const seed = J.seed != null ? J.seed : meta && meta.seed != null ? meta.seed : 1;
  const H = new DotHeadless({ seed, det: J.det !== false, logDir: save ? save.replace(/\.json$/i, '') + '.logs' : (J.logDir || null) });
  const results = []; let changed = false;
  if (save && fs.existsSync(save) && list[0].command !== 'newSeason') { const r = await H.run({ command: 'loadSave', args: { path: save } }); if (!r.ok) return out({ ok: false, error: r.error, results: [r] }, 1); }
  for (const c of list) {
    const r = await H.run({ ...c, args: c.args || {} }); results.push(r);
    if (!r.ok) break; if (WRITE.has(c.command)) changed = true;
  }
  const last = results[results.length - 1] || { ok: false };
  /* 納品129：試行を確定せずに終わったら、試行の前の状態にもどす（確定していない試行をセーブしない） */
  if (H._trial) { try { H.trialEnd(); } catch (e) { } last.warnings = [...(last.warnings || []), '試行を確定せずに終わったので、試行の前の状態にもどした（trialCommit か、一回で終わる trial を使う）']; }
  if (save && changed && last.ok) { const r = H.exportSave(save); last.savePath = save; last.saveBytes = r.bytes; }
  if (!last.ok && changed && save) last.warnings = [...(last.warnings || []), 'エラーの前までの命令の結果はセーブしていない（セーブは元のまま）'];
  return out(list.length === 1 ? last : { ok: results.every(r => r.ok), results, savePath: save || null }, last.ok ? 0 : 1);
}
main().catch(e => out({ ok: false, error: { code: 'CRASH', message: String(e && e.stack || e) } }, 1));
