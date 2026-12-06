# DOT-NPB / TEAM MANAGEMENT AI — working notes (for recovery after context compaction)

Paths (scratchpad = /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad):
- orig/dot-npb.original.html (read-only, sha fc2352919363528ecb49ad0fab1912704c571df0fce7b50b4553b6ed480ebbf6)
- spec/TEAM_MANAGEMENT_AI_v1.5_restored_full.md, spec/restored_p15-45.md, spec/ACCEPTANCE_84.md, spec/..._p15-45_restored.pdf
- build/build.py PHASE → out/dot-npb.PHASE.html (patches_PHASE.py exact replace inside NPB_factory; tm_PHASE.js inserted before `return { install: soloInstall, beforeSave:`). Guards: outside factory identical; 1035 FINAL region identical.
- harness/lib.js: boot(file) (sets window.__TM_TEST → window.__tmEval(src) direct-eval inside NPB_factory), newMgrGame(p,{team,league:{T:1987}}), days(p,n) (calls G.soloNextDay(); one call ≈ 2–3 game days; 140 games ≈ 60 s)

## Architecture facts
- All baseball code in `function NPB_factory(E){"use strict"; ...}` (HTML line 26029 → ~116337). Extension pattern used by codebase: `const _x = fn; fn = function(...){...}` (rebinding works for all callers).
- Host shell (outside factory, line ~116534+): G = window.__game; newState(o) 116718; start() 116797 calls API.openNPB(G); G.soloNextDay(); save via dbGet/dbSet 'slot1' or localStorage 'dotnpb_slot1' (116652). beforeSave hook in factory return.
- getN(g, create) 32795; advance(g) 32814 → processDay(g,N,d,out) per day. Solo wraps: genLeague→kmRealLeague(L, special) 63433 when realRoster; getN→kmInit(g,N,tid) 63483 for mode 'mgr'; advance blocked while N.mgr.hold.
- N.mgr = { team, ord:{dh,nodh}, rot, cl, su:[], sty, money, trades, frc, frY, hist, log, trust, contract, ... }. T = N.L.teams[tid]: bat/pit = 1軍, fb/fp = 2軍.
- mgrPrep 37864 (CPU/auto) — overridden for manager mode at 63524 (kmApply 63539). mgrLineup 37744. S.fat updated at prep (37900): +1 if selected, -2 otherwise, only when !opt.noRotate. Prep for previews: 33463 (noRotate), 114278.
- simGame(ctx, home, away, opt) 26514 → simGameGen 28255. res keys: hs, as, ls, inn, w,l,sv,hld,hr,bh{id:[pa,h]},bl, bx{id:[11 cols]}, pl{pitchers}, err, sb, ph, full, leadSummary, duel, ai1035, ump, ej.
- 1035 FINAL: AI1035 at 26518 … simGameGen start (region guarded).

## Trades / signings (agent report)
- Active trade code k80/k81 108235–108670; trEval 108323 (ratio = trPkg(give)/trPkg(take) ≥ need=1.05 (+0.15 if core) ...), trCounter 108396, trDo 108362 (non-atomic, no budget), trFix 108305 (AI), trFixMine 108382 (no FR_MAX), trRecord 108267, trOfferGen 108441 (CPU→user offers, daily via kmDaily wrap 108479), trAiBig 108484, pnTrades 43331 (CPU-CPU), foGmVeto 44165. kmTV 63640 = (ovr-30)^1.8 × ageF × pot × (fr?0.85:1). Window only enforced in UI (kmTradeOpen 63645). mine() 108596 allows injured players.
- Foreign market: kmFrCands 63682 (independent gauss draws), price from true ovr (63686), kmFrSign 63690 (K.money -= cost, no FR check, to farm), kmFrDraw 65226 shows exact abilities; k83Predict 109192 only after signing. FR_MAX=4 first team only (44458), frCount 44459, frTrim 44460 at md 117. CPU: cpuForeign 65656, pnHelpers 43391. Budget N.mgr.money seeded KM_BUDGET 63472; season update 63862.
- Value helpers: offOf 26147, defOf 26148, bvalOf 26149, spvOf 26150, rpvOf 26151, ovrOf 26152, crSal 39524 (display only).

## In-game engine (agent report)
- simGameGen 28255 is a wrapper → `function* simGameBody` 28846–29640. mk() 28853 per-team state {pit, pc, used:Set, starter}; pl() 28864 per-pitcher line (np, outs, r, er, entry/exit, ir/irs...). limitOf 28870. manage(F,Bt,inn,mid) 28910–28938 pull rules. chooseRel 28888–28909: ok = !used && rested(id); cl (9th+ lead 1–3/tied home), su1 (8th), su2 (7th), rest by situation; FALLBACK 28907 `T.pen.filter(id=>!F.used.has(id))[0]` IGNORES rested. rested(id) 28873 uses sink.rel[id] = S.rel round numbers (last 4 relief outings), doubleheader same round → can pitch both. recOf 28872. carry-over stuff 28969 (sign oddity).
- Subs: T.ph 29276; CPU PH 29282–29295; PR 29299–29307; defSub 29109–29125 (blowout rest prob tiny); fixDef 29091; leadChooseCatcher 28730–28747; live cmds 29253.
- Return base 29571; res.pl[id] = [st, outs, h, r, er, bb, k, hr, entry, np, wp, hbp, lr] (insertion order = appearance order); res.bl[id] = [pa, ab, h, k, hr, rbi, dp, bb, cs]; res.bx[id] = batting extras [sb, r, d, t, hbp, sh, sf, rab, rh, brl, bip]; res.full = players who stayed in starting non-DH position.
- playGame ~29697–29750: mkCtx 29697 (ctx.sink → S.bs/S.ps; postseason → S.pbs/S.pps[kind] 29708), dh = TEAM[h].lg==='P' (29714, no year rule), ump 29718; e.bx (user team games only, S.log cap 220) 29742: e.bx.b=[id,side,ab,h,rbi,hr,bb,k,seasonLine], e.bx.p=[id,side,outs,h,r,er,bb,k,np,seasonLine[OUT,ER,W,L,SV]].
- Accumulation in engine 29597–29619: batting G++ only for ids with bl line (def subs / PR w/o PA get no G; `appeared` set at 29593 unused). Pitching G/GS/OUT/H/HR/BB/K/R/ER/BF/NP… Relief ledger 29619 sink.rel[id].push(round) (postseason 900+games 29816). S.rel created newSeason 29650.
- ER: runner {id, resp, cid, er:true} 29455; er=false only ROE 29494 / PB scoring; no inning reconstruction. scoreRun 28946.
- Catcher: lead engine leadRow 28298 per catcher (outs,r,h,hr,bb,k,bf; charged/er via runner cid 28945); legacy: half-inning end credit 82588, cstGame 82599 → S.cst (CST 82579: GS ER H HR BB K BF W L OUT R). S.leadV2 written only in leadFinish 28793–28822 (ctx.kind==='R' && fdOn): {catchers{cid:{n,calls,...,lr,outs,r,er,charged,h,hr,bb,k,bf,gs,w,l,oldLR,...}}, pitchers, recent}.
- Injuries: none in-engine. critGame 39132 after game (0.0012 per player → p.inj=ri(5,30)); pnRound 43177–43184 per round (PN_INJ 43157); recovery decremented in critRound 39162 (all players) AND pnRound 43175 (first team) → double countdown for 1軍. Both from playRoundR 29764–29765.
- Starters: mgrPickSP 37713; S.lsp[id]=md set at prep (before game). md ≈ 3 days.
- UI ledgers: kmUseMap/kmUse/kmAvail 72770–72790 (last 24 S.log rows), lvRelNote 68915, '3連投中' 69634, lv7 81256.

## UI (agent report)
- Canvas UI. class NpbScene 31135; draw 31254; portrait ptWant(sc) 44595 → ptScene/ptTab 45517; landscape draw2 31340 → this['d_'+tab]. TABS 30736 (home, news, games, stand, stats, lead, team, prac, car, aiStrategy, +sns 72211, tv 86548). kmTabs 64176. New tab template: OB tab 73545–73556.
- Manager home menu rows kmRows(g,N) 63877; actions kmAct(sc,g,N,id) 63896 (return true from handler!). Add row by wrapping kmRows (example k92 115659–115707). Portrait home kmHome2 64677 (tiles 「監督室」), 采配 tab kmManage3 72846. U_MENU_ICON[id] 63869.
- Modals: sc.info(title, lines) 31147, sc.pick(title, items:[{label,sub,right}], {idx,note}) 31148 (-1 = cancel), sc.card(p). sc.rich(title, mk, {sub}) 46726 with blocks RB 46822: sec, note, empty, pills, table{cols,head,align,rows:[{c:[...]}]}, cards, tiles{cols,items:[{lab,val,sub,col}]}, bars{items:[{lab,v,max,txt,col}]}, kv{items:[[k,v,s,col]]}, menu{items:[{lab,sub,icon,col,go}]} (go returns richEntry(...) 46731). Landscape fallback richLines→info. Hub examples pnHubPage 47207, anaHubPage 47307. rpCompareFlow 47319 (save/restore sc.modal to run pick flows from rich).
- kmPage(sc,title,{kicker,sub,key,draw,foot,fallback}) 64966 portrait sheet. kmPtOn(sc) 65282.
- Tokens NU 30919 (t1,t2,t3,good,bad,info,gold,red,acc...), tx() 30762, NPB fonts 30752.
- Play next: soloNext chain: base 116107; wrap 63758 (kmPlayOne one game), 68213 (live). Insert outer wrapper after 68224. S_hasMyGame 68225, KM_BATCH let 63757. AI戦略 calls kmLiveRound directly (27843); kmLiveGame 68885; lvPregame 68927/69848.
- AI戦略 = finalCenter DOM dialog 27582 (FINAL_PAGES 27564). gOptMenu 109625.
- Events: crPost(N,S,a) 38438 (articles), newsPush(S,t,me) 33781, pushNews 29870, g.morningNotes, evPush 35385, kmLog 63478, kmAdvice(N) items {t,go,col} (ヘッドコーチの進言 tiles 64636; wrapper ~65878), critDaily(g,N) 39172, critGame(N,S,h,a,res,md) 39067 (wrapped many times), TV hooks playGame/awGame/playRoundR 85425.

## Season loop & saves (agent report)
- Game.soloNextDay() 116625: st.day++, then HOOKS (116641): morningHook 32886 (advance+deliverMorning), kmDaily 63776, cpuFront 65594, cpuForeign 65656, farmSim 65707. window.__solo.HOOKS exposed.
- advance 32814 (wraps 72277 SNS, 116196 hold) → processDay 38227 → processDay0 29773: rollover/newSeason, envUpdate, while (S.done < dueRounds(S,pmd)) playRoundR(...), one-shot events (S.ev/MD), S.curMd=md, evoDaily, moreDaily, ..., then npbDailyNews, critDaily.
- playRoundR(g,N,S,out,pre) 29755: S.curMd=roundMd; p5Pairs 46337 (rain→doubleheader); playGame per pair; farm/minor; critRound (inj-- all) 39162; pnRound (inj-- 1軍 + new inj) 43175; p2Round, p3Round; S.done++; every 8 rounds updateRole. wrapper 85427 tvRoundEnd.
- playGame(N,S,h,a,kind,md,round,out,preRes) 29711 (wrap 85425): mkGameCtx 29704, umpPick, dh, simGame(ctx, prepTeam(h), prepTeam(a)); foGame, handleGameRecords, npbHrNote, mgrAfter; R only critGame; evoGame, gameRec, pnGame, p5Game, p6Game, awGame; R only S.st update 29724; S.log entry 29736 if user team (cap 220) → out.games. preRes = live game (prep skipped).
- mgrPrep chain outer→inner: 114323 (k89) → 68817 (fixed slots) → 63524 (kmApply) → base 37864.
- Manager advance: soloNext chain outer→inner: 74100 → 68214 (live) → 63759 (kmPlayOne 63737: playRoundR directly, no HOOKS, while kmPending 63732 ≥2) → base. まとめ 7/30 days sets KM_BATCH.
- Prep w/o game: 33463 (no S → mgrPrep null), 37868/37872 peek SP, 68870 debug prep rotates+fat (md 0, no noRotate), 27892 AI comparison on clone, 67731/68892 kmLiveGame preps for real; abandoned live game doesn't undo.
- Dates: dateOf 30073: 120 st.day per year, 3 calendar dates per step; md 0–119 (29644); MD consts 29645 (opening 28, start 30, allstar 64, end 89, cs1 91, csf 92, js 95, draft 97). dueRounds = floor(S.N*(md-29)/60) 29675. NO off days in schedule. gamesFor 26296, interFor 26297, roundPairs 29655. S.done = rounds completed.
- S (newSeason 29649): {y,N,I,done,st,bs,ps,rel,log,ev,post,champ,fb,fp,news} + lazy fat,fm,lsp,mgrNote,curMd,fs,bvp,pbs,pps,stk,pn(43159),p2,p3,p5,p6,aw. st[tid]=[W,L,T,RS,RA]; standings() 29686.
- Postseason: pennant 29823 (S.post={fmt}), postStage1 29832, postFinal 29843, japanSeries 29857, series() 29809 → playGame kinds CS1/CSF/JS, round 900+g. Stats → S.pbs/S.pps[kind]. mgrPrep (rotation, S.fat), mgrAfter, S.rel, S.log DO update in postseason; no round-end processing (no injury heal).
- Save: Game.save 116646 → API.beforeSave(state) → JSON.stringify(g.state) → IndexedDB 'dotnpb'/'save'/'slot1' or localStorage. loadSave 116664 → start(st,false) → openNPB → getN. No schema versioning; migration in getN (finalMigrate 26529, ensureCPUTraits 33713 with version flags). Lazy accessor pattern recommended; per-season in S, persistent in N.
- Flags: __MGR_OFF, __CRIT_OFF, __INJ_OFF, __CPU_FRONT_OFF ... Debug window.__npb (advance, state, getN, run).

## Manager instructions (agent report) — ROOT CAUSES
- N.mgr (kmInit 63486): ord{dh,nodh} = [{id,pos}] or null (=AI); rot (≤6 ids; kmSetRotation 63597 rewrites p.role); cl; su[≤2]; ordT; sty; lk{ord, slot:{"4":id}, up, dn} (68781); autoRoster; lv3 approval (in-game only); lvPlan (live only). kmOn 63475. NO batter rest instructions.
- Lineup path: playGame → prepTeam(ctx,h,dh) home first → mgrPrep chain: k89 114323 → lock wrapper 68817 → kmPinApply 68822 → km wrapper 63524 → kmRealRoles → kmApply 63539 → base 37864.
- BUG: base mgrPrep computes AI lineup, then S.fat (+1/-2) at 37900 and S.mgrNote at 37904 from the AI lineup BEFORE kmApply/kmPinApply override it → fatigue and recorded lineup don't match the team that played (Bass/Furuta report). S.fat read at mgrLineup 37746/37755 (penalty), 37796 (note).
- kmApply: uses K.ord[dh?'dh':'nodh'] only if length ≥9/8; slot kept if kmOk 63538 (in T.bat, not inj, not susp) else filled from AI lineup same pos or best bvalOf; commit only if full. Silent overrides: null/short ord (interleague uses other DH mode!), failed kmOk slot, <full, exception caught (63525, 68819), pinned player forced in and inherits replaced pos (68832, no position check), lvPlan.win (69850), front AI moves without updating K.ord.
- Planned≠actual inferred: away oppSP peek after home mgrPickSP stamped S.lsp; kmAutoOrder 63574 vs real (no giveUp, no two-way exclusion, kmNextGame 64058 uses roundPairs not p5Pairs, screen DH toggle).
- Rosters: no 28/25 limit; FR_MAX 4 over bat+pit. kmSwap 63624 remaps K.ord. cpuFront/cpuFrontTeam 65604 (user team only if autoRoster): demote inj≥8 (65619), promote cpuDn==='inj' healed if better (65633), slump swaps every 10 days; wrapper 65798; lock wrapper 68803. NONE update K.ord/rot/cl/su. Without autoRoster injured players stay on 1軍 and rejoin K.ord when inj reaches 0.
- SP: mgrRot wrapped 63514 (K.rot order, others idx 99). mgrPickSP fallback = most rested of all SP → designated rotation often not followed. kmNextSP 64063 / kmNextSPof 64598 display only K.rot → can differ from actual. kmApply never changes r.sp.
- Screens: kmOrderMenu 63911, kmSlotSheet 64516, kmOrderPage 65171 (+undo 72814), kmPitchMenu 63942, kmPitSheet 64525, kmPitchPage 65341, kmPitchSum 72793, kmBenchSheet 64535, kmFarmMenu 63979, kmFarmPage 65388, kmManage2 64546, kmManage3 72846. kmOrder(N,dh) 63582 raw K.ord. S.mgrNote readers: mgrLines 37916, critGame 39079, crGameCands 39498/40037, k12Four 66850, 72373, k68Lineup 84907, k69 89685/89782.
- kmAdvice 65679 (≤4 items; wrappers 65814, 65875) shown kmHome2 64634; no fatigue advice. Staff kmStaffOn/Lines 70213/70246 (row km_staff 70266). No staff meeting.

## PROGRESS (as of ~11:25)
- Builds: out/dot-npb.{BASE,P0,P1,P2,P3}.html via build/build.py. Modules build/tm_P0_*.js (00 core,10 game,20 load,30 lineup,40 injury,50 trade,60 market,70 streak,80 season,90 audit,95 misc,99 testhook), tm_P1_10_pages, tm_P1_20_meeting, tm_P1_30_flow, tm_P1_40_misc, tm_P2_10_center, tm_P3_10_philo. Patches: patches_P0.py (14), patches_P1.py (FR_MAX let).
- Harness: season_run.js (full season, independent instrumentation; args html out team year mode rest seed), scen_p0.js (P0 scenarios, PASS all), scen_extra.js (G06,B06,B07,S08,Y10,S03,Y07,B02,A05,S07,S04,D17,B08,REG-TV,G01), season2_run.js (2 seasons: A14,G02,G10,G11,S07), ui_test.js (hub walk + adoption + screenshots), p1smoke.js.
- Results so far: out/p0/season_{base,p0}_s1.json (BASE: tri 82, dh2 68, maxApp 106, over70 22; P0: tri 0, dh2 0, maxApp 73, over70 2, RG 4.77→4.83, audit ok 840 games, gEq 13/13, spEq 140/140, noReason 0), out/p0/scen_p0.json all PASS, out/p3/ui_test.json OK.
- TODO: wait P1/P2/P3 season runs + season2; run scen_p0 + scen_extra on P3; multi-seed BASE vs P3 (s2,s3); write report builder → 84 tests status; change report; deliver files (zip of final HTML + reports) via SendUserFile.

## FINAL (11:55)
- Final build out/dot-npb.P3.html sha c28a1666c28d588893b20dcede8baddaa685ad1e374a1a458669c6080d61b053 (P1_50_extra + pregame 7-day dedupe + alerts cap 2500 included).
- Final suite running: p3/season_p3_s1.json, p3/scen_p0.json, p3/scen_extra.json, multi/final_s2.json; chain: ui_test, ui_test2, s06_test, trade_test (p3/chain.done). Still to run: multi/final_s3.json, p3/season2_G.json on final; then cp p3/season_p3_s1.json multi/final_s1.json; then bash harness/package.sh; SendUserFile zips + md.
- Deliver dir out/deliver: 変更報告書 (updated), 検証結果 (report.py), spec restored, screenshots.

## OFFSEASON base map (agent report, 2026-11-29) — key facts
- MD: camp10 opening28 start30 allstar64 end89 cs1 91 csf92 senryoku93 js95 draft97 tryout102 awards104 fa106 keiyaku110; md0 = Jan (yearRollover+newSeason).
- yearRollover 3946 (base) wrapped by finalClearMentors 90306 → trYearly 49337 → km 37810 (kmEval→base→kmAfterRoll 37817). Ages/yrs++ only T.bat/T.pit; retire via retireDecide; replace with draftTake/rookie; draftRest fills to 15. kmAfterRoll: farm fb/fp age+retire (deleted, no career save); mgr money = 0.3*money + KM_BUDGET*(0.8+trust/250).
- One-shot S.ev at() tables: core 3761-3773, evoDaily 8129, moreDaily 8445, pnDaily 17191, p2Daily 17611, p3Daily 18230, p5Daily 20412, p6Daily 22150, awDaily 22785. Off events: p2_ret86, pennant90, draft97, p2_tryout103, awards104, pn_fa107(pnFA 17340 CPU), p5_arb108, p2_mlb109, keiyaku110(user only ctRenew 16120), p2_gdraft112(2022+ p2GenDraft 17884), pn_trade3 114 (pnTrades 'オフ'), pn_frn116 (pnHelpers foreigners), pn_cap117 (pnRosterCap/frTrim), md2 pn_clean (delete released relY<y).
- CPU players have NO stored salary: crSal(13496) estimates from ovr/yrs/fr. Only N.me has contracts (me.cts, ctFor/ctPush 15824).
- Draft: draftDay 12092 → draftDay0 4292 + draftMeeting 12014; draftClass 11991 (64 cands); S.draft; picks join at rollover draftTake/draftRest.
- FA pnFA: eligible max(yrs,age-22)>=8, age<=34, ovr>=60; A-rank ovr>=68 → 人的補償; foFAPick 18132. Manager team NOT skipped by pnFA/p2MLB/p2GenDraft/p2Tryout/retire/draft.
- TR_ROSTER=70 (trCount 82216); FR_MAX bat+pit; assignNumber 302 checks bat+pit only.
- Fragile: yearRollover non-atomic (advance swallows errors → re-run ages twice); at() flags set before handler; arrays reassigned (T[k]=T[k].filter); S.pn.mv & S.draft per season (lost at Jan 1).
- 2020 override at 44266: unified mode 120 games I=0.
