#!/bin/bash
# 体の記録（BODY 1.0）：シーズンの切りかえ（AI DIRECT COMMAND で1年まるごと → オフ → 次の年の開幕 → 3日）
# bash body_season.sh <headlessDir> <workDir>
set -u
HD=$(cd "$1" && pwd); W=$2; rm -rf "$W"; mkdir -p "$W"; W=$(cd "$W" && pwd); SV=$W/save.json
cd "$HD"
run() { node --max-old-space-size=12000 ai-manager.mjs "$@" --save "$SV" > "$W/$1.$(date +%s%N).json" 2> "$W/err.log" || { echo "FAIL $*"; tail -5 "$W/err.log"; exit 1; }; }
run init --team G --year 2004
run advance --until season-end --report none
node ai-manager.mjs report --type body --player 阿部 --save "$SV" > "$W/body_end.json" 2>>"$W/err.log"
run offseason advance --until opening
node ai-manager.mjs report --type body --save "$SV" > "$W/body_open.json" 2>>"$W/err.log"
run advance --days 3 --report none
node ai-manager.mjs report --type body --save "$SV" > "$W/body_d3.json" 2>>"$W/err.log"
node ai-manager.mjs report --type body --player 阿部 --save "$SV" > "$W/body_d3_abe.json" 2>>"$W/err.log"
node -e '
const fs = require("fs"), W = process.argv[1];
const S = JSON.parse(fs.readFileSync(W + "/save.json", "utf8"));
const find = o => { if (!o || typeof o !== "object") return null; if (o.bd && o.bd.v === 1 && o.bd.P) return o; for (const k of Object.keys(o)) { const r = find(o[k]); if (r) return r; } return null; };
const N = find(S), B = N && N.bd, ys = B ? Object.keys(B.hist).map(Number) : [];
const H = B && B.hist[2004], end = JSON.parse(fs.readFileSync(W + "/body_end.json", "utf8")), d3 = JSON.parse(fs.readFileSync(W + "/body_d3.json", "utf8")), abe = JSON.parse(fs.readFileSync(W + "/body_d3_abe.json", "utf8"));
const pick = r => (r.report || r.result || r);
const E = pick(end), D = pick(d3), A = pick(abe);
const ep = E.player || (E.body && E.body.player) || E, ap = A.player || (A.body && A.body.player) || A;
const out = { year: N && N.S && N.S.y, bdYear: B && B.y, histYears: ys, hist2004Players: H ? Object.keys(H.P).length : 0, hist2004Inj: H ? H.inj.length : 0,
  endSeason: ep && ep.season, d3Season: ap && ap.season, d3Games: ap && ap.recentGames && ap.recentGames.length, d3Kinds: ap && ap.recentGames ? [...new Set(ap.recentGames.map(g => g.game))] : null, d3Days: ap && ap.recentDays && ap.recentDays.length, d3Inj: ap && ap.injuryHistory && ap.injuryHistory.length,
  teamPlayers: (D.players || (D.body && D.body.players) || []).length, ev: B && B.ev.length, recs: B && Object.keys(B.P).length };
const ok = out.year === 2005 && out.bdYear === 2005 && ys.includes(2004) && out.hist2004Players > 300 && out.hist2004Inj > 10 && out.endSeason && out.endSeason.games > 100 && out.d3Season && out.d3Season.year === 2005 && out.d3Season.games >= 1 && out.d3Season.games === out.d3Games && out.d3Season.pa > 0 && out.d3Season.pa < out.endSeason.pa && out.teamPlayers >= 25;
console.log((ok ? "PASS" : "FAIL") + " BD-11 " + JSON.stringify(out));
fs.writeFileSync(W + "/result.json", JSON.stringify({ ok, ...out }, null, 1));
' "$W"
