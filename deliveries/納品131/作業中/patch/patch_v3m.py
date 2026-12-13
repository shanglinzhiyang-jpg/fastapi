# 納品131 最終評価で見つけた不具合（FF・ダブルヘッダーありのセーブ）の直し。版 1・2・3 とも（130 からある不具合）。
# ゲームのエンジンは、ダブルヘッダーの日に 1 歩（kmPlayOne / 1 日）で自分の試合を 2 つ進めることがある（雨天中止の振替など。種で変わる）。
# これまでは、試行の記録の読み取り（_cmpGR）が「自分の試合がちょうど 1 つ増えた」ときだけ記録を作り、2 つ増えたときも「試合が無い」と同じに扱って
# 「シーズンの試合が期間より先に終わった」（stop: seasonEnd・status: unmet）と止めていた（まちがった報告）。
# 直し：
#  1. 1 歩で 2 試合以上進んだ試行は、1 試合ずつ選べないので候補にしない（確定しない。試行・予算には数える）。別の種で 1 試合の試行を探す。
#  2. その試合の試行が 3 回とも全部そうなら、status: blocked（reason: MULTI_GAME_STEP）で止める（確定していない。PLAYER_ABSENT と同じ形）。
#  3. エンジンの試合の数：2 試合目からを used.extraGames に数える（E＝試行＋作りなおし＋残りの消化＋extraGames）。先読みの見本も同じ。
#  4. 残りの消化（onBudget: playOut）でも同じ（捨てた歩の試合は extraGames に数える。3 回続けば blocked）。
#  5. ダブルヘッダーありの設定で始めたら、warnings に書く。
# 1 歩で 1 試合ずつ進む試行（これまでのすべての開発用・調整用・最終評価用の組。seasonEnd で止まった組は FF だけ）では、どの行も通らないので結果は変わらない。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
reps = [
 # 1. 試行：2 試合以上進んだら印をつけて返す
 ("const GR = this._cmpGR(C, this._cmpBase0); this._cmpBuf = null; if (!GR) { cur.noGame = (cur.noGame || 0) + 1; return { noGame: true }; }",
  "const GR = this._cmpGR(C, this._cmpBase0); this._cmpBuf = null; if (!GR) { const dG = this._cmpMulti(C, this._cmpBase0, 1); if (dG >= 2) { cur.multi = (cur.multi || 0) + 1; return { t, seed, multi: dG }; } cur.noGame = (cur.noGame || 0) + 1; return { noGame: true }; }"),
 # 2. 探索の輪：候補にしない。3 回とも全部なら blocked
 ("        if (x && x.noGame) { stop = 'seasonEnd'; break; }\n",
  "        if (x && x.noGame) { stop = 'seasonEnd'; break; }\n"
  "        if (x && x.multi) { /* エンジンの 1 歩で自分の試合が 2 つ以上進んだ（ダブルヘッダーなど）：1 試合ずつ選べないので候補にしない（確定しない。試行・予算には数える）。この試合の試行が 3 回とも全部そうなら止める */\n"
  "          if (cur.multi >= 3 && cur.multi === cur.t) { const pl = C.sched && C.sched[C.gi]; C.blocked = { game: C.gi + 1, tries: cur.t, reason: 'MULTI_GAME_STEP', date: pl ? pl.date : null, games: x.multi }; stop = 'blocked'; break; } x = null; }\n"),
 # 3. 先読みの見本
 ("this._cmpBuf = null; C.used.tries++; C.used.la = (C.used.la || 0) + 1; if (!GR) continue;",
  "this._cmpBuf = null; C.used.tries++; C.used.la = (C.used.la || 0) + 1; if (!GR) { this._cmpMulti(C, base, 1); continue; }"),
 # 4. 残りの消化
 ("const GR = this._cmpGR(C, this._cmpBase0); if (!GR) break;",
  "const GR = this._cmpGR(C, this._cmpBase0); if (!GR) { this._cmpBuf = null; if (this._cmpMulti(C, this._cmpBase0, 0) >= 2) { mc++; if (mc >= 3) { const pl = C.sched && C.sched[C.gi]; C.blocked = { game: C.gi + 1, tries: cur.t, reason: 'MULTI_GAME_STEP', date: pl ? pl.date : null, playOut: true }; return 'blocked'; } continue; } break; } mc = 0;"),
 ("  P._cmpPlayOut = async function (C) { while (C.gi < C.G) {",
  "  P._cmpPlayOut = async function (C) { let mc = 0; /* mc：1 歩で 2 試合以上進んだ歩が続いた数 */ while (C.gi < C.G) {"),
 ("if (C.spec.onBudget === 'playOut') { await this._cmpPlayOut(C); stop = 'done'; break; }",
  "if (C.spec.onBudget === 'playOut') { const po = await this._cmpPlayOut(C); stop = po === 'blocked' ? 'blocked' : 'done'; break; }"),
 # 3. 数え方：E と進み具合
 ("engineGames: C.used.tries + C.used.rebuilds,",
  "engineGames: C.used.tries + C.used.rebuilds + (C.used.extraGames || 0),"),
 ("rebuilds: C.used.rebuilds, errors: C.used.errors,",
  "rebuilds: C.used.rebuilds, ...(C.used.extraGames ? { extraGames: C.used.extraGames, multiGameTries: C.used.multiTries || 0 } : {}), errors: C.used.errors,"),
 # 5. ダブルヘッダーありの設定の注意
 ("    const ap = this._cmpSettingsApply(C); C.settings.applied = ap.applied; C.warnings.push(...ap.warn.map(m => ({ class: 'warning', msg: m })));",
  "    const ap = this._cmpSettingsApply(C); C.settings.applied = ap.applied; C.warnings.push(...ap.warn.map(m => ({ class: 'warning', msg: m })));\n"
  "    try { if (this.ev('npbCfg')(this._N()).dblh === 'on') C.warnings.push({ class: 'warning', code: 'DOUBLE_HEADER', msg: 'ダブルヘッダーありの設定です。ダブルヘッダーの日は、エンジンの 1 歩で自分の試合が 2 つ進むことがあり、1 試合ずつ選べません。その試行は候補にせず、別の種で 1 試合の試行を探します（その試合の試行が 3 回とも 2 試合なら blocked・reason: MULTI_GAME_STEP で止める）' }); } catch (e) { }"),
]
for o, n in reps:
    assert s.count(o) == 1, o
    s = s.replace(o, n)
# 助けの関数：_cmpGR の直前に足す
anchor = "  P._cmpGR = function (Z, base) {"
assert s.count(anchor) == 1
helper = ("  /* エンジンの 1 歩で自分の試合が 2 つ以上進んだか（ダブルヘッダーなど。納品131 の直し）。進んだ数を返す。2 以上なら、ほかで数えていないエンジンの試合（counted が 1 なら 2 試合目から、0 ならその歩の全部）を used.extraGames に足す */\n"
          "  P._cmpMulti = function (C, base, counted) { const dG = this._myGames(this._N()) - base.myGames; if (dG >= 2) { C.used.extraGames = (C.used.extraGames || 0) + dG - counted; C.used.multiTries = (C.used.multiTries || 0) + 1; } return dG; };\n")
s = s.replace(anchor, helper + anchor)
open(p, 'w', encoding='utf-8').write(s); print('ok')
