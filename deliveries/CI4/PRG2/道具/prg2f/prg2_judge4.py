#!/usr/bin/env python3
# CI4 PRG2 PRG-2.5 の判定の台本 prg2_judge4.py（計画 §10 D46・D46 の追記 1・追記 2）。prg2_judge3.py の写し（prg2_judge3.py は O57zh4g の判定のため変えない）。書いた時刻は commit を見ること。
# 変えたのは（厳しくする向きだけ。ただし (h) の lfNew は下の注のとおり、D46 の追記 1 の設計の変更に合わせた）：
#  ・新しい文面の dir に 新6（代わりの文面・上書き）を足した（NEWDIRS・NEW2S）。門に落ちた文面の表は 結果/prg2f_build（環境の PRG2_BUILD_DIR で変えられる。
#    季節の道具の --build〔dictChk.build〕と同じ名前でなければ P5 が FAIL）。
#  ・P5：季節の道具の版 D46 を求める。(p6)〜(p12)（季節の道具の D46_SRC。SPEED-04「遅い球を意識させた後」は D46 の追記 2 で (p7) の語に入った）・p5d（上書きで drop した文面が表示された数）・
#    i12s（SPEED-04 の語の照らし。(p7) の内訳だが、判定の側でも線に入れる）・pExc（例外の行の記録の文）が、どれも食いちがい 0。数が無ければ FAIL。
#    lfNew2p（1035 が前の球を読む 52 条件のどれかを要件に持つ規則で、表示の前の球が指定の球の行に、前の球を言う新しい文面が出た数）＝0。
#    辞書の照らしに engExtraV・engExtraM（エンジンにあって TSV〔門と drop のあと〕に無い文面・意味）＝0、前の球を読む条件の表の数 > 0、門に落ちた文面の表の dir が判定と同じ、を足した。
#    gz の列が 24（D46 の列 mask・outs・inn・diff・reject・前の 2 行の実投球・relFirst・priorSame・first）であることを見る。
#    報告の文は「道具が照らした主張の範囲で 0」と出す（P15 中 3：道具が語と表を持たない主張は、この 0 に入らない。その主張は P5C の主張の表で見る）。
#  ・(h) lfNew の注（D46 の追記 1）：D43 の線「表示の前の球が指定の球の行で、要件 last の規則の新しい文面 lfNew＝0」は、追記 1 の lastDep（前の球を言う新しい文面だけを外す）と両立しない
#    （前の球を言わない新しい文面は、前の球が指定の球の行でも候補に残る設計になった）。そのため lfNew・lfNew2 は参考に移し、線は lfNew2p＝0 にした（規則の範囲は last だけから 52 条件に広げた）。
#    前の球を言わない新しい文面が前の球を言っていないことは (p12)・P15・G3 で見る（追記 1）。これは D43 の線の中身を変えるので、計画の追記に書くこと（追記 1 は「線は変えない」と書いている）。
#  ・D46 の追記 6（試験の前・厳しくする向き）：P5 に recShown（候補が全部外れた行で記録の文が出た数）＝0 の線と hide（断りの文）の数、U に H1_hide_text_d46・H2_cond_guard_d46、P5C の語に 続き・続いた・続かな
#  ・D46 の追記 5（試験の前・厳しくする向き）：U に F46D_last_depth_d46・G1_claim_guard・G2_safe_variant_coverage を入れた（どれも単体試験にあったが、名前の形のため U・P4 のどちらにも数えていなかった）。
#  ・D46 の追記 3（試験の前）：表示の層で、条件 last の規則は D45 の形（前の球が指定の球の行で新しい文面を全部外す）にもどしたので、lfNew＝0 を線にもどした（D43 の線のまま。lfNew2p＝0 の線も残す）。
#    前の球を読む条件の数は 54（cycle・repeated を足した）。
#  ・P5C（新）主張の表の線：結果/prg2_O57zh4h/主張の表.tsv（環境の PRG2_CLAIMS で変えられる）を読む。無ければ UNVERIFIED。
#    表示しうる文面（既存の文面のうち PRG2_SKIP_TPL でない物＋登録された新しい文面）が全部表にあり、表の文が辞書の文と同じで、
#    主張の種類が前の球・前の前の球・続いている・前の打席・投手交代・代打・観測のどれか（表の「線のある種類」か「主張の種類」の欄、または判定の側の語の表〔prg2_claims.py の下書きの語＋PRG2_PREV_WORDS の語〕が辞書の文に当たる物）で、
#    支える物が無い（空・なし・未確認・照らせない・- などで始まる）文面＝0。ほかの種類で支える物が無い文面は「未確認」として数と 8 シーズンの表示の数を出す（線なし。隠さない）。
#  ・U：単体の F46A（行の事実）・F46B（前の球を読む条件の表）・F46C（条件つきの除外）を U に入れて必須にする。門 版9 の自己試験（GATE5_SELFTEST）と BUILD5_SELFTEST（上書きの requires）の PASS を求める。
#    U の読み方の直し（prg2_judge3.py：名前が U\d+_・F\d+_ に合わない D45 の単体を U に入れる）は引きつぐ。
#  ・--sample：gz の D46 の列を見本に付け、(B) で条件つきにした既存の文面（27 文面）を文面ごとに 2 文まで、代わりの文面（新6）を文面ごとに 1 文、
#    (g5) の例外の表（辞書/新*/例外*.tsv か <組み立ての出力>/*例外*.tsv があれば）の文面を全部、層の見本に足した。
#  ・P7 の参考に、代わりの文面（新6）の登録数を足した（合否に使わない）。出力は <H>/prg2_judge4.json。
# --- 以下は prg2_judge3.py の説明 ---
# CI4 PRG2 PRG-2.4 の判定の台本 prg2_judge3.py（計画 §10 D45）。prg2_judge2.py の写し（prg2_judge2.py は O57zh4e の判定のため変えない）。変えたのは：
#  ・P5 に (p1)〜(p5)（季節の道具 版 D45 の p5.p1〜p5。どれか 1 つでも食いちがいが 0 でなければ FAIL。数が無ければ FAIL）を足した（厳しくする向き）。道具の版は D45 を求める。
#  ・表示の名「新2・新3・新4・新5」を「新2・新3・新4・新5」に直した（数え方は同じ：NEW2S が PRG-2 の新しい文面の dir の並び）。新しい文面の dir に 新5、組み立ての出力を 結果/prg2e_build にした。
#  ・出力は <H>/prg2_judge3.json。P14 の p14_regcmp.json の読み方は同じ。線は §6 と D40〜D44 のまま。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
# --- 以下は prg2_judge2.py の説明 ---
# CI4 PRG2 PRG-2 の判定の台本（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §4・§6 P1〜P16・U、§10 D22・D23・D24）。PRG-1 の 道具/prg1/prg1_judge.py を写し、PRG-2 の基準を足した。
# 基準は計画 §6 をそのまま写す。基準を試験のあとで変えない。PRG-2 の正式の試験の前に commit する。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
#  python3 -I prg2_judge2.py <出力のフォルダ $H>            → 各試験の PASS／FAIL／UNVERIFIED／PARTIAL と理由。<H>/prg2_judge2.json に書く。
#  python3 -I prg2_judge2.py --sample <出力のフォルダ $H>   → P8 の審査に渡す見本（新しい文面のある意味ごとに1文以上＋層に分けて計 200 文以上＋無作為の 100 文、記録の写しつき）と、
#                                                          試合で発火しなかった新しい文面の一覧（辞書の文）を <H>/p8_sample.json・p8_sample.md に書く。
# 入力（<H> の中。列の台本 道具/prg2c/prg2_lane_*.sh が書く）：PRG-0 と同じ名前（p1_build.json・build.json・p3_selftest.log・unit.json・h0_ai1.json・h1〜h8.json＋.games.jsonl.gz・
#  p2_nocall_new.json・p2_nocall_base.json・p2_same_hl.log・t2_state.json・qa_diff.txt・qa_pair.json・ui.json・save.json・save_ui.json・sizes.json・p12_perf.json・p8_review.json・p15_review.txt・
#  p16_ledger.tsv・p14_regcmp.json）。シーズンの物は prg2_season.js の出力（PRG-1 の数＋nw.nS・nO・sRuleBad・sMainBad、E1 の style0、gz の行の末尾の style[0]）。
# PRG-2 の変え（計画 §10 D24 に書いた。どれも PRG-2 の正式の試験の前。PRG-1 の基準からは厳しくする向きと、版の名前だけ）：
#  ・版は O57zh4・headless172、土台は PRG-1 の O57zh3b（P1・P2・P12 の比べる相手）。モジュールの差は zzci4a（CI4_PRE の写しに style）・zzci4r だけ。モジュールは 道具/prg2c/tm_O53_99_zzci4r.js。
#  ・新しい文面＝PRG-1 の 辞書/新 と PRG-2 の 辞書/新2 の門を通った物。PRG-2 の新しい文面＝辞書/新2 だけ。門に落ちた物は 結果/prg2_build/門に落ちた文面.tsv。
#  ・P3：新しい文面の禁止の語などを 新・新2 の両方で数える。S. の意味（新2）は requires に cStyle=k がちょうど1つ、anchor がすべて型 k の規則（HTML の FINAL_RULES の3つ目）、
#        cStyle= は S. の意味の requires のほかで使わない（文面の requires・ほかの家族）、を門と別にこの台本で数える（ちがい 0）。
#  ・P4：単体に S1（原子 cStyle）・S2（型の家族は主の型だけ）を足して必須にする。残りの CI（258 熟練度・262・263 は無効・264〜271 の一部）は PARTIAL の一覧に書く。
#  ・P5：新しい文面の確かめに sRuleBad（記録の規則の型が cStyle とちがう）・sMainBad（記録の行の主の型がちがう）を足し、0 が決まり。8 シーズンで S. の文を選んだ理由 > 0、
#        新2 に O. の意味があれば O. の文を選んだ理由 > 0。
#  ・P7：登録数 2,000 以上。発火確認済み（試合＋場面 95%・試合だけ 90%）を、新しい文面の全部（新＋新2）と PRG-2 の新しい文面（新2）の両方に当てる（両方で満たして PASS）。
#  ・P8：見本は PRG-2 の新しい文面（新2）を選んだ文から取る。見本に記録の行の主の型（style0）を付け、意味の表に anchor の規則の既存の文面を並べる。基準は同じ。
#  ・P4（計画 §10 D26。PRG-1 の正式の回の P5 で legacy の新しい文面に「ど真ん中へ」が出たため、厳しくする向き）：単体に C1（新しい文面は差し込んだ文が中央の名前をふくむ時は選ばれない）を足して必須にする。
#  ・P9：ブラウザの P9-live-style（生中継の S. の文の行が主の型と合う）を必須にする。
# PRG-0 からの変え（計画 §10 D16 に書いた。どれも PRG-1 の正式の試験の前）：
#  ・P1：土台は O57zh2a。モジュールの差は zzci4a（投げる前の写し CI4_PRE）・zzci4r だけ（PRG-0 の alog の差しかえは土台に入っている）。ヘッドレスの差は README.md・engine.js（headless-api.js は
#        変えてよいが変えなくてよい＝差に入るのは README.md・engine.js・headless-api.js のうちだけ）。HTML は O57zh3a、モジュールは 道具/prg1/tm_O53_99_zzci4r.js。
#  ・P3：新しい文面（辞書/新 の文面_*.tsv）の禁止の語・助詞の重ね 0 をこの台本で数える（PRG-0 は新しい文面 0 で数えていなかった）。門に落ちた数を種類ごとに出す。
#        辞書の TSV とエンジンに入った辞書が同じ（シーズンの dictChk の variantBad・meaningBad 0）。
#  ・P4：PRG-1 の場面は単体の F1〜F12・F8b・A1・A2・N0・N1・N2・E1。全部 PASS なら PARTIAL（S.・O. の家族の場面は PRG-2 から）。1つでも落ちたら FAIL。
#  ・P5：PRG-0 の数に加えて、各シーズンで新しい文面の確かめ（nw の reqBad・ruleBad・anchorBad・phaseBad・mReqBad・fbBad・onceBad・mutexBad・unknown・center・差し込みの不一致 slotT・slotRow）0、
#        原子の照らし（エンジンだけにある原子の行 ia.engOnlyRows）0・照らしの誤り 0、E1（判断のときの写し＝記録の行の欄）の不一致・写しなし・誤り 0、新しい文面を選んだ理由 > 0（8 シーズンの合計）。
#  ・P7：§4 の数を分けて出し、段の目標（登録数 1,500 以上、かつ新しい文面の 95% 以上が発火確認済み〔試合か場面〕）で合否。発火確認済み（試合）＝試合で1回以上選ばれ（ok）、
#        深い監査の写しが通り（記録の行の audit.fail 0）、その文面の新しい確かめの不成立（nw.badV）が 8 シーズンで 0。場面だけ＝単体の N1・N2 の posIds にあり、試合で発火確認済みでない物。
#        どちらでもない物は一覧に書く。
#  ・P8：見本は新しい文面を選んだ文から取る（--sample）。基準は同じ（n ≧ 300・ship・事実の誤り 0・不自然 ≦ 3%・水増し 0）。加えて、新しい文面のある意味の全部から見本を取ったこと（p8_sample.json の coverage）。
#  ・P12：PRG-0 と同じ基準（比べる土台は O57zh2a・headless170a）。
# PRG-0 の P15（独立した審査。判定 fix・中 5・軽 4）と組み立ての試しでの直し（計画 §10 D18。どれも PRG-1 の正式の試験の前。厳しくする向きだけ）：
#  ・版は O57zh3b・headless171b（O57zh3a はコースの区分で 1035 の区間の関数を呼んでいた＝P1 の FAIL。O57zh3a は残す）。P1 の区間の関数の名前は「const a=…,b=z=>…」の2つめ以降も数える。
#  ・P4：単体に F7（主体は段で決まる・forced は tactic）・F14（近い文の組を避ける）・U6（コースの区分の写しが 1035 と同じ）・U7（近い文の組の形）を足して必須にする。
#  ・P5：主体は段で決める（要求 C・合意 P）。tactic と forced のくいちがい 0（tacticBad）。forced の行の理由の数を出す。
#  ・P6：シーズンごとに判定（8 シーズンの合算で隠さない）。各シーズンで Repeat-8（文字の完全一致）≦ 2% かつ 1035 より小さい、
#        かつ近い文の反復（prg2_near.py：重複の門と同じ定義を画面の文どうしに当てる。窓は gz の seq で作る）が 1035 の記録の文より小さい。
#        gz で数えた完全一致の数が、シーズンの道具の数（rep.prg2）と同じでなければ FAIL（窓の作りのくいちがい）。近い文の組の鍵で数えた数（道具）も出す。
#  ・P7：発火確認済み（試合）＝試合で選ばれ（ok）、深い監査の不成立の欄が「空の並び」（無い＝None は確かめていないので数えない）、nw.badV 0。
#        確かめられなかった条件（audit.skip）が空の発火が1回でもある物（全部の条件を確かめた）を別に数える。
#        合格：登録 ≧ 1,500、新しい文面の 90% 以上が試合で発火確認済み、試合＋場面で 95% 以上、確かめの不成立のある発火 0。
#  ・D30（2026-12-09。正式の試験の前に直した。厳しくする向きだけ。合格の線は §6 のまま）：P5 に、各シーズンの道具が D30 版で、CI4 のモードが列の名前（h1・h3・h5・h7 strict、h2・h4・h6・h8 legacy）と
#        はじめも終わりも同じことを足した。P7 の「場面だけ」から、試合で確かめの不成立がある文面（nw.badV）と、場面で出た文が中央の語・差し込みの残りをふくむか最初の文が門の (13) を満たさない文面を除いた。
#        P7 の参考に、規則ごとの意味 ID・文面の印（門の (9)(11) の印）の種類の数を足した（合否に使わない）。
# PRG-2.2（計画 §10 D40・D42。O57zh4c の正式の試験の前。基準は厳しくする向きだけ。§6 の線は変えない）：
#  ・版は O57zh4d・headless172d（prg2_env.sh。計画 §10 D43 で O57zh4c から作りなおした。判定の線は変えていない）。新しい文面＝辞書/新・新2・新3・新4・新5 の門を通った物（上書きの表で外した物は門に落ちた文面の表に入る）。PRG-2 の新しい文面＝新2・新3・新4・新5。
#    門に落ちた物の表は 結果/prg2c_build。P1 の土台は O57zh3f のまま（組み立ての台本 build_prg2c.sh の 5・6 番目の引数）。
#  ・U：単体に U8（要求のコースの区分の原子が 1035 の区間と同じ）・V1（文面の forbids）・T1（既存の文面の条件つきの除外）を足して必須にする。
#  ・P5：道具の版 D42。新しい文面の確かめに vfbBad（選ばれた文面の forbids の原子が別の実装の原子にある）を足して 0 が決まり。辞書の照らしは文面の forbids もふくむ。
#    P5(e) 高さを変える語の文で、前の球と的のコースの高さの帯が同じ＝0・反対側の語で横の帯が同じ＝0。P5(f) 合意の段の語と要求・合意の食いちがい＝0（D40 の原子の定義に、
#    要求と合意を直に比べる定義と「だけ」の定義を足した）。P5(g) 2 ストライクの行の「早めに追い込む」「追い込みにいく」＝0・「代わりにフォーク」＝0。どれもシーズンごと。分母・記録の文にもどった数（skip）を出す。
#  ・D43 の追記 2（2026-12-09。O57zh4d の組み立ての前。厳しくする向きだけ）：P5 の道具の版を D43 にした。P5(h) 前の球と比べる主張（コースを変えた hZ・同じ球種 hT・速度帯が近い hS・速度帯が異なる hD）を
#    表示の前の球（同じ打席の 1 球前の行。指定の球もふくむ）と照らした食いちがい＝0。表示の前の球が指定の球の行で、前の球を材料にする規則（要件 last）の新しい文面が出た数 lfNew＝0。
#    記録の文にもどった数 lfRec・1035 の文面の数 lfOld・XSEQ の記録の文面の数 lfXseq は合否にせず報告に出す（記録の文と 1035 の文面は 1035 の判断の文のまま）。どれもシーズンごと
#  ・P7：場面だけの文面は、別の実装の原子でその文面の条件が試合の行で 1 回以上成り立った物だけ数える（fired.cond。成り立たなかった物は一覧に書く）。
#  ・P8：見本は PRG-2 の新しい文面（新2・新3・新4・新5）を選んだ文から取る。層の見本に、O57zh4b の誤り・不自然の形の行（高さ・横の 7 文面、合意の段の語の文、2 ストライクの R.ahead_attack、
#    R.pitch_fork_high_avoid）を形ごとに 5 文まで足す。
import json, os, sys, re, gzip, glob, random, collections
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))   # 道具/（prg2_lib）
sys.path.insert(0, HERE)   # 道具/prg2c/（prg2_gate2。D35：-I で回すと同じフォルダが探されず止まっていた）
SCR = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
NAME = os.environ.get('PRG2_NAME', 'O57zh4')   # 計画 §10 D36 の追記：版の名前と版のヘッドレスを prg2_env.sh の値から読む（O57zh4b・headless172b。無ければ O57zh4・headless172）
HD_NEW = os.environ.get('PRG2_HD', 'headless172')
HTML_NEW = os.path.join(SCR, 'out', 'dot-npb.' + NAME + '.html')
MOD = os.path.join(HERE, 'tm_O53_99_zzci4r.js')
P2DIR = os.path.dirname(os.path.dirname(HERE))
DIC = os.path.join(P2DIR, '辞書')
BASE = 'O57zh3f'   # 計画 §10 D31（組み立ての前に直した。基準は同じ）。前は O57zh3e（D29）、O57zh3c（D28）、その前は O57zh3b
NEWDIRS = ('新', '新2', '新3', '新4', '新5', '新6')   # 新しい文面（PRG-1・PRG-2・PRG-2.2・PRG-2.3〔D44〕・PRG-2.5〔D46：代わりの文面と上書き〕）
NEW2S = ('新2', '新3', '新4', '新5', '新6')     # PRG-2 の新しい文面（D42：PRG-2.2 の 新3、D44：PRG-2.3 の 新4、D46：PRG-2.5 の 新6 をふくむ）
TARGET = 2000
_bd = os.environ.get('PRG2_BUILD_DIR') or 'prg2f_build'
BUILD_DIR = _bd if os.path.isabs(_bd) else os.path.join(P2DIR, '結果', _bd)   # D46（道具/prg2f。季節の道具の --build の既定と同じ名前）。D45 は prg2e_build
CLAIMS = os.environ.get('PRG2_CLAIMS') or os.path.join(P2DIR, '結果', 'prg2_O57zh4h', '主張の表.tsv')   # D46：主張の表（P5C）
TPL_B = ['XPITCH-10-1', 'XPITCH-10-2', 'XPITCH-10-3', 'XBAT-09-1', 'XBAT-09-2'] + [f'{p}-{i}' for p in ('SIDE-02', 'REACT-02', 'SPEED-02', 'SPEED-04') for i in range(1, 6)] + ['TAN-14', 'ABE-08']   # D46 の (B)・追記 2 の SPEED-04（27 文面）
D46COLS = ('mask', 'outs', 'inn', 'diff', 'reject', 'prev1', 'prev2', 'relFirst', 'priorSame', 'first')   # D46：gz の行の 14〜23 番目（季節の道具の GZ_COLS）
SUB6 = set()   # D46：代わりの文面（新6 の文面。reg_sets が埋める）
SEASONS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8']
MODE_OF = {'h1': 'strict', 'h2': 'legacy', 'h3': 'strict', 'h4': 'legacy', 'h5': 'strict', 'h6': 'legacy', 'h7': 'strict', 'h8': 'legacy'}   # D30：列の台本と同じ

args = [a for a in sys.argv[1:] if not a.startswith('--')]
D = args[0]
R = []
def put(tid, st, why, info=None): R.append({'id': tid, 'st': st, 'why': why, 'info': info})
def J(n):
    p = os.path.join(D, n)
    if not os.path.exists(p): return None
    try:
        with open(p, encoding='utf-8') as f: return json.load(f)
    except Exception: return None
def T(n):
    p = os.path.join(D, n)
    if not os.path.exists(p): return None
    with open(p, encoding='utf-8', errors='replace') as f: return f.read()
def miss(tid, names): put(tid, 'UNVERIFIED', '入力が無い：' + '・'.join(names))
def chk(o, cid):
    for c in (o or {}).get('checks', []):
        if c.get('id') == cid: return c
    return None
# 深い監査の不成立の欄（記録の行の audit.fail）は並び。空の並び・なし・0 を「通った」とする（計画 §10 D17。版1は空の並びを通らないと数えていた）
AOK = lambda f: isinstance(f, list) and not f   # D18：空の並びだけ（None＝確かめていない物は通さない）
SKIP0 = lambda f: isinstance(f, list) and not f
def gz_rows(n):
    p = os.path.join(D, n + '.games.jsonl.gz')
    if not os.path.exists(p): return None
    out = []
    with gzip.open(p, 'rt', encoding='utf-8') as f:
        for ln in f:
            if ln.strip(): out.append(json.loads(ln))
    return out

def tsv(p):
    with open(p, encoding='utf-8') as f:
        L0 = [ln.rstrip('\n') for ln in f if ln.strip()]
    h = L0[0].split('\t'); return [dict(zip(h, ln.split('\t'))) for ln in L0[1:]]

def sample_mode():
    # PRG-1 の P8 の見本（計画 §10 D11「新しい文面の全部の意味から見本をとる」・D16）：
    #  (1) 新しい文面のある意味ごとに、試合でその意味の新しい文面を選んだ文を1つ（試合で選ばれていない意味は (4) の一覧に入る）
    #  (2) 新しい文面を選んだ文から、家族×段×表示の長さの層を順にまわして、(1) と合わせて 200 文以上
    #  (3) 試合の全部の文（既存の文面をふくむ）から無作為に 100 文
    #  (4) 試合で選ばれなかった新しい文面の一覧（辞書の文。審査役が辞書の文として読む）
    #  あわせて p8_dict_new.md（新しい文面を意味ごとに、同じ規則の既存の文面と並べた表。水増し〔言いかえだけ〕を見るため）
    rng = random.Random(20261209)
    newV = {}
    # D35（P8 の審査の前）：門に落ちた文面（組み立てに入っていない）は見本・選ばれなかった一覧に入れない（reg_sets と同じ。前は落ちた文面も一覧に入っていた）
    rp = os.path.join(BUILD_DIR, '門に落ちた文面.tsv'); rj = set()
    if os.path.exists(rp):
        with open(rp, encoding='utf-8') as f: rj = {ln.split('\t')[0] for i, ln in enumerate(f) if i > 0 and ln.strip()}
    for p in sorted(q for dn in NEW2S for q in glob.glob(os.path.join(DIC, dn, '文面_*.tsv'))):
        for r in tsv(p):
            if r['variantId'] not in rj: newV[r['variantId']] = r
    # D45（P8 の見本の requires の欠けの直し）：requires は組み立てたモジュールのコード（PRG2_NEW_VARIANTS・PRG2_NEW_MEANINGS）から読む（TSV は PRG-2 の dir だけで、新〔PRG-1〕の文面と意味の requires が欠けていた）。
    #   新しい意味の文は、意味の requires も meaningRequires に書く。isNew（PRG-2 の新しい文面か）の数え方は変えない
    src = open(MOD, encoding='utf-8').read().split('\n')
    cj = lambda k: json.loads((lambda l: l[l.index('(') + 1: l.rindex(')')])(next(x for x in src if x.startswith(k))))
    codeV = {v['variantId']: v for v in cj('const PRG2_NEW_VARIANTS')}; codeM = {m['meaningId']: m for m in cj('const PRG2_NEW_MEANINGS')}
    items = []
    for s in SEASONS:
        G = gz_rows(s); H = J(s + '.json')
        if G is None or H is None: continue
        for g in G:
            for x in g['rows']:
                for j, y in enumerate(x[10]):
                    if y[6] != 1: continue
                    items.append({'season': s, 'mode': H.get('mode'), 'year': H.get('year'), 'game': g['key'], 'id': x[0], 'team': x[1], 'pa': x[2], 'n': x[3], 'side': x[4], 'forced': x[5], 'exception': x[6],
                                  'req': x[7], 'ag': x[8], 'pitcher': x[9], 'before': x[11] if len(x) > 11 else None, 'j': j, 'meaningId': y[0], 'variantId': y[1], 'phase': y[2], 'actor': y[3], 'text': y[4], 'record': y[5],
                                  'cand': y[8], 'isNew': y[1] in newV, 'requires': (codeV.get(y[1]) or newV.get(y[1]) or {}).get('requires', ''), 'forbids': (codeV.get(y[1]) or {}).get('forbids', ''),
                                  'meaningRequires': (codeM.get(y[0]) or {}).get('requires', '') if y[0] in codeM else None, 'style0': x[12] if len(x) > 12 else None, 'actual': x[13] if len(x) > 13 else None,
                                  'd46': dict(zip(D46COLS, x[14:24])) if len(x) >= 24 else None})   # D46：gz の D46 の列
    if not items: print('PRG2_SAMPLE 入力が無い'); sys.exit(2)
    nitems = [it for it in items if it['isNew']]
    newMeans = sorted({v['meaningId'] for v in newV.values()})
    byM = collections.defaultdict(list)
    for it in nitems: byM[it['meaningId']].append(it)
    picked, seen = [], set()
    for m in newMeans:
        if byM[m]:
            it = byM[m][rng.randrange(len(byM[m]))]; picked.append(it); seen.add(id(it))
    by = collections.defaultdict(list)
    for it in nitems:
        if id(it) in seen: continue
        fam = it['meaningId'].split('.')[0]; ln = len(it['text']); lb = 'S' if ln <= 30 else 'M' if ln <= 60 else 'L'
        by[(fam, it['phase'], lb)].append(it)
    keys = sorted(by); i = 0
    while len(picked) < 200 and any(by[k] for k in keys):
        k = keys[i % len(keys)]; i += 1
        if by[k]: picked.append(by[k].pop(rng.randrange(len(by[k]))))
    # D42：O57zh4b の誤り・不自然の形の行（形ごとに 5 文まで。層の見本に足す。新しい文面でなくても入れる）
    SHAPES = (('高さ・横の 7 文面', lambda it: it['variantId'] in ('R.seq_vertical_same_speed/23', 'R.seq_vertical_same_speed/24', 'R.seq_same_pitch_new_height/23', 'R.seq_same_pitch_new_height/24', 'S.tan_height/1', 'S.tan_height/2', 'R.seq_horizontal_same_height/23')),
              ('合意の段の語', lambda it: it['phase'] == 'agreement' and re.search(r'別の候補|別候補|選び直|見直した|球種を変え(?!ず)|球種だけ|コースを変え(?!ず)|コースだけ', it['text'])),
              ('2 ストライクの R.ahead_attack', lambda it: it['meaningId'] == 'R.ahead_attack' and (it['before'] or [0, 0])[1] == 2),
              ('R.pitch_fork_high_avoid', lambda it: it['meaningId'] == 'R.pitch_fork_high_avoid'))
    shape = {}
    for nmS, fn in SHAPES:
        cand = [it for it in items if id(it) not in seen and fn(it)]; take = rng.sample(cand, min(5, len(cand))); shape[nmS] = len(take)
        for it in take: it['shape'] = nmS; picked.append(it); seen.add(id(it))
    # D46：(B) で条件つきにした既存の文面（文面ごとに 2 文まで）・代わりの文面（新6。文面ごとに 1 文）・(g5) の例外の表の文面（全部）を必ず入れる（計画 D46 の P8 の見本）
    def ids_of(paths):
        out_ = []
        for p in paths:
            try: out_ += [r.get('variantId') or r.get('文面') or next(iter(r.values()), '') for r in tsv(p)]
            except Exception: pass
        return sorted({v for v in out_ if v and v not in rj})
    sub6 = ids_of(glob.glob(os.path.join(DIC, '新6', '文面_*.tsv')))
    g5f = sorted(glob.glob(os.path.join(DIC, '新*', '例外*.tsv')) + glob.glob(os.path.join(BUILD_DIR, '*例外*.tsv'))); g5x = ids_of(g5f)
    shape46 = {}
    for nmS, ids, k in (('(B) 条件つきの既存の文面', TPL_B, 2), ('代わりの文面（新6）', sub6, 1), ('(g5) の例外の表', g5x, 10 ** 6)):
        idS = set(ids); byId = collections.defaultdict(list); shownV = collections.Counter(it['variantId'] for it in items if it['variantId'] in idS)
        for it in items:
            if id(it) not in seen and it['variantId'] in idS: byId[it['variantId']].append(it)
        got = 0
        for v in ids:
            for it in rng.sample(byId[v], min(k, len(byId[v]))): it['shape'] = nmS + ' ' + v; picked.append(it); seen.add(id(it)); got += 1
        shape46[nmS] = {'rows': got, 'ids': len(ids), 'notShown（試合で選ばれなかった）': [v for v in ids if not shownV[v]], 'shownTimes': dict(shownV)}
    shape46['(g5) の例外の表'].update({'files': [os.path.relpath(p, P2DIR) for p in g5f]})
    rnd = rng.sample(items, min(100, len(items)))
    firedNew = {it['variantId'] for it in nitems}
    notFired = [newV[v] for v in sorted(newV) if v not in firedNew]
    cover = {'meaningsWithNew': len(newMeans), 'meaningsInSample': len({it['meaningId'] for it in picked}), 'meaningsOnlyInNotFired': sorted(m for m in newMeans if not byM[m]),
             'meaningsMissing': sorted(m for m in newMeans if not byM[m] and not any(v['meaningId'] == m for v in notFired))}
    o = {'seed': 20261209, 'total': len(items), 'totalNew': len(nitems), 'coverage': cover, 'shapes（D42）': shape, 'shapes（D46）': shape46, 'stratified': picked, 'random': rnd, 'notFired': notFired,
         'note': '層＝新しい文面のある意味ごとに1文＋家族×段×表示の長さ（〜30・〜60・61〜字）。無作為＝試合の全部の文から。notFired＝試合で選ばれなかった新しい文面（辞書の文）。record は 1035 の記録の文'}
    json.dump(o, open(os.path.join(D, 'p8_sample.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    with open(os.path.join(D, 'p8_sample.md'), 'w', encoding='utf-8') as f:
        f.write(f'# P8 の審査の見本（PRG-2.5。新しい文面の文と前の誤りの形の文 {len(picked)}〔形：{json.dumps(shape, ensure_ascii=False)}・D46：{json.dumps({k: v["rows"] for k, v in shape46.items()}, ensure_ascii=False)}〕・無作為 {len(rnd)}・試合で選ばれなかった新しい文面 {len(notFired)}）\n\n')
        for name, arr in (('層', picked), ('無作為', rnd)):
            for k, it in enumerate(arr, 1):
                f.write(f"## {name}-{k}　{it['meaningId']}／{it['variantId']}（{it['phase']}・主体 {it['actor']}・候補の文面 {it['cand']}・新しい文面 {'はい' if it['isNew'] else 'いいえ'}{'・形 ' + it['shape'] if it.get('shape') else ''}）\n"
                        f"- 場面：{it['year']} {it['mode']} {it['game']} 行 {it['id']}・打席 {it['pa']}・{it['n']}球目・カウント（投げる前）{it['before']}・打者 {it['side']}・要求 {it['req']}・合意 {it['ag']}・投手 {it['pitcher']}・forced {it['forced']}・exception {it['exception']}・捕手の主の型 {it['style0']}\n"
                        f"- 文面の requires（事実の原子）：{it['requires'] or '（なし）'}" + (f"・forbids：{it['forbids']}" if it.get('forbids') else '') + (f"・意味の requires：{it['meaningRequires'] or '（なし）'}" if it.get('meaningRequires') is not None else '') + (f"・実投球：{it['actual']}" if it.get('actual') else '') + (f"\n- D46 の行の事実（gz）：{json.dumps(it['d46'], ensure_ascii=False)}" if it.get('d46') else '') + f"\n- 文：{it['text']}\n- 記録の文：{it['record']}\n\n")
        f.write('# 試合で選ばれなかった新しい文面（辞書の文）\n\n')
        for v in notFired: f.write(f"- {v['variantId']}（{v['meaningId']}・requires {v.get('requires') or 'なし'}）：{v['text']}\n")
    ex = collections.defaultdict(list)
    for r in tsv(os.path.join(DIC, '既存の文面.tsv')): ex[r['meaningId']].append(r)
    nm = {}
    for p in sorted(q for dn in NEW2S for q in glob.glob(os.path.join(DIC, dn, '意味_*.tsv'))):
        for r in tsv(p): nm[r['meaningId']] = r
    with open(os.path.join(D, 'p8_dict_new.md'), 'w', encoding='utf-8') as f:
        f.write('# PRG-2 の新しい文面（新2・新3・新4・新5・新6。意味ごと。同じ規則の既存の文面と並べる）\n\n')
        for m in newMeans:
            f.write(f'## {m}\n')
            if m in nm: f.write(f"- 新しい意味：段 {nm[m]['phase']}・anchor {nm[m]['anchor']}・requires {nm[m]['requires'] or 'なし'}・forbids {nm[m]['forbids'] or 'なし'}\n")
            for r in ex.get(m, []): f.write(f"- 既存 {r['variantId']}：{r['text']}\n")
            if m in nm:   # PRG-2：新しい意味は anchor の規則の既存の文面も並べる（S. の文が規則の理由と同じ判断を言っているかを見るため）
                for a in [t.strip() for t in nm[m]['anchor'].split(',') if t.strip()]:
                    for r in ex.get('R.' + a, []): f.write(f"- anchor {a} の既存 {r['variantId']}：{r['text']}\n")
            for v in sorted((v for v in newV.values() if v['meaningId'] == m), key=lambda v: v['variantId']): f.write(f"- 新 {v['variantId']}（requires {v.get('requires') or 'なし'}）：{v['text']}\n")
            f.write('\n')
    print('PRG2_SAMPLE', len(picked), len(rnd), 'notFired', len(notFired), 'of', len(items), 'new', len(nitems), 'coverage', json.dumps({k: (v if isinstance(v, int) else len(v)) for k, v in cover.items()}))
    sys.exit(0)

if '--sample' in sys.argv: sample_mode()

# ---- P1 組み立て ----
b = J('p1_build.json')
if b is None: miss('P1', ['p1_build.json'])
else:
    bad = []
    if b.get('rbcExit') != 0: bad.append('rbc の exit が 0 でない')
    if b.get('refusedOrWarning', 1) != 0: bad.append('refused／WARNING がある')
    g, gb = b.get('guards') or {}, b.get('guardsBase') or {}
    if g.get('outside_factory_identical') is not True: bad.append('outside_factory_identical が真でない')
    if g.get('final1035_only_det_pow_rewrites') is not True and g.get('final1035_identical') is not True: bad.append('1035 の区間が決まった書きかえ以外で変わった')
    if not g.get('final1035_sha256') or g.get('final1035_sha256') != gb.get('final1035_sha256'): bad.append('凍結区間の sha256 が土台とちがう')
    if b.get('name') != NAME: bad.append(f'版が {NAME} でない：{b.get("name")}')
    if b.get('base') != BASE: bad.append(f'土台が {BASE} でない：{b.get("base")}')
    if sorted(b.get('moduleDiff', [])) != sorted(['tm_O53_99_zzci4a.js', 'tm_O53_99_zzci4r.js']): bad.append('モジュールの差が zzci4a・zzci4r でない：' + str(b.get('moduleDiff')))
    hd = set(b.get('headlessDiff', []))
    if not ({'README.md', 'engine.js'} <= hd <= {'README.md', 'engine.js', 'headless-api.js'}): bad.append('ヘッドレスの差が README.md・engine.js（と headless-api.js）でない：' + str(b.get('headlessDiff')))
    if b.get('wrapped'): bad.append('包みを足した：' + str(b.get('wrapped')))
    if b.get('rngGrep', 1) != 0: bad.append('zzci4r に乱数の関数の呼び出し：' + str(b.get('rngHits')))
    if b.get('stateWriteGrep', 1) != 0: bad.append('zzci4r に N/S/V への書きこみ：' + str(b.get('stateWriteHits')))
    fc = None
    try:
        h = open(HTML_NEW, encoding='utf-8').read(); m = open(MOD, encoding='utf-8').read()
        reg = h[h.index('const AI1035 = Object.freeze('): h.index('function simGameGen(ctx, home, away, opt = {}) {')]
        names = set(re.findall(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(', reg)) | set(re.findall(r'\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>', reg))
        # D18：「const a=…,b=z=>…」の2つめ以降も数える（厳しくする向き）。D20：そのうち、行の頭から書いた宣言（区間の一番外の宣言）だけ。字下げした物は関数の中の
        #       局所の名前で、外から呼べない（O57zh3b の煙の回で、別の物の引数 go〔zzci4r の prg2AlogToggle(P, go, s)〕を 1035 の区間の局所の go と取りちがえた）
        names |= {m.group(1) for m in re.finditer(r'[,;]\s*([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>', reg)
                  if not reg[reg.rfind('\n', 0, m.start()) + 1:m.start()][:1].isspace()}
        code = re.sub(r'//[^\n]*', '', m)
        calls = sorted({n for n in names if re.search(r'(?<![\w$.])' + re.escape(n) + r'\s*\(', code)})
        frw = re.findall(r'FINAL_RULES\s*(?:\[[^\]]*\]|\.[\w$]+)*\s*=(?!=)', code)
        fc = {'regionFuncs': len(names), 'calls': calls, 'finalRulesWrites': len(frw), 'html': os.path.basename(HTML_NEW)}
        if calls: bad.append('zzci4r が 1035 の区間の関数を呼ぶ：' + ','.join(calls))
        if frw: bad.append('zzci4r が FINAL_RULES に書く')
        if not names: bad.append('1035 の区間の関数が見つからない（数えられない）')
    except Exception as e:
        bad.append('1035 の区間の呼び出しを数えられない：' + str(e)[:120])
    put('P1', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'exit 0・refused／WARNING 0・凍結区間の sha256 が土台 {BASE} と同じ・差は zzci4a・zzci4r／README・engine（・headless-api）だけ・包み 0・乱数 0・N/S/V への書きこみ 0・1035 の区間の関数の呼び出し 0・FINAL_RULES は読むだけ', fc)

# ---- 共通：記録のシーズン ----
HS = {s: J(s + '.json') for s in SEASONS}
h0 = J('h0_ai1.json')
SAME_HL, ST2, UI, SV, SVU, SZ, P12 = T('p2_same_hl.log'), J('t2_state.json'), J('ui.json'), J('save.json'), J('save_ui.json'), J('sizes.json'), J('p12_perf.json')
UN = J('unit.json')

# ---- P2 判断が変わらない ----
n1, nn, nb = HS['h1'], J('p2_nocall_new.json'), J('p2_nocall_base.json')
need = [('p2_same_hl.log', SAME_HL), ('t2_state.json', ST2), ('ui.json', UI), ('h1.json', n1), ('p2_nocall_new.json', nn), ('p2_nocall_base.json', nb)]
if any(x is None for _, x in need): miss('P2', [n for n, x in need if x is None])
else:
    bad = []
    if 'SAME-ALL PASS' not in SAME_HL: bad.append('same_hl が SAME-ALL PASS でない')
    if ST2.get('same') is not True: bad.append('state_hash（描く・描かない）が土台とちがう：' + json.dumps(ST2.get('diff'), ensure_ascii=False)[:200])
    c = chk(UI, 'P2-display-onoff')
    if not c or c.get('st') != 'PASS': bad.append('ブラウザの表示の入り切りが PASS でない：' + str(c and c.get('st')))
    if not (n1.get('agg') or {}).get('games'): bad.append('h1 で命令を呼んだ試合が 0')
    for nm, o in (('p2_nocall_new', nn), ('p2_nocall_base', nb)):
        if o.get('fp') != n1.get('fp'): bad.append(f'{nm} の状態の指紋（セーブの文字・乱数・大きさ）が h1 とちがう：{o.get("fp")} / {n1.get("fp")}')
        if o.get('lg') != n1.get('lg'): bad.append(f'{nm} のリーグの成績が h1 とちがう')
    put('P2', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'same_hl SAME-ALL PASS・state_hash（6日・描く／描かない）が土台と同じ・ブラウザの表示の入り切り（生中継・3日）が同じ・1シーズンの呼ぶ／呼ばない／土台でセーブの文字・乱数の状態・リーグの成績が同じ',
        {'fp': n1.get('fp'), 'lg': n1.get('lg'), 'h1games': (n1.get('agg') or {}).get('games')})

# ---- P3 辞書の門 ----
bj, st = J('build.json'), T('p3_selftest.log')
if bj is None or st is None: miss('P3', [n for n, x in [('build.json', bj), ('p3_selftest.log', st)] if x is None])
else:
    import prg2_lib as L
    bad = []
    ex = bj.get('existing') or {}
    if ex.get('meanings') != 415 or ex.get('variants') != 1035: bad.append(f'既存の数が 415・1,035 でない：{ex}')
    if bj.get('registered') != 1035 + (bj.get('added') or {}).get('variants', 0): bad.append('登録数が既存＋足した数とちがう')
    # 無効数（§4：根拠が記録に無いので出せない文面）は登録数に入れない。数を info に出す（合否に使わない）
    def cnt(p):
        with open(p, encoding='utf-8') as f: return sum(1 for i, ln in enumerate(f) if i > 0 and ln.strip())
    mig, exv = cnt(os.path.join(DIC, '移行表_R.tsv')), cnt(os.path.join(DIC, '既存の文面.tsv'))
    if mig != 415: bad.append(f'移行表が 415 行でない：{mig}')
    if exv != 1035: bad.append(f'既存の文面が 1,035 行でない：{exv}')
    if 'PRG2_BUILD_SELFTEST PASS' not in st: bad.append('門の試し（ID の重複・知らない差し込み・言いかえだけ・名前だけ・語順だけ・禁止の語）が PASS でない')
    exBan, exDbl = 0, 0
    with open(os.path.join(DIC, '既存の文面.tsv'), encoding='utf-8') as f:
        head = f.readline().rstrip('\n').split('\t'); ti = head.index('text') if 'text' in head else len(head) - 1
        for ln in f:
            if not ln.strip(): continue
            t = ln.rstrip('\n').split('\t')[ti]
            if any(w in t for w in L.BANNED): exBan += 1
            if L.DOUBLE_PARTICLE.search(L.filled(t)): exDbl += 1
    # PRG-1：新しい文面（辞書/新）の禁止の語・型・助詞の重ねをこの台本で数える（門と別に）。PRG-1 は hasAlt を使えないので「優位」「有利」も 0。内心の語は「可能性」「備え」の形だけ
    newBan = newDbl = newMind = newRows = 0; banEx = []
    for p in sorted(q for dn in NEWDIRS for q in glob.glob(os.path.join(DIC, dn, '文面_*.tsv'))):
        with open(p, encoding='utf-8') as f:
            head = f.readline().rstrip('\n').split('\t'); ti = head.index('text')
            for ln in f:
                if not ln.strip(): continue
                c = ln.rstrip('\n').split('\t'); t = c[ti]; newRows += 1
                if any(w in t for w in L.BANNED + ('優位', '有利', '着目点：', '選択方針：')): newBan += 1; banEx.append(c[0])
                if L.DOUBLE_PARTICLE.search(L.filled(t)): newDbl += 1; banEx.append(c[0])
                if re.search(r'狙っている|待っている|迷っている', t) and not re.search(r'可能性|備え', t): newMind += 1; banEx.append(c[0])
    if newBan: bad.append(f'新しい文面の禁止の語・型 {newBan}')
    if newDbl: bad.append(f'新しい文面の助詞の重ね {newDbl}')
    if newMind: bad.append(f'新しい文面の内心の断定 {newMind}')
    rp = os.path.join(BUILD_DIR, '門に落ちた文面.tsv'); rej = []
    if os.path.exists(rp):
        with open(rp, encoding='utf-8') as f: rej = [ln.rstrip('\n').split('\t') for i, ln in enumerate(f) if i > 0 and ln.strip()]
    else: bad.append('門に落ちた文面.tsv が無い')
    rejKind = collections.Counter(('言いかえだけ' if '言いかえだけ' in (r[1] if len(r) > 1 else '') else (r[1] if len(r) > 1 else '?').split('：')[0]) for r in rej)
    # PRG-2（D24）：S. の意味の形を門と別に数える（cStyle=k がちょうど1つ・anchor がすべて型 k の規則・cStyle= はほかで使わない）
    sBad = []; ruleStyle = {}
    try:
        hx = open(HTML_NEW, encoding='utf-8').read(); fr = hx[hx.index('FINAL_RULES'):]
        fr = fr[:fr.index(';')] if ';' in fr else fr
        for mm in re.finditer(r'\["([A-Za-z0-9_]+)",-?[0-9.]+,(-?\d+),"(?:request|agreement)"', fr): ruleStyle[mm.group(1)] = int(mm.group(2))
    except Exception as e: sBad.append('HTML の FINAL_RULES が読めない：' + str(e)[:80])
    if ruleStyle and len(ruleStyle) != 415: sBad.append(f'FINAL_RULES の規則が 415 でない：{len(ruleStyle)}')
    gateRej = set()
    if os.path.exists(rp):
        with open(rp, encoding='utf-8') as f: gateRej = {ln.split('\t')[0] for i, ln in enumerate(f) if i > 0 and ln.strip()}
    nS = 0
    for dn in NEWDIRS:
        for p in sorted(glob.glob(os.path.join(DIC, dn, '意味_*.tsv'))):
            for r in tsv(p):
                if r['meaningId'] in gateRej: continue
                req = [t.strip() for t in (r.get('requires') or '').split(',') if t.strip()]; cs = [t for t in req if t.startswith('cStyle=')]
                anc = [t.strip() for t in (r.get('anchor') or '').split(',') if t.strip()]
                if r['meaningId'].startswith('S.'):
                    nS += 1
                    if dn not in NEW2S: sBad.append(f'{r["meaningId"]}：S. が 新2・新3・新4・新5・新6 の外')
                    if len(cs) != 1 or not re.fullmatch(r'cStyle=(\d|1[0-3])', cs[0]): sBad.append(f'{r["meaningId"]}：cStyle {cs}'); continue
                    k = int(cs[0][7:]); wrong = [a for a in anc if ruleStyle.get(a) != k]
                    if not anc or wrong: sBad.append(f'{r["meaningId"]}：型 {k} でない anchor {wrong or "なし"}')
                elif cs: sBad.append(f'{r["meaningId"]}：S. でない意味に cStyle')
        for p in sorted(glob.glob(os.path.join(DIC, dn, '文面_*.tsv'))):
            for r in tsv(p):
                if r['variantId'] not in gateRej and 'cStyle=' in (r.get('requires') or ''): sBad.append(f'{r["variantId"]}：文面の requires に cStyle')
    if sBad: bad.append(f'S. の意味の形 {len(sBad)}：' + '・'.join(sBad[:6]))
    if (bj.get('added') or {}).get('variants', 0) + sum(1 for r in rej if '/' in r[0]) != newRows: bad.append(f'辞書/新・新2・新3・新4・新5・新6 の文面の行 {newRows} が 登録 {(bj.get("added") or {}).get("variants")}＋門に落ちた文面 と合わない')
    info = {'registered': bj.get('registered'), 'existing': ex, 'added': bj.get('added'), 'meaningCodes': bj.get('meaningCodes'), 'dupRejected': bj.get('dupRejected'), 'invalid': bj.get('invalid'),
            'existingDupPairs（参考）': bj.get('existingDupPairs'), 'existingBannedWord（参考・合否に使わない）': exBan, 'existingDoubleParticle（参考・合否に使わない）': exDbl, 'newBanned': newBan, 'newDoubleParticle': newDbl,
            'migrationRows': mig, 'existingRows': exv, 'newRows': newRows, 'sMeanings': nS, 'sShapeBad': sBad[:20], 'rulesParsed': len(ruleStyle), 'newMindAssert': newMind, 'newBadIds': banEx[:20], 'gateRejectedByKind': dict(rejKind), 'gateRejected': len(rej),
            'note': '重複の門の数（dupRejected）は完全一致・差し込みだけ・語順だけ・Jaccard、言いかえだけは gateRejectedByKind。下書きは門を通るまで書きなおしてから出したので、下書きの途中で落ちた数は残っていない'}
    put('P3', 'FAIL' if bad else 'PASS', '；'.join(bad) or '既存 415 規則・1,035 文面が元の ID と文のまま（移行表 415 行）・門の試しが止める／落とす・新しい文面の禁止の語・型・助詞の重ね・内心の断定 0・S. の意味の形（cStyle・anchor の型）のちがい 0・§4 の数を出した', info)

# ---- P4 場面・U 単体 ----
if UN is None: miss('P4', ['unit.json']); miss('U', ['unit.json'])
else:
    res = UN.get('res') or {}
    F = {k: v for k, v in res.items() if re.match(r'^F\d+_', k)}; U = {k: v for k, v in res.items() if re.match(r'^U\d+_', k)}
    fb = [k for k, v in F.items() if not v.get('pass')]
    NEED = ['F8b_exception_kinds_no_reason', 'F13_skip_templates_not_selected', 'A1_atoms_fixture', 'A2_row_slots_fixture', 'N0_dict_has_new', 'N1_new_meaning_gating', 'N2_new_variant_requires', 'E1_decision_snapshot_equals_record', 'U6_zone_copy_equals_1035', 'F7_forced_actor_by_phase', 'F14_near_dup_avoided', 'U7_near_map', 'S1_cstyle_atom', 'S2_style_family_main_only', 'C1_new_variant_no_center']
    lackN = [k for k in NEED if k not in res]; badN = [k for k in NEED if k in res and not res[k].get('pass')]
    cov = ['CI-234（F5）', 'CI-237〜247 のカウントの事実（A1 の原子・N2 の requires）', 'CI-248〜250 の前の球（A1：前の球は同じ打席の直前の行だけ）', 'CI-253〜255 の打者・投手の交代（A1 newBatter・newPitcher）',
           'CI-256・257 の型（S1 cStyle・S2 主の型だけ。N1 の S. の意味の出る／出てはいけない）', 'CI-259〜261 の走者・アウト（A1 dpPossible・r3・loaded）', 'CI-264〜267（N1 の段・F7 主体は段・forced は tactic）', 'CI-268 例外（F8・F8b）', 'CI-272（F1）', 'CI-273（F2）', 'CI-274・275（F9・F12）', '新しい意味の出る／出てはいけない（N1）']
    if len(F) < 13: put('P4', 'FAIL', f'単体の場面 F がそろわない：{sorted(F)}')
    elif fb or lackN or badN: put('P4', 'FAIL', '；'.join((['落ちた場面：' + ','.join(fb + badN)] if fb or badN else []) + (['無い場面：' + ','.join(lackN)] if lackN else [])))
    else: put('P4', 'PARTIAL', 'PRG-2 の場面（F1〜F14・F8b・A1・A2・N0〜N2・E1・U6・U7・S1・S2・C1）は全部 PASS。§6.1 の残り（CI-258 熟練度の比べ・262・263 は根拠が記録に無いので無効・269〜271 の条件つきの計画と矛盾・比べ）は PRG-3 以降', {'covered': cov, 'F': sorted(F), 'N': NEED})
    for k in ('V1_variant_forbids', 'T1_template_conditional_exclusion', 'F45B_D45_pair07_direction', 'F45D_D45_dictionary', 'G3_fallback_sweep'):   # D42：U8 は U の名前で数える。V1・T1 も U に入れる（落ちた単体の数えの前に）。読み方の直し（O57zh4g の仮の判定のあと・正式の判定の前）：D45 の F45B・F45D・G3 は名前が U\d+_・F\d+_ に合わないので U に入らず、下の「そろわない」で必ず FAIL になっていた。ほかの単体と同じく U に入れ、pass で見る（線は変えない）
        if k in res: U[k] = res[k]
    F46U = ('F46A_row_facts_vs_tool', 'F46B_last_conds_table', 'F46C_tpl_fb_d46', 'F46D_last_depth_d46', 'G1_claim_guard', 'G2_safe_variant_coverage', 'H1_hide_text_d46', 'H2_cond_guard_d46')   # D46 の追記 6：H1・H2 を足した（試験の前・厳しくする向き）   # D46 の追記 5（試験の前・厳しくする向き）：F46D（前の前の球・打席の流れの守り）と、名前が U\d+_・F\d+_ に合わず U にも P4 にも入っていなかった G1・G2 を U に入れる。 D46：(A) 行の事実・(C) 前の球を読む条件の表・(B) 条件つきの除外。judge3 の読み方の直しと同じく U に入れて pass で見る
    for k in F46U:
        if k in res: U[k] = res[k]
    ub = [k for k, v in U.items() if not v.get('pass')]
    st = T('p3_selftest.log') or ''
    if len(U) < 5: put('U', 'FAIL', f'U1〜U5 がそろわない：{sorted(U)}')
    elif any(k not in U for k in ('F45B_D45_pair07_direction', 'F45D_D45_dictionary', 'G3_fallback_sweep')): put('U', 'FAIL', 'D45 の単体（F45B・F45D・G3）がそろわない：' + ','.join(k for k in ('F45B_D45_pair07_direction', 'F45D_D45_dictionary', 'G3_fallback_sweep') if k not in U))   # D45：厳しくする向き
    elif any(k not in U for k in F46U): put('U', 'FAIL', 'D46 の単体（F46A・F46B・F46C）がそろわない：' + ','.join(k for k in F46U if k not in U))   # D46：厳しくする向き
    elif 'GATE5_SELFTEST PASS' not in st or 'GATE5_SELFTEST FAIL' in st: put('U', 'FAIL', '門 版9 の自己試験（GATE5_SELFTEST）が PASS でない')   # D46：門 版9（prg2_build5.py --selftest）
    elif 'BUILD5_SELFTEST PASS' not in st or 'BUILD5_SELFTEST FAIL' in st: put('U', 'FAIL', '上書きの requires の自己試験（BUILD5_SELFTEST）が PASS でない')   # D46
    elif 'GATE4_SELFTEST PASS' not in st or 'GATE4_SELFTEST FAIL' in st: put('U', 'FAIL', '門 版8 の自己試験（GATE4_SELFTEST）が PASS でない')   # D45：門 版8
    elif any(k not in U for k in ('U8_req_zone_atoms_equal_1035', 'V1_variant_forbids', 'T1_template_conditional_exclusion')): put('U', 'FAIL', 'D42 の単体（U8・V1・T1）がそろわない：' + ','.join(k for k in ('U8_req_zone_atoms_equal_1035', 'V1_variant_forbids', 'T1_template_conditional_exclusion') if k not in U))
    elif ub or 'PRG2_BUILD_SELFTEST PASS' not in st or 'GATE3_SELFTEST FAIL' in st or 'GATE3_SELFTEST PASS' not in st or 'SELFTEST_OK' not in st: put('U', 'FAIL', '；'.join((['落ちた単体：' + ','.join(ub)] if ub else []) + ([] if 'PRG2_BUILD_SELFTEST PASS' in st and 'GATE3_SELFTEST FAIL' not in st and 'GATE3_SELFTEST PASS' in st and 'SELFTEST_OK' in st else ['門の試し（prg2_build・gate2・gate3 版7）が PASS でない'])))
    else: put('U', 'PASS', 'D46 の F46A（行の事実）・F46B（前の球を読む条件の表）・F46C（条件つきの除外）・G3（toolSub D46）・門 版9（GATE5）・BUILD5・D45 の F45B・F45D・門 版8・D42 の U8（要求のコースの区分）・V1（文面の forbids）・T1（既存の文面の条件つきの除外）・選び方（FNV-1a の決まった答え）・つなぎ（文面と記録の読みもどし・作りなおし）・別のインスタンスで同じ・メモの上限・重複の門の試し（言いかえだけ・名前だけ・語順だけ）・門の試し（prg2_build・gate2・gate3 版7）が全部 PASS', {'U': sorted(U)})

# ---- P5 事実の確かめ・D7・P6・P9（ヘッドレス）・P7 ----
missS = [s + '.json' for s in SEASONS if HS[s] is None]
if missS:
    for t in ('P5', 'D7', 'P6'): miss(t, missS)
else:
    bad, per, ais, newSel = [], {}, set(), 0
    selS = selO = 0
    hasO = any(r['meaningId'].startswith('O.') for dn in NEW2S for p in glob.glob(os.path.join(DIC, dn, '意味_*.tsv')) for r in tsv(p))
    p5exc = collections.Counter()   # D46：例外の行の食いちがいの照らしごとの数（excBy）の 8 シーズンの合計
    p5hide = collections.Counter()   # D46 の追記 7（審査 3 回目の軽 7）：断りの文の「道:原因の印」ごとの数（hideBy）の 8 シーズンの合計（線の外・報告に書く）
    p5sum = collections.Counter()   # D42：P5(e)(f)(g) の 8 シーズンの合計（参考。合否はシーズンごと）
    tot = collections.Counter(); A = [0, 0]; rep = collections.Counter()
    for s in SEASONS:
        o = HS[s]; a = o.get('agg') or {}; e = []
        ais.add(json.dumps(o.get('opts'), sort_keys=True))
        for k in ('games', 'reasons', 'noOut', 'a', 'b', 'bN', 'c', 'center', 'cls', 'A', 'rep', 'd', 'p9', 'nw', 'ia', 'fired', 'skipSel', 'p5'):
            if k not in a: e.append(f'数 {k} が無い（道具の版がちがう）')
        if not a.get('games'): e.append('試合 0')
        if not a.get('reasons'): e.append('理由 0')
        if o.get('errors'): e.append(f'誤り {len(o["errors"])}')
        if a.get('noOut'): e.append(f'出力の無い理由 {a["noOut"]}')
        if a.get('a'): e.append(f'(a) {a["a"]}')
        if a.get('b'): e.append(f'(b) {a["b"]}')
        c = a.get('c') or {}; cm = sum((c.get(k) or [0, 0])[1] for k in ('pitch', 'zone', 'pitcher'))
        if cm: e.append(f'(c) {cm}')
        d = a.get('d') or {}; dd = []
        for k, v in (d.get('prg2') or {}).items():
            ov = (d.get('orig') or {}).get(k, [0, 0, 0])
            if v[1] > ov[1]: dd.append(f'{k}:{v[1]}>{ov[1]}')
        for k, v in (d.get('prg2Cond') or {}).items():
            ov = (d.get('origCond') or {}).get(k, [0, 0, 0, 0, 0, 0])
            if v[1] > ov[1] or (len(v) > 4 and v[4] > ov[4]): dd.append(f'cond {k}:{v[1]}/{v[4] if len(v) > 4 else "-"}>{ov[1]}/{ov[4] if len(ov) > 4 else "-"}')
        if not d.get('prg2'): e.append('(d) の数が無い')
        if dd: e.append('(d) ' + ','.join(dd[:6]))
        cen = a.get('center') or {}
        if cen.get('slot') or cen.get('words'): e.append(f'中央 slot {cen.get("slot")}・words {cen.get("words")}')
        cl = a.get('cls') or {}
        for k in ('exc', 'phase', 'actorBad', 'tacticBad'):
            if cl.get(k): e.append(f'分類 {k} {cl[k]}')
        if 'tacticBad' not in cl: e.append('分類 tacticBad の数が無い（道具が古い）')
        # D30：道具が D30 版で、CI4 のモードが列の名前とはじめも終わりも同じ
        cm = o.get('ci4Mode') or {}
        if o.get('toolVer') != 'D46': e.append(f'道具の版が D46 でない（{o.get("toolVer")}）')   # D46
        # D46：gz の行に D46 の列（24 列）がある（最初の試合の行だけ見る）
        try:
            with gzip.open(os.path.join(D, s + '.games.jsonl.gz'), 'rt', encoding='utf-8') as f_: g0_ = json.loads(next(ln for ln in f_ if ln.strip()))
            r0_ = next((x for x in g0_.get('rows') or [] if x), None)
            if len(g0_.get('cols') or []) != 24 or r0_ is None or len(r0_) < 24: e.append(f'gz の行に D46 の列が無い（cols {len(g0_.get("cols") or [])}・行の長さ {len(r0_) if r0_ else None}）')
        except Exception as err_: e.append(f'gz の D46 の列を読めない：{str(err_)[:80]}')
        # D44 の追記 3（試験の前・厳しくする向き）：シーズンの終わりの getCenterStats（読むだけ）。出力があり、呼んだあとのセーブ・乱数が fp と同じ
        cs = o.get('centerStats') or {}
        if not cs or cs.get('error') or cs.get('empty') or not isinstance(cs.get('all'), dict): e.append(f'getCenterStats の出力が無い（{cs.get("error") if cs else "無し"}）')
        fpa, fp0 = o.get('fpAfterCenter') or {}, o.get('fp') or {}
        if fpa.get('save') != fp0.get('save') or fpa.get('rng') != fp0.get('rng'): e.append('getCenterStats のあとでセーブか乱数が変わった')
        if o.get('mode') != MODE_OF.get(s) or cm.get('start') != MODE_OF.get(s) or cm.get('end') != MODE_OF.get(s): e.append(f'CI4 のモードが列の名前 {MODE_OF.get(s)} とちがう（指定 {o.get("mode")}・はじめ {cm.get("start")}・終わり {cm.get("end")}）')
        # PRG-1 の足し（計画 §10 D11・D13・D16）
        nw = a.get('nw') or {}
        for k in ('reqBad', 'ruleBad', 'anchorBad', 'phaseBad', 'mReqBad', 'fbBad', 'vfbBad', 'onceBad', 'mutexBad', 'unknown', 'center', 'sRuleBad', 'sMainBad'):
            if nw.get(k): e.append(f'新しい文面 {k} {nw[k]}')
        for k in ('nS', 'nO', 'sRuleBad', 'sMainBad', 'vfbBad'):
            if k not in nw: e.append(f'新しい文面の数 {k} が無い（道具が古い）')
        for k in ('slotT', 'slotRow'):
            if (nw.get(k) or [0, 0])[1]: e.append(f'新しい文面の差し込みの不一致 {k} {nw[k][1]}/{nw[k][0]}')
        ia = a.get('ia') or {}
        if ia.get('engOnlyRows'): e.append(f'原子：エンジンだけにある原子の行 {ia["engOnlyRows"]}（{json.dumps(ia.get("engOnly"), ensure_ascii=False)[:120]}）')
        if ia.get('err'): e.append(f'原子の照らしの誤り {ia["err"]}')
        if not ia.get('rows'): e.append('原子を照らした行 0')
        if a.get('skipSel'): e.append(f'選ばない既存の文面が選ばれた {a["skipSel"]}')
        dc = o.get('dictChk') or {}
        if not dc: e.append('辞書の照らし（dictChk）が無い')
        elif dc.get('variantBad') or dc.get('meaningBad'): e.append(f'辞書の TSV とエンジンの辞書がちがう：文面 {dc.get("variantBad")}・意味 {dc.get("meaningBad")}')
        elif not dc.get('withForbids'): e.append('辞書の照らしに forbids を持つ文面が 0（道具の版か辞書がちがう）')
        if dc:   # D46
            if 'engExtraV' not in dc or 'engExtraM' not in dc: e.append('辞書の照らしに engExtraV・engExtraM が無い（道具の版がちがう）')
            elif dc.get('engExtraV') or dc.get('engExtraM'): e.append(f'エンジンにあって TSV に無い文面 {dc.get("engExtraV")}・意味 {dc.get("engExtraM")}（{dc.get("engExtraEx")}）')
            if not dc.get('lastConds'): e.append('前の球を読む条件の表の数が 0 か無い')
            if dc.get('build') != os.path.basename(BUILD_DIR): e.append(f'季節の道具の門に落ちた文面の表 {dc.get("build")} が判定の {os.path.basename(BUILD_DIR)} とちがう')
        # D42：P5(e)(f)(g)
        q5 = a.get('p5') or {}
        for k in ('e', 'eSide', 'f', 'g2', 'gFork', 'hZ', 'hT', 'hS', 'hD', 'hF', 'hW', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'p12', 'p5d', 'i12s', 'pExc'):   # D46：p6〜p12・p5d・i12s（SPEED-04 の語。追記 2）・pExc。D45：p1〜p5   # D43 の追記 2：hZ・hT・hS・hD。D44 の追記：hF（finishSame の形）。D44 の追記 2：hW（finishDiff の形）
            v5 = q5.get(k)
            if not isinstance(v5, list) or len(v5) != 2: e.append(f'P5({k}) の数が無い'); continue
            if v5[1]: e.append(f'P5({k}) の食いちがい {v5[1]}/{v5[0]}')
        if not q5.get('shown'): e.append('P5 の表示された文の数 0')
        # D46 の追記 1：線は lfNew2p（前の球を読む 52 条件の規則で、前の球が指定の球の行に、前の球を言う新しい文面）＝0。lfNew（D43：要件 last の規則の新しい文面の全部）・lfNew2 は参考（ファイルの頭の注）
        for k in ('lfNew', 'lfNew2', 'lfNew2p', 'lfReasons2'):
            if not isinstance(q5.get(k), (int, float)): e.append(f'P5(h) の {k} の数が無い')
        if isinstance(q5.get('lfNew2p'), (int, float)) and q5.get('lfNew2p'): e.append(f'P5(h) 前の球を読む条件の規則で、前の球が指定の球の行に、前の球を言う新しい文面が出た {q5.get("lfNew2p")}/{q5.get("lfReasons2")}')
        # D46 の追記 3：条件 last の規則は D45 の形（前の球が指定の球の行で新しい文面を全部外す）にもどしたので、D43 の線 lfNew＝0 を線にもどす（lfNew2 は参考のまま）
        if isinstance(q5.get('lfNew'), (int, float)) and q5.get('lfNew'): e.append(f'P5(h) 前の球が指定の球の行に、要件 last の規則の新しい文面が出た {q5.get("lfNew")}（D43 の線）')
        # D46 の追記 6（試験の前・厳しくする向き。審査 2 回目の重 1）：候補が全部外れた行（why 'skip'）で記録の文が出た数 recShown＝0 を線にする。断りの文の数 hide は数があることを見る（報告に書く）
        for k in ('hide', 'recShown'):
            if not isinstance(q5.get(k), (int, float)): e.append(f'P5 の {k} の数が無い（追記 6 の季節の道具でない）')
        if isinstance(q5.get('recShown'), (int, float)) and q5.get('recShown'): e.append(f'P5 候補が全部外れた行で記録の文が出た {q5.get("recShown")}（追記 6 の線 0）')
        # D46 の追記 7（試験の前・厳しくする向き。審査 3 回目の軽 5・軽 7）：lfHide・lfHide2・hideBy が無ければ追記 7 の季節の道具でない。hideBy の合計は hide と同じ（数えもれ 0）
        for k in ('lfHide', 'lfHide2'):
            if not isinstance(q5.get(k), (int, float)): e.append(f'P5 の {k} の数が無い（追記 7 の季節の道具でない）')
        hb5 = q5.get('hideBy')
        if not isinstance(hb5, dict): e.append('P5 の hideBy が無い（追記 7 の季節の道具でない）')
        else:
            if isinstance(q5.get('hide'), (int, float)) and sum(v for v in hb5.values() if isinstance(v, (int, float))) != q5.get('hide'): e.append(f'P5 の hideBy の合計 {sum(v for v in hb5.values() if isinstance(v, (int, float)))} が hide {q5.get("hide")} と違う')
            for k, v5 in hb5.items(): p5hide[k] += v5 if isinstance(v5, (int, float)) else 0
            # D46 の追記 8（試験の前・厳しくする向き。審査 4 回目の軽 3）：原因の印の無い断りの文（鍵が「:?」か「:」で終わる物）が 1 つでもあれば不合格
            nq5 = sorted(k for k in hb5 if str(k).endswith(':?') or str(k).endswith(':'))
            if nq5: e.append(f'P5 の hideBy に原因の印の無い断りの文がある：{nq5}')
            # D46 の追記 9（試験の前・厳しくする向き。審査 5 回目の軽 5）：鍵は「道:印(+印)*」で、印は skip・guard・flag・claim・last だけ。slots の道は印が 1 つ
            bk5 = sorted(k for k in hb5 if k not in nq5 and not (re.fullmatch(r'(skip|slots):(skip|guard|flag|claim|last)(\+(skip|guard|flag|claim|last))*', str(k)) and (not str(k).startswith('slots:') or '+' not in str(k))))
            if bk5: e.append(f'P5 の hideBy に形のちがう鍵がある（印の名の表の外・slots の道で印が 2 つ以上）：{bk5}')
        if not isinstance(((a.get('rep') or {}).get('hideN')), (int, float)): e.append('agg.rep の hideN が無い（追記 7 の季節の道具でない）')
        # D46 の追記 8（試験の前・厳しくする向き。審査 4 回目の中 1）：fin＝[新しい文面で「この球で打ち取る・決める」の語に当たる数, そのうち 1035 の計画が布石で規則の 1035 の文面に終わりの語が無い数]。線は fin の 2 つ目＝0。finAll・finNoPlan は報告
        fin5 = q5.get('fin')
        if not (isinstance(fin5, list) and len(fin5) == 2) or not isinstance(q5.get('finAll'), (int, float)) or not isinstance(q5.get('finNoPlan'), (int, float)): e.append('P5 の fin・finAll・finNoPlan が無い（追記 8 の季節の道具でない）')
        elif fin5[1]: e.append(f'P5 計画が布石の球に、規則の意味に支えの無い終わりの主張（打ち取る・決めにいく）の新しい文面が出た {fin5[1]}/{fin5[0]}（追記 8 の線 0）')
        # D46 の追記 9（試験の前・厳しくする向き。審査 5 回目の軽 4 (c)）：理由のある行は 1035 の記録で必ず plan を持つので、plan の無い行で終わりの語の新しい文面が出たら照らせない＝不合格
        if isinstance(q5.get('finNoPlan'), (int, float)) and q5.get('finNoPlan'): e.append(f'P5 計画（plan.intent）の無い行に終わりの語の新しい文面が出た {q5.get("finNoPlan")}（照らせない。追記 9 の線 0）')
        for k, v5 in (q5.get('excBy') or {}).items(): p5exc[k] += v5 if isinstance(v5, (int, float)) else 0
        for k, v5 in q5.items():
            if isinstance(v5, list) and len(v5) == 2 and k != 'ex': p5sum[k + '.n'] += v5[0]; p5sum[k + '.bad'] += v5[1]
            elif isinstance(v5, (int, float)): p5sum[k] += v5
        e1 = o.get('e1')
        if not e1: e.append('E1（判断のときの写し＝記録の行の欄）が無い')
        elif not e1.get('rows') or e1.get('noSnap') or e1.get('bad') or e1.get('err'): e.append(f'E1：行 {e1.get("rows")}・写しなし {e1.get("noSnap")}・不一致 {e1.get("bad")}・誤り {e1.get("err")}')
        newSel += nw.get('n', 0); selS += nw.get('nS', 0); selO += nw.get('nO', 0)
        origFail = {k: v[1] for k, v in (d.get('orig') or {}).items() if v[1]}
        per[s] = {'mode': o.get('mode'), 'year': o.get('year'), 'seed': o.get('seed'), 'opts': o.get('opts'), 'games': a.get('games'), 'lost': a.get('lost'), 'rows': a.get('rows'), 'reasons': a.get('reasons'),
                  'a': a.get('a'), 'b': f'{a.get("b")}/{a.get("bN")}', 'c': c, 'center': cen, 'cls': cl, 'origAuditFail（参考：1035 の記録の文そのもの）': origFail,
                  'new': {k: (a.get('nw') or {}).get(k) for k in ('n', 'nR', 'nM', 'nS', 'nO', 'sRuleBad', 'sMainBad', 'keptInView', 'slotT', 'slotRow')}, 'iaRows': (a.get('ia') or {}).get('rows'), 'iaOnly（参考：控えめ）': (a.get('ia') or {}).get('iaOnly'),
                  'p5（D42）': {k: v for k, v in (a.get('p5') or {}).items() if k != 'ex'}, 'p5ex': ((a.get('p5') or {}).get('ex') or [])[:6], 'skipSel': a.get('skipSel'), 'e1': {k: (o.get('e1') or {}).get(k) for k in ('rows', 'noSnap', 'bad', 'err')}, 'excRowsNoOutput': cl.get('excRows'), 'bad': e}
        if e: bad.append(f'{s}：' + '・'.join(e))
        A[0] += (a.get('A') or [0, 0])[0]; A[1] += (a.get('A') or [0, 0])[1]
        for k, v in (a.get('rep') or {}).items():
            if k != 'ex' and isinstance(v, (int, float)): rep[k] += v
    if len(ais) < 4: bad.append(f'AI の設定の組が4つない：{sorted(ais)}')
    if not newSel: bad.append('8 シーズンで新しい文面を選んだ理由が 0（新しい文面が試合で確かめられていない）')
    if not selS: bad.append('8 シーズンで S. の文を選んだ理由が 0（型の家族が試合で確かめられていない）')
    if hasO and not selO: bad.append('8 シーズンで O. の文を選んだ理由が 0（状況の家族が試合で確かめられていない）')
    if h0 is None: bad.append('h0_ai1.json が無い（AI1 の確かめ）')
    else:
        a0 = h0.get('agg') or {}
        if a0.get('reasons') or h0.get('errors') or (a0.get('lost', 0) + a0.get('games', 0)) < 10: bad.append(f'h0（AI1）：理由 {a0.get("reasons")}・誤り {len(h0.get("errors") or [])}・進めた試合 {a0.get("lost", 0) + a0.get("games", 0)}')
    d46s = '・'.join(f'{k} {p5sum[k + ".bad"]}/{p5sum[k + ".n"]}' for k in ('p6', 'p7', 'p8', 'p9', 'p10', 'p11', 'p12', 'p5d', 'i12s'))
    put('P5', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'断りの文 {p5sum["hide"]}（道:原因ごと {dict(sorted(p5hide.items()))}。追記 7）・終わりの語の新しい文面 {p5sum["fin.n"]}（計画が布石で規則の支え無し {p5sum["fin.bad"]}・計画が布石の行の終わりの語の文 finAll {p5sum["finAll"]}・計画の無い行 {p5sum["finNoPlan"]}。追記 8）・候補が全部外れた行で記録の文 {p5sum["recShown"]}（追記 6 の線 0）；道具が照らした主張の範囲で 0（道具が語と表を持つ主張だけの 0。語を持たない主張は P5C の主張の表で見る）：8 シーズンで P5(e) 高さ {p5sum["e.bad"]}/{p5sum["e.n"]}・横 {p5sum["eSide.bad"]}/{p5sum["eSide.n"]}・(f) {p5sum["f.bad"]}/{p5sum["f.n"]}・(g) 2 ストライク {p5sum["g2.bad"]}/{p5sum["g2.n"]}・代わりにフォーク {p5sum["gFork.bad"]}/{p5sum["gFork.n"]}（記録の文にもどった skip {p5sum["skip"]}）・(h) コースを変えた {p5sum["hZ.bad"]}/{p5sum["hZ.n"]}・同じ球種 {p5sum["hT.bad"]}/{p5sum["hT.n"]}・速度帯が近い {p5sum["hS.bad"]}/{p5sum["hS.n"]}・速度帯が異なる {p5sum["hD.bad"]}/{p5sum["hD.n"]}・前の球が指定の球の行の要件 last の理由 {p5sum["lfReasons"]}（新しい文面 {p5sum["lfNew"]}〔D46 の追記 3 で線にもどした〕・記録の文 {p5sum["lfRec"]}・断りの文 {p5sum["lfHide"]}・1035 の文面 {p5sum["lfOld"]}・うち XSEQ の記録 {p5sum["lfXseq"]}）・(D45) p1 前の球と軌道 {p5sum["p1.bad"]}/{p5sum["p1.n"]}・p2 変化方向 {p5sum["p2.bad"]}/{p5sum["p2.n"]}・p3 ボール先行で b≦s {p5sum["p3.bad"]}/{p5sum["p3.n"]}・p4 第二の決め球＋球種 {p5sum["p4.bad"]}/{p5sum["p4.n"]}・p5 外した文面 {p5sum["p5.bad"]}/{p5sum["p5.n"]}・(D46) p6 外角が続く・p7 緩い球（SPEED-04 をふくむ）・p8 交代直後・p9 から入る・p10 まだ観測できていない・p11 TAN-14・p12 見せたあと・p5d drop・i12s SPEED-04：{d46s}（例外の行の記録の文 {p5sum["pExc.bad"]}/{p5sum["pExc.n"]}）・(h) 前の球を読む 52 条件の規則で前の球が指定の球の行の理由 {p5sum["lfReasons2"]}（前の球を言う新しい文面 {p5sum["lfNew2p"]}・新しい文面の全部 {p5sum["lfNew2"]}〔参考〕・記録の文 {p5sum["lfRec2"]}・断りの文 {p5sum["lfHide2"]}・1035 の文面 {p5sum["lfOld2"]}）・(a)(b)(c) 0・(d) PRG2 の通らない数 ≦ 1035 の記録の文・出力の無い理由 0・誤り 0・strict の自動の中央の主張 0・分類のまちがい 0（例外の行の出力 0）・新しい文面の確かめ（requires・規則・anchor・段・forbids・1回・mutex・差し込み・中央・S. の規則の型・主の型）0（新しい文面を選んだ理由 {newSel}・うち S. {selS}・O. {selO}）・原子の照らし 0・E1 0・選ばない文面 0・辞書が同じ・AI の設定の組 4 つ・AI1 は理由 0', {'seasons': per, 'p5sum（D42）': dict(p5sum), 'p5excBy（D46）': dict(p5exc), 'p5hideBy（追記 7）': dict(p5hide), 'scope（D46）': '0 は道具（prg2_season.js D46）が語と表を持つ主張の範囲。参考の数：p6f・p12f（合っているが前の行に指定の球）・p12u（見せたあとの形で分類できない語）・lfNew・lfNew2'})
    put('D7', 'FAIL' if A[1] or not A[0] else 'PASS', f'A（記録の文面に固定）：数えた理由 {A[0]}・記録の文と同じでない {A[1]}', {'A': A})
    # P6（D18）：シーズンごと。文字の完全一致（道具の rep）と、近い文（gz から prg2_near で数える）
    import prg2_near as NEARMOD
    nrm, p6bad, p6per = NEARMOD.Near(), [], {}
    for s in SEASONS:
        r_ = (HS[s].get('agg') or {}).get('rep') or {}; n_ = r_.get('n') or 0
        gzp = os.path.join(D, s + '.games.jsonl.gz')
        if not n_: p6bad.append(f'{s}：分母 0'); continue
        if not os.path.exists(gzp): p6bad.append(f'{s}：gz が無い'); continue
        ns = NEARMOD.season(gzp, nr=nrm); rp_, ro_ = r_.get('prg2', 0) / n_, r_.get('orig', 0) / n_
        p6per[s] = {'opts': HS[s].get('opts'), 'n': n_, 'exactPrg2': rp_, 'exactOrig': ro_, 'nearPrg2_text': ns['rate']['nearP'], 'nearOrig_text': ns['rate']['nearO'],
                    'nearKeyPrg2（道具・組の鍵）': (r_.get('nearKeyPrg2') or 0) / n_, 'nearKeyOrig（道具・組の鍵）': (r_.get('nearKeyOrig') or 0) / n_, 'nearFlag（モジュールの印）': (r_.get('nearFlag') or 0) / n_,
                    'gzExactPrg2': ns['exactP'], 'gzN': ns['n'], 'approx': ns['approx'], 'allReasons': ns['rateAll'], 'nearEx': ns['ex'][:4],
                    'hide（追記 6。断りの文の数・直前 8 行に同じ断りの文）': [r_.get('hideN'), r_.get('hideRep')]}
        e_ = []
        if ns['approx']: e_.append('gz に seq が無い（窓を作れない）')
        if ns['n'] != n_ or ns['exactP'] != r_.get('prg2', 0) or ns['exactO'] != r_.get('orig', 0): e_.append(f'窓のくいちがい：gz の完全一致 {ns["exactP"]}/{ns["exactO"]}/{ns["n"]}・道具 {r_.get("prg2")}/{r_.get("orig")}/{n_}')
        if rp_ > 0.02: e_.append(f'完全一致 {rp_:.4%} > 2%')
        if not rp_ < ro_: e_.append(f'完全一致 {rp_:.4%} が 1035 {ro_:.4%} より小さくない')
        if ns['rate']['nearP'] is None or not ns['rate']['nearP'] < ns['rate']['nearO']: e_.append(f'近い文 {ns["rate"]["nearP"]} が 1035 {ns["rate"]["nearO"]} より小さくない')
        if e_: p6bad.append(f'{s}：' + '・'.join(e_))
    n = rep['n']
    hN_, hR_ = sum(((HS[s].get('agg') or {}).get('rep') or {}).get('hideN') or 0 for s in SEASONS), sum(((HS[s].get('agg') or {}).get('rep') or {}).get('hideRep') or 0 for s in SEASONS)   # D46 の追記 6：断りの文の反復（候補の無い行。線の外・報告に書く）
    put('P6', 'FAIL' if p6bad or not n else 'PASS', '；'.join(p6bad) or f'シーズンごとに Repeat-8（文字の完全一致）≦ 2% かつ 1035 より小さい・近い文の反復（重複の門の定義）が 1035 より小さい・gz と道具の窓が同じ（候補の無い行の断りの文：8 シーズンで {hN_}・直前 8 行に同じ断りの文 {hR_}。線の外）',
        {'perSeason': p6per, 'sum（参考。合否はシーズンごと）': {'n': n, 'prg2': rep.get('prg2'), 'orig': rep.get('orig'), 'rateP': rep['prg2'] / n if n else None, 'rateO': rep['orig'] / n if n else None},
         'note': '「節の集まり」（clPrg2・clOrig）は「。」で切って並べただけで、計画 §4 の節の定義ではない（PRG-0 の P15 の指摘4）。合否にも参考にも使わない'})

# P7 数の報告（PRG-1：計画 §4・§10 D13 の数を分けて出し、段の目標で合否）
def reg_sets():
    ex, nw, nwText, nwMean, nw2 = set(), set(), {}, {}, set()
    with open(os.path.join(DIC, '既存の文面.tsv'), encoding='utf-8') as f:
        head = f.readline().rstrip('\n').split('\t'); vi = 0
        for k in ('variantId', 'id', 'template'):
            if k in head: vi = head.index(k); break
        for ln in f:
            if ln.strip(): ex.add(ln.rstrip('\n').split('\t')[vi])
    rp = os.path.join(BUILD_DIR, '門に落ちた文面.tsv'); rj = set()
    if os.path.exists(rp):
        with open(rp, encoding='utf-8') as f: rj = {ln.split('\t')[0] for i, ln in enumerate(f) if i > 0 and ln.strip()}
    for dn, p in sorted((dn, q) for dn in NEWDIRS for q in glob.glob(os.path.join(DIC, dn, '文面_*.tsv'))):
        with open(p, encoding='utf-8') as f:
            head = f.readline().rstrip('\n').split('\t')
            for ln in f:
                if not ln.strip(): continue
                c = dict(zip(head, ln.rstrip('\n').split('\t')))
                if c['variantId'] in rj: continue
                nw.add(c['variantId']); nwText[c['variantId']] = c['text']; nwMean[c['variantId']] = c['meaningId']
                if dn in NEW2S: nw2.add(c['variantId'])
                if dn == '新6': SUB6.add(c['variantId'])   # D46：代わりの文面
    return ex, nw, nwText, nwMean, nw2
def per_rule_div(REG_NEW, NEW_TEXT, NEW_MEAN):
    """D30（P15 の8）：規則ごとに、登録した新しい文面の意味 ID の種類と、文面の印（門の (9)(11)）の種類の数。合否に使わない"""
    try:
        import prg2_lib as L2, prg2_gate2 as G2
        codes = {r[0]: r for r in L2.load_final_rules(os.path.join(SCR, HD_NEW, 'engine.js'))}   # 版のヘッドレスの engine.js（FINAL_RULES は 1035 の凍結区間なので土台と同じ）
        anc, req = {}, {}
        for dn in NEWDIRS:
            for p in glob.glob(os.path.join(DIC, dn, '意味_*.tsv')):
                for m in tsv(p): anc[m['meaningId']] = [a for a in m['anchor'].split(',') if a]; req[m['meaningId']] = [a for a in m['requires'].split(',') if a]
        vreq = {}
        for dn in NEWDIRS:
            for p in glob.glob(os.path.join(DIC, dn, '文面_*.tsv')):
                for v in tsv(p): vreq[v['variantId']] = [a for a in v.get('requires', '').split(',') if a]
        byR = collections.defaultdict(lambda: [set(), set(), 0])
        for v in REG_NEW:
            mid = NEW_MEAN[v]; aa = [mid[2:]] if mid.startswith('R.') else anc.get(mid, [])
            rq = vreq.get(v, []) + ([] if mid.startswith('R.') else req.get(mid, []))
            for a in aa:
                if a not in codes: continue
                byR[a][0].add(mid); byR[a][1].add(G2.rule_sig(codes, a, rq, NEW_TEXT[v])); byR[a][2] += 1
        rows = sorted(((a, len(x[0]), len(x[1]), x[2]) for a, x in byR.items()), key=lambda t: -t[3])
        return {'rules': len(rows), 'top20': [{'rule': a, 'meanings': m, 'sigs': g, 'variants': n} for a, m, g, n in rows[:20]],
                'sigsEqualVariants': sum(1 for _, _, g, n in rows if g == n), 'note': '門の (9) で同じ規則の中の印は重ならないので、印の数＝文面の数になるはず'}
    except Exception as e:
        return {'err': str(e)[:200]}


FIREDV, FIREDV_OK = collections.Counter(), False
bj = J('build.json')
if missS or bj is None: miss('P7', missS + ([] if bj else ['build.json']))
else:
    REG_EX, REG_NEW, NEW_TEXT, NEW_MEAN, REG_NEW2 = reg_sets()
    firedOk, confAudit, firedM, uniq, rowsN, distinctM, distinctO = set(), set(), collections.Counter(), set(), 0, 0, 0
    FIREDV = collections.Counter(); FIREDV_OK = False   # D46：文面ごとの表示の数（P5C の未確認の表示の数）
    confFull, auditNone = set(), collections.Counter()
    gzMiss = []; badV = collections.Counter(); condOk = collections.Counter()
    for s in SEASONS:
        for k, v in (((HS[s].get('agg') or {}).get('nw') or {}).get('badV') or {}).items(): badV[k] += v
        for k, v in (((HS[s].get('agg') or {}).get('fired') or {}).get('cond') or {}).items(): condOk[k] += v   # D42
        G = gz_rows(s)
        if G is None: gzMiss.append(s + '.games.jsonl.gz'); continue
        for g in G:
            for x in g['rows']:
                rs = x[10]
                if rs: rowsN += 1; distinctM += len({y[0] for y in rs}); distinctO += len({y[5] for y in rs})
                for y in rs:
                    if y[6] == 1:
                        firedOk.add(y[1]); firedM[y[0]] += 1; uniq.add(y[4]); FIREDV[y[1]] += 1
                        if AOK(y[10]):
                            confAudit.add(y[1])
                            if SKIP0(y[11]): confFull.add(y[1])
                        elif y[10] is None: auditNone[y[1]] += 1
    FIREDV_OK = not gzMiss
    if gzMiss: miss('P7', gzMiss)
    else:
        res = (UN or {}).get('res') or {}
        fx = set(); fxTxt = {}
        for k in ('N1_new_meaning_gating', 'N2_new_variant_requires'):
            if (res.get(k) or {}).get('pass'): fx |= set((res.get(k) or {}).get('posIds') or []); fxTxt.update((res.get(k) or {}).get('posTxt') or {})
        confNewGames = {v for v in REG_NEW if v in confAudit and not badV.get(v)}
        # D30（P15 の3）：試合で確かめの不成立がある文面は場面に数えない。場面で出た文にも照らし（中央の語・差し込みの残り・最初の文の判断＝門の 13）を当てる
        import prg2_gate2 as G2
        fxBad = {}
        for v in fx & REG_NEW:
            t = fxTxt.get(v)
            if t is None: fxBad[v] = '場面の文が無い'
            elif re.search('中央|真ん中', t) or '{' in t: fxBad[v] = '場面の文に中央の語・差し込みの残り'
            elif not G2.first_judges(NEW_TEXT.get(v, '')): fxBad[v] = '最初の文に判断が無い'
        # D42：場面だけの文面は、別の実装の原子で条件が試合の行で 1 回以上成り立った物だけ数える
        noCond = sorted(v for v in (fx & REG_NEW) - confNewGames - set(badV) - set(fxBad) if not condOk.get(v))
        fixtureOnly = (fx & REG_NEW) - confNewGames - set(badV) - set(fxBad) - set(noCond)
        neither = sorted(REG_NEW - confNewGames - fixtureOnly)
        badFired = sorted(v for v in REG_NEW if v in firedOk and badV.get(v))
        confEx = confAudit & REG_EX
        regTotal = len(REG_EX) + len(REG_NEW); rate = (len(confNewGames) + len(fixtureOnly)) / len(REG_NEW) if REG_NEW else 0
        gameRate = len(confNewGames) / len(REG_NEW) if REG_NEW else 0
        # PRG-2（D24）：PRG-2 の新しい文面（新2）だけでも同じ線を当てる
        c2g, f2o = confNewGames & REG_NEW2, fixtureOnly & REG_NEW2
        rate2 = (len(c2g) + len(f2o)) / len(REG_NEW2) if REG_NEW2 else 0; gameRate2 = len(c2g) / len(REG_NEW2) if REG_NEW2 else 0
        neither2 = sorted(REG_NEW2 - c2g - f2o)
        newMeans = {NEW_MEAN[v] for v in REG_NEW}
        fm = {m for m in firedM}
        info = {'registered': {'existing': len(REG_EX), 'new': len(REG_NEW), 'new_PRG2（新2・新3・新4・新5・新6）': len(REG_NEW2), 'total': regTotal, 'buildJson': bj.get('registered'),
                               'substitutes（D46：代わりの文面〔新6〕。新しい意味・新しい事実に数えない）': len(SUB6 & REG_NEW)},
                'firedConfirmed_PRG2（新2・新3・新4・新5・新6）': {'realGames': len(c2g), 'fixtureOnly': len(f2o), 'neither': len(neither2), 'neitherList': neither2, 'rate（試合＋場面）': rate2, 'rate（試合だけ）': gameRate2, 'denominator': len(REG_NEW2)},
                'firedConfirmed': {'existing_realGames': len(confEx), 'new_realGames': len(confNewGames), 'new_fixtureOnly': len(fixtureOnly), 'new_neither': len(neither), 'new_neitherList': neither,
                                   'new_rate（試合＋場面）': rate, 'new_rate（試合だけ）': gameRate, 'new_firedButFailedCheck': badFired, 'denominatorNew': len(REG_NEW),
                                   'new_realGames_allCondsChecked（skip の無い発火あり）': len(confNewGames & confFull), 'new_realGames_partialOnly（どの発火にも skip あり）': len(confNewGames - confFull),
                                   'existing_realGames_allCondsChecked': len(confEx & confFull), 'auditNone（確かめの欄が無い発火。数えない）': sum(auditNone.values()),
                                   'definition': '試合＝ok かつ audit.fail が空の並び（None は数えない）かつ nw.badV 0。全部の条件を確かめた＝そのうち audit.skip も空の並びの発火が1回以上'},
                'meaningCodes': {'R': (bj.get('existing') or {}).get('meanings'), 'new': (bj.get('added') or {}).get('meanings'), 'meaningsWithNewVariants': len(newMeans),
                                 'firedMeanings_R': len({m for m in fm if m.startswith('R.')}), 'firedMeanings_new': len({m for m in fm if not m.startswith('R.')}), 'firedMeanings_S': len({m for m in fm if m.startswith('S.')}), 'firedMeanings_O': len({m for m in fm if m.startswith('O.')}),
                                 'byFamily（登録した新しい文面）': bj.get('byFamily'), 'meaningsByFamily': bj.get('meaningsByFamily')},
                'duplicates': {'dupRejected（完全一致・差し込みだけ・語順だけ・Jaccard）': bj.get('dupRejected'), 'gateRejected（言いかえだけ・ほか）': bj.get('rejected')},
                'fixtureExcluded（D30：場面だけに数えなかった物）': {'badVinGames': sorted((fx & REG_NEW) & set(badV)), 'fixtureCheck': fxBad, 'noCondInGames（D42：条件が試合で成り立たなかった）': noCond},
                'fixtureOnlyCond（D42：場面だけの文面の、条件が試合で成り立った回数）': {v: condOk.get(v, 0) for v in sorted(fixtureOnly)},
                'perRule（D30：参考。合否に使わない）': per_rule_div(REG_NEW, NEW_TEXT, NEW_MEAN),
                'invalid': bj.get('invalid'), 'uniqueDisplayedSentences': len(uniq),
                'diversity': {'rowsWithReasons': rowsN, 'meanDistinctMeaningsPerRow_PRG2': distinctM / rowsN if rowsN else None, 'meanDistinctSentencesPerRow_1035record': distinctO / rowsN if rowsN else None,
                              'note': '1つの記録の理由に1つの文（理由を足さない・減らさない）ので、独立の根拠の数は 1035 の記録と同じ。新しい意味（C.・G.・F.・S.・O.）は記録の規則の代わりの文としてだけ出る'},
                'note_existing（PRG-0 の P8 の審査）': '既存の 1,035 文面は、中身の違う文 415（単独 210、2つの文の順番や札だけを変えた 5 型×105 組・3 型×100 組）。1,035 を「1,035 種類の理由」とは言わない'}
        bad = []
        if regTotal < TARGET: bad.append(f'登録数 {regTotal} が {TARGET:,} に届かない')
        if not REG_NEW2: bad.append('PRG-2 の新しい文面（新2・新3・新4・新5・新6）が 0')
        if rate2 < 0.95: bad.append(f'PRG-2 の新しい文面の発火確認済み（試合＋場面）{rate2:.4f} が 95% に届かない')
        if gameRate2 < 0.90: bad.append(f'PRG-2 の新しい文面の発火確認済み（試合だけ）{gameRate2:.4f} が 90% に届かない')
        if rate < 0.95: bad.append(f'新しい文面の発火確認済み（試合＋場面）{rate:.4f} が 95% に届かない')
        if gameRate < 0.90: bad.append(f'新しい文面の発火確認済み（試合だけ）{gameRate:.4f} が 90% に届かない')
        if badFired: bad.append(f'試合で選ばれたが確かめの不成立のある新しい文面 {len(badFired)}')
        put('P7', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'登録 {regTotal}（既存 {len(REG_EX)}・新 {len(REG_NEW)}）・新しい文面の発火確認済み：試合 {len(confNewGames)}・場面だけ {len(fixtureOnly)}・どちらでもない {len(neither)}（{rate:.2%}）・PRG-2 の新しい文面 {len(REG_NEW2)}：試合 {len(c2g)}・場面だけ {len(f2o)}（{rate2:.2%}）・意味 R {info["meaningCodes"]["R"]}＋新 {info["meaningCodes"]["new"]}・重複の門と無効の数を出した', info)

# ---- P5C 主張の表の線（D46。P15 中 3 の直し。計画 D46 の「主張の表」） ----
# 線のある種類の語（prg2_claims.py の下書きの語に、表示の層の PRG2_PREV_WORDS・門 (g6) の語を足した。判定の側の表。表の欄と合わせて、どちらかが当たれば線のある種類に数える）
CL_LINE = (('前の球', r'前の球|前球|直前|1球前|一球前|ひとつ前|一つ前|1つ前|前の投球|前の1球|前の一球|さっきの|先ほどの球|見せたあと|見せた後|見せておい|見せたので|見せた[^。]{0,12}(?:あと|後)|見せてから|前に投げ|今の球'),
           ('前の前の球・続いている', r'続いて|続け|続く|続き|続いた|続かな|連続|継続|重ね|二球|2球|もう一球|同じ球を'),   # D46 の追記 6（審査 2 回目の重 2）：続き・続いた・続かな を足した
           ('前の打席', r'前打席|前の打席|前回|以前の打席|配球記憶|前の対戦|過去の打席'),
           ('投手交代', r'交代|救援|継投|代わったばかり|マウンドに上が|新しい投手|リリーフ'),
           ('代打', r'代打'),
           ('観測（まだ分からない）', r'まだ観測|まだ見え|まだ分から|観測できていない|当日の状態|今日の状態|今日の反応|当日の反応|まだ少な|観測が少な|材料が少な'))
CL_TOK = ('前の球', '前の前の球', '続いている', '継続', '前の打席', '投手交代', '代打', '観測')
NOSUP = re.compile(r'^\s*(?:$|なし|無し|ない|無い|未確認|不明|未記入|照らせない|空|-|－|ー|—|―|none|n/?a|tbd|\?|？)', re.I)
if not os.path.exists(CLAIMS): put('P5C', 'UNVERIFIED', f'主張の表が無い：{os.path.relpath(CLAIMS, P2DIR)}（計画 D46：試験の前に作って commit する。審査役が支える物を書く）')
else:
    unv5c, bad = [], []
    try: CT = tsv(CLAIMS)
    except Exception as err_: CT = None; bad.append(f'主張の表が読めない：{str(err_)[:120]}')
    hd5 = list(CT[0].keys()) if CT else []
    cSup = next((h for h in hd5 if h.startswith('支える物')), None); cWhy = next((h for h in hd5 if h.startswith('照らせない理由')), None)
    cKind = [h for h in hd5 if h.startswith('主張の種類') or h == '線のある種類']
    if CT is not None and (not CT or '文面' not in hd5 or '文' not in hd5 or cSup is None): bad.append(f'主張の表の欄がそろわない（文面・文・支える物）：{hd5[:16]}')
    # 表示しうる文面：既存の文面のうち PRG2_SKIP_TPL でない物＋登録された新しい文面（門に落ちた文面の表を引いた物）
    try:
        zsrc = open(MOD, encoding='utf-8').read(); msk = re.search(r'const PRG2_SKIP_TPL = new Set\(\[(.*?)\]\);', zsrc, re.S)
        SKIPT = set(re.findall(r"'([A-Z]+-[\w-]+)'", msk.group(1))) if msk else None
    except Exception: SKIPT = None
    if SKIPT is None: unv5c.append('モジュールの PRG2_SKIP_TPL が読めない（表示しうる文面が決められない）')
    if not os.path.exists(os.path.join(BUILD_DIR, '門に落ちた文面.tsv')): unv5c.append(f'門に落ちた文面の表が無い（{os.path.relpath(BUILD_DIR, P2DIR)}。登録された新しい文面が決められない）')
    if CT is not None and not bad and not unv5c:
        exT = {}
        for r in tsv(os.path.join(DIC, '既存の文面.tsv')):
            vid = r.get('variantId') or r.get('id') or r.get('template') or next(iter(r.values()))
            exT[vid] = r.get('text', '')
        _ex, REGN, NTXT, _nm, _n2 = reg_sets()
        disp = {v: t for v, t in exT.items() if v not in SKIPT}; disp.update({v: NTXT[v] for v in REGN})
        byV = {}
        for r in CT: byV.setdefault(r.get('文面', ''), []).append(r)
        lack = sorted(v for v in disp if v not in byV); dupT = sorted(v for v, rs in byV.items() if len(rs) > 1); extra = sorted(v for v in byV if v not in disp)
        txtBad = sorted(v for v in disp if v in byV and byV[v][0].get('文', '').strip() != str(disp[v]).strip())
        lineNo, unk, byJudge, lineN = [], [], [], 0
        for v in sorted(disp):
            if v not in byV: continue
            r = byV[v][0]; t = str(disp[v])
            kt = ' '.join(r.get(h, '') for h in cKind); kTab = any(tok in kt for tok in CL_TOK) or bool((r.get('線のある種類') or '').strip())
            kJ = [k for k, rx in CL_LINE if re.search(rx, t)]
            isLine = kTab or bool(kJ)
            if kJ and not kTab: byJudge.append(v)
            sup = (r.get(cSup) or '').strip(); noSup = bool(NOSUP.match(sup))
            if isLine:
                lineN += 1
                if noSup: lineNo.append(v)
            elif noSup: unk.append(v)
        if lack: bad.append(f'表に無い表示しうる文面 {len(lack)}：' + ','.join(lack[:12]))
        if dupT: bad.append(f'表で 2 行以上ある文面 {len(dupT)}：' + ','.join(dupT[:8]))
        if txtBad: bad.append(f'表の文が辞書の文とちがう文面 {len(txtBad)}：' + ','.join(txtBad[:8]))
        if lineNo: bad.append(f'線のある種類（前の球・前の前の球・続いている・前の打席・投手交代・代打・観測）で支える物が無い文面 {len(lineNo)}：' + ','.join(lineNo[:20]))
        unkShown = {v: FIREDV.get(v, 0) for v in unk} if FIREDV_OK else None
        info5c = {'table': os.path.relpath(CLAIMS, P2DIR), 'rows': len(CT), 'displayable': len(disp), 'existingDisplayable': sum(1 for v in disp if v in exT), 'newRegistered': len(REGN),
                  'lineKindRows': lineN, 'lineKindNoSupport': lineNo[:60], 'lineKindByJudgeWordsOnly（表の欄は線のある種類でないが判定の語が当たった）': len(byJudge), 'lineKindByJudgeWordsOnlyEx': byJudge[:30],
                  'unverifiedOtherKinds（未確認：線なし）': len(unk), 'unverifiedShown8Seasons（8 シーズンで表示された数の合計）': sum(unkShown.values()) if unkShown is not None else None,
                  'unverifiedTop': sorted(unkShown.items(), key=lambda kv: -kv[1])[:30] if unkShown is not None else unk[:30], 'missingFromTable': lack[:40], 'extraRows（表示しうる文面でない行。参考）': extra[:40], 'textMismatch': txtBad[:40],
                  'supportColumn': cSup, 'reasonColumn': cWhy, 'kindColumns': cKind}
        put('P5C', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'主張の表 {len(CT)} 行が表示しうる文面 {len(disp)} を全部ふくみ、文が辞書と同じ・線のある種類の文面 {lineN} で支える物が無い物 0・ほかの種類で支える物が無い（未確認）{len(unk)}（8 シーズンの表示 {info5c["unverifiedShown8Seasons（8 シーズンで表示された数の合計）"]}。線なし・報告に書く）', info5c)
    elif bad: put('P5C', 'FAIL', '；'.join(bad))
    else: put('P5C', 'UNVERIFIED', '；'.join(unv5c))

# ---- P8 文の質 ----
p8 = J('p8_review.json')
if p8 is None: miss('P8', ['p8_review.json'])
else:
    n = p8.get('n') or 0; bad = []
    if n < 300: bad.append(f'読んだ文が 300 未満：{n}')
    if p8.get('verdict') != 'ship': bad.append(f'判定が ship でない：{p8.get("verdict")}')
    if p8.get('factualErrors', 1) != 0: bad.append(f'事実と合わない文 {p8.get("factualErrors")}')
    if n and (p8.get('unnatural', n) / n) > 0.03: bad.append(f'不自然な日本語 {p8.get("unnatural")}/{n}')
    if p8.get('dupVariants', 1) != 0: bad.append(f'意味の重複（水増し）の文面 {p8.get("dupVariants")}')
    smp = J('p8_sample.json')
    if smp is None: bad.append('p8_sample.json が無い（見本の覆いが分からない）')
    else:
        cv = smp.get('coverage') or {}
        if cv.get('meaningsMissing'): bad.append(f'見本にも選ばれなかった一覧にも無い新しい意味 {cv.get("meaningsMissing")}')
        if len(smp.get('stratified') or []) < 200: bad.append(f'新しい文面の見本が 200 未満：{len(smp.get("stratified") or [])}')
        nf = len(smp.get('notFired') or [])
        if nf and (p8.get('dictReviewed') or 0) < nf: bad.append(f'試合で選ばれなかった新しい文面 {nf} のうち審査で読んだ数 {p8.get("dictReviewed")}')
        if (p8.get('dictReviewed') or 0) and (p8.get('dictFactualErrors', 1) != 0 or p8.get('dictDupVariants', 1) != 0): bad.append(f'辞書の文の審査：事実と合わない {p8.get("dictFactualErrors")}・水増し {p8.get("dictDupVariants")}')
    put('P8', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'独立した審査：{n} 文・事実の誤り 0・不自然 {p8.get("unnatural")}・水増し 0・ship', {k: p8.get(k) for k in ('reviewer', 'n', 'verdict', 'factualErrors', 'unnatural', 'dupVariants', 'dictReviewed', 'dictFactualErrors', 'dictUnnatural', 'dictDupVariants')})

# ---- P9 ----
if missS or UI is None or UN is None: miss('P9', missS + ([] if UI else ['ui.json']) + ([] if UN else ['unit.json']))
else:
    bad = []; ck = 0
    for s in SEASONS:
        p9 = (HS[s].get('agg') or {}).get('p9') or {}
        ck += p9.get('checked', 0)
        if not p9.get('checked'): bad.append(f'{s}：P9 を確かめた試合 0')
        if p9.get('sameBad') or p9.get('tierBad'): bad.append(f'{s}：10回 {p9.get("sameBad")}・表示の量 {p9.get("tierBad")}')
    for cid in ('P9-live-before-after', 'P9-live-after-tab', 'P9-redraw', 'P9-live-style'):
        c = chk(UI, cid)
        if not c or c.get('st') != 'PASS': bad.append(f'{cid} が PASS でない：{c and c.get("st")}')
    res = UN.get('res') or {}
    for k in ('F9_before_equals_after_all_rows', 'F12_tiers'):
        if not (res.get(k) or {}).get('pass'): bad.append(f'単体 {k} が PASS でない')
    put('P9', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'ヘッドレス {ck} 試合で10回同じ・表示の量で意味と段が同じ・ブラウザの生中継の投げる前＝投げたあと（全部の球）・再描画で同じ・生中継の S. の文が主の型と合う・単体 F9・F12', {'headlessChecked': ck})

# ---- P10 ----
if SV is None or SVU is None: miss('P10', [n for n, x in [('save.json', SV), ('save_ui.json', SVU)] if x is None])
else:
    keys = ['dayEndSame', 'callNoSaveChange', 'noPrg2Key', 'detailDict', 'midGameSame', 'oldSaveLoads', 'oldSaveOrigKept', 'oldSaveDictShown', 'oldSaveSameAsNative']
    bad = [k for k in keys if SV.get(k) is not True]
    ui4 = ['P10-ui-midgame-resume', 'P10-ui-midgame-full', 'P10-ui-dayend', 'P10-ui-nokey']
    bad += [k for k in ui4 if (chk(SVU, k) or {}).get('st') != 'PASS']
    put('P10', 'FAIL' if bad else 'PASS', ('通らない：' + ','.join(bad)) if bad else 'ヘッドレス（日の終わり・試合の途中・前の版のセーブ）とブラウザ（試合の途中のセーブ・日の終わり・新しいキーなし）で全部の球の文と辞書の版が同じ')

# ---- P11 ----
if UI is None: miss('P11', ['ui.json'])
else:
    c = chk(UI, 'P11-browser-headless'); c2 = chk(UI, 'P11-cmd-alog')   # D18（P15 指摘6）：命令の入口と詳細ログの頁の照らしも要る（厳しくする向き）
    c3 = chk(UI, 'P11-cmd-alog3')   # D42（計画 §10 D40）：3 試合・各 2 球の頁も要る（厳しくする向き）
    ok11 = bool(c and c.get('st') == 'PASS' and c2 and c2.get('st') == 'PASS' and c3 and c3.get('st') == 'PASS')
    put('P11', 'PASS' if ok11 else 'FAIL', 'ブラウザのモジュールとヘッドレスの prg2GameText が同じ試合の記録で同じ意味 ID・文面 ID・文、ヘッドレスの命令 getPitchReasons の全文が詳細ログの一球の頁の文と同じ（390・320）。D42：3 試合・各 2 球の頁も命令の行と同じ（390）' if ok11 else f'P11-browser-headless：{c and c.get("st")}・P11-cmd-alog：{c2 and c2.get("st")}・P11-cmd-alog3：{c3 and c3.get("st")}', {'browserHeadless': c and c.get('v'), 'cmdAlog': c2 and c2.get('v'), 'cmdAlog3（D42）': c3 and c3.get('v')})

# ---- P12 ----
if P12 is None: miss('P12', ['p12_perf.json'])
elif P12.get('quiet') != 1 or not P12.get('complete'): put('P12', 'UNVERIFIED', f'静かな時間に測れなかった（quiet {P12.get("quiet")}・complete {P12.get("complete")}）。時間・1行の時間・メモリは未確認', P12)
else:
    bad = []
    rc, rw = P12.get('ratioCpu') or {}, P12.get('ratioWall') or {}
    for k in ('a_nocall', 'b_call'):
        if rc.get(k) is None or rc[k] > 1.05: bad.append(f'CPU 時間の比 {k} {rc.get(k)}')
    if P12.get('rowP99Ms') is None or P12['rowP99Ms'] > 2: bad.append(f'1行の文の p99 {P12.get("rowP99Ms")} ms')
    if P12.get('memJudgeMB') is None or P12['memJudgeMB'] > 8: bad.append(f'辞書とメモ {P12.get("memJudgeMB")} MB')
    if P12.get('saveBytesAllSame') is not True: bad.append(f'9回のセーブの大きさが同じでない：{P12.get("saveBytes")}')
    if n1 and nb and (n1.get('fp') or {}).get('saveBytes') != (nb.get('fp') or {}).get('saveBytes'): bad.append('h1 と土台のセーブの大きさがちがう')
    put('P12', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'CPU 時間の比 (a) {rc.get("a_nocall"):.4f}・(b) {rc.get("b_call"):.4f}（実時間 {rw.get("a_nocall"):.4f}・{rw.get("b_call"):.4f} は参考）・p99 {P12.get("rowP99Ms"):.4f} ms・辞書とメモ {P12.get("memJudgeMB")} MB・セーブの大きさが同じ',
        {'ratioCpu': rc, 'ratioWall': rw, 'row': (P12.get('row') or {}).get('rowMs'), 'mem': P12.get('mem'), 'saveBytes': P12.get('saveBytes'), 'sizes': SZ})

# ---- P13 ----
qd = T('qa_diff.txt')
if UI is None or qd is None: miss('P13', [n for n, x in [('ui.json', UI), ('qa_diff.txt', qd)] if x is None])
else:
    bad = []
    for cid in ('P13-trk-lines', 'D5-alog-page'):
        c = chk(UI, cid)
        if not c or c.get('st') != 'PASS': bad.append(f'{cid} が PASS でない：{c and c.get("st")}')
    if 'QA-DIFF PASS' not in qd: bad.append('canvas_qa の新しい A・B が 0 でない：' + (re.findall(r'TOTAL.*', qd) or [''])[-1][:200])
    # 直し（2026-12-08。計画 §10 D10。1回目の列 C の結果〔FAIL〕のあと・測りなおしの前に入れた。厳しくする向きだけ）：
    #   土台と新の測り（qa_pair.json が指す2つの report.json）に、空（見えているキャンバスなし・フレームが記録できなかった）・誤り・「縦画面で表示中」のままの画面があれば未確認。
    unv = []
    pair = J('qa_pair.json')
    if pair is None: unv.append('qa_pair.json が無い（土台と新の測りが分からない）')
    else:
        for side in ('before', 'after'):
            try: rep = json.load(open(pair[side], encoding='utf-8'))
            except Exception as e: unv.append(f'{side} の report.json が読めない：{e}'); continue
            L = rep if isinstance(rep, list) else (rep.get('records') or rep.get('results') or [])
            for x in L:
                if not isinstance(x, dict): continue
                note = str((x.get('stats') or {}).get('note') or '')
                if x.get('error') or '見えているキャンバスなし' in note or 'フレームが記録できなかった' in note or any('縦画面で表示中' in str(i.get('msg') or '') for i in (x.get('issues') or [])):
                    unv.append(f'{side} {x.get("tag")}：' + (x.get('error') or note or '縦画面で表示中')[:60])
    if bad: put('P13', 'FAIL', '；'.join(bad + unv))
    elif unv: put('P13', 'UNVERIFIED', '測りが空・誤り・重なりの画面がある：' + '；'.join(unv))
    else: put('P13', 'PASS', '；'.join(bad) or '球跡タブの文（4つの幅×3つの表示の量）に1文字だけの行・省略・はみ出し 0・詳細ログの一球の頁（390・320）・canvas_qa の新しい A・B 0（live_trk の押せる所の重なり・文字の切れをふくむ）')

# ---- P14 ----
p14 = J('p14_regcmp.json')
if p14 is None: put('P14', 'UNVERIFIED', '全体の回帰試験はまだ（r116〜r125 の再開のあとに回す）')
else:
    bad = []
    if p14.get('newFail', 1) != 0: bad.append(f'新しい不合格 {p14.get("newFail")}')
    if p14.get('gone', 1) != 0: bad.append(f'消えた項目 {p14.get("gone")}（未確認）')
    put('P14', ('UNVERIFIED' if p14.get('newFail') == 0 else 'FAIL') if bad else 'PASS', '；'.join(bad) or '前の版の回帰試験と比べて新しい不合格 0・消えた項目 0', p14)

# ---- P15 ----
p15 = T('p15_review.txt')
if p15 is None: miss('P15', ['p15_review.txt'])
else:
    ok = bool(re.search(r'判定[：:]\s*ship', p15)) and bool(re.search(r'重大\s*0\s*・\s*中\s*0\s*・\s*軽\s*\d+', p15))
    put('P15', 'PASS' if ok else 'FAIL', '判定：ship・重大 0・中 0' if ok else '「判定：ship」と「重大 0・中 0・軽 N」の行がそろわない', (re.findall(r'.*判定.*', p15) or [''])[0][:200])

# ---- P16 ----
p16 = T('p16_ledger.tsv')
if p16 is None: miss('P16', ['p16_ledger.tsv'])
else:
    want = [f'CI-{i}' for i in range(229, 285)]; got = []; badSt = []
    for ln in p16.splitlines()[1:]:
        if not ln.strip(): continue
        c = ln.split('\t'); got.append(c[0].strip())
        if len(c) < 2 or c[1].strip() not in ('PASS', 'FAIL', '未実施', '条件つき'): badSt.append(c[0])
    dupl = [k for k, v in collections.Counter(got).items() if v > 1]; lack = [k for k in want if k not in got]; extra = [k for k in got if k not in want]
    bad = ([f'欠け {lack}'] if lack else []) + ([f'重なり {dupl}'] if dupl else []) + ([f'範囲の外 {extra}'] if extra else []) + ([f'状態の書き方 {badSt}'] if badSt else [])
    cnt = collections.Counter(ln.split('\t')[1].strip() for ln in p16.splitlines()[1:] if ln.strip() and len(ln.split('\t')) > 1)
    # D42（計画 §10 D40）：P8・P15 の事実の誤りを CI に結んだ列（prg2_ledger.py D42）が要る。結んだ誤りのある行が 1 つでもあれば FAIL（厳しくする向き）
    hd16 = p16.splitlines()[0].split('\t') if p16.splitlines() else []
    lk16 = [ln.split('\t')[0] + '=' + ln.split('\t')[4] for ln in p16.splitlines()[1:] if ln.strip() and len(ln.split('\t')) > 4 and ln.split('\t')[4].strip() not in ('0', '-', '未確認')]
    if len(hd16) < 5 or 'D42' not in hd16[4]: bad.append('台帳に D42 の「結んだ事実の誤り」の列が無い（古い prg2_ledger.py の出力）')
    elif lk16: bad.append(f'P8・P15 の事実の誤りを結んだ CI {len(lk16)}：' + '；'.join(lk16[:20]))
    unk16 = sum(1 for ln in p16.splitlines()[1:] if ln.strip() and len(ln.split('\t')) > 4 and ln.split('\t')[4].strip() == '未確認')
    put('P16', 'FAIL' if bad else ('UNVERIFIED' if unk16 else 'PASS'), '；'.join(bad) or (f'P8・P15 の事実の誤りを確かめられない CI {unk16}（p8_review.json・p8_sample.json・p15_review.txt の「事実の誤り：」の行が要る）' if unk16 else f'CI-229〜284 の 56 項目に状態を付けた：{dict(cnt)}。D42：P8・P15 の事実の誤りを結んだ CI 0'), {**dict(cnt), 'linkedD42': lk16[:40], 'unknownD42': unk16})

order = ['P1', 'P2', 'P3', 'P4', 'P5', 'P5C', 'D7', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11', 'P12', 'P13', 'P14', 'P15', 'P16', 'U']
R.sort(key=lambda r: order.index(r['id']) if r['id'] in order else 99)
cnt = collections.Counter(r['st'] for r in R)
out = {'judge': 'prg2_judge4.py', 'dir': D, 'results': R, 'summary': dict(cnt)}
json.dump(out, open(os.path.join(D, 'prg2_judge4.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for r in R: print(f"{r['st']} {r['id']} {r['why']}"[:400])
print('SUMMARY', json.dumps(dict(cnt), ensure_ascii=False))
