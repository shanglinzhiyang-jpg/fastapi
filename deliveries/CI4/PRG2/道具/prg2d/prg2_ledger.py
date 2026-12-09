# CI4 PRG2 PRG-2：P16 の台帳（CI-229〜284）を判定の結果から作る（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6 P16・§10 D36）。
#  PRG-0 の prg0_ledger.py と PRG-1 の台帳（結果/prg1_review/p16_ledger.tsv）の形を写し、PRG-2 で変わった所（S. の型・O. の状況・P2）を足した。
#  CI と試験の対応・全部 PASS のときの状態は、O57zh4b の正式の試験の結果が出る前に決めた（下の表 MAP。書いた時刻は git の commit を見ること）。
#  python3 -I prg2_ledger.py <判定の結果 prg2_judge2.json> <出力 p16_ledger.tsv>
#  D42（計画 §10 D40・D42。PRG-2.2 の正式の試験の前に書いた。書いた時刻は git の commit を見ること）：P8・P15 の事実の誤りを CI に結ぶ。
#   ・読む物：判定の結果と同じフォルダの p8_review.json（factualIds）・p8_sample.json（見本の行：層-k は stratified の k 番目、無作為-k は random の k 番目）・p15_review.txt。
#   ・P8 の事実の誤り 1 つずつを、見本の行の段・文面 ID・意味 ID・requires・文で分ける（1 つの誤りが 2 つ以上の組に入ってもよい）：
#       カウント（CI-237〜247）：requires にカウントの原子（cnt=・two・ahead・behind・full・first・even・three）、文面 ID が COUNT-、意味 ID に count、または文にカウントの語。
#       前の球（CI-248〜250）：requires に prev で始まる原子、文面 ID・意味 ID に seq_／prev、または文に前の球の語（前の球・直前・別の高さ・高さを変え・反対側・逆側 など）。
#       首振りの段（CI-264〜267）：段が agreement、または文に首振り・合意の語。
#     どの組にも入らない誤りは CI-284（台帳）に結ぶ（結べない誤りが残る台帳は不合格）。
#   ・P15：p15_review.txt の「事実の誤り：」で始まる行。行の中の CI-NNN（229〜284）に結ぶ。CI の番号が無い行は上の語で分け、どれにも入らなければ CI-284。
#     「事実の誤り：なし」の行だけなら 0。「事実の誤り：」の行が 1 つも無いときは、P15 の誤りを確かめられないので、上の 3 組の CI と CI-284 を「未実施」にする。
#   ・結んだ誤りが 1 つでもある CI は FAIL。列「結んだ事実の誤り」に数と出どころを書く（判定の P16 はこの列の 0 でない行があれば FAIL）。
#   ・p8_review.json・p8_sample.json が無いときも、上の 3 組の CI と CI-284 を「未実施」にする（PASS にしない）。
#  D44c（O57zh4e の試験の前・厳しくする向き。書いた時刻は git の commit を見ること）：結んだ事実の誤りが 1 つでもある CI は、組（LINKED）の外でも FAIL にする。
#  D44 の追記 2（O57zh4e の試験の前。O57zh4d の P15 の指摘 4。書いた時刻は git の commit を見ること）：
#   ・CI-248〜250（前の球）の試験に P5 を足した（P5 の e・eSide・hZ〜hD の照らしが落ちたら FAIL になる）。
#   ・CI-269（次の球の計画）を P5 に結んだ（P5 の hF・hW：{finishPitch}＝次の球の計画を言う記録の文の食いちがい）。条件つきの次の球の計画の専用の場面は作っていないので条件つき。
#   ・P8 の事実の誤りは、審査役の理由（factualIds の 5 つ目の欄 why）と文の語で組に分ける（中身で結ぶ）。requires の原子・意味 ID は、理由と文のどちらでも組が決まらないときだけ使う
#     （O57zh4d では S.tan_finish/3 が requires の原子 prevResult で前の球の組に結ばれた）。組に plan（{finishPitch}・決め球・主武器・次の球の計画）を足し、CI-269 に結ぶ。
#  状態の決め方：
#   ・MAP の状態が「未実施」の CI は未実施（場面〔fixture〕を作っていない、または PRG-3 以降）。
#   ・対応する試験のどれかが FAIL → FAIL。どれかが UNVERIFIED（入力が無い・まだ）→ 未実施。
#   ・P4 の PARTIAL は、§6.1 の残り（CI-258・262・263・269〜271）が対象外のための PARTIAL なので、その CI に対応する単体の場面が PASS なら OK と数える（根拠の欄に場面の名前を書く）。
#     P4 のほかの PARTIAL → 条件つき。
#   ・全部 OK → MAP の状態（PASS か条件つき。条件つきは確かめた範囲が CI の全部でない物で、理由を根拠の欄に書く）。
import json, sys, os, re
J, OUT = sys.argv[1], sys.argv[2]
HD = os.path.dirname(os.path.abspath(J))
res = {r['id']: r['st'] for r in json.load(open(J, encoding='utf-8'))['results']}
CNT = '12 カウントの事実は単体 A1（原子）・N1・N2（requires）と 8 シーズンの新しい文面の requires の照らし（P5）で見る。12 カウントそれぞれの「出てはいけない意図」の専用の場面は作っていない'
PREV = '前の球は同じ打席の直前の行だけ（単体 A1）。球速の差は数を使わない（{velDiff} は門で禁止）。要求と実投球がちがう・ファウルの取りちがえの専用の場面は作っていない'
CHG = '打者・投手の交代の原子（A1 newBatter・newPitcher）は PASS。左右の変更・代打の専用の場面は作っていない'
RUN = '走者・アウトの原子（A1 dpPossible・r3・loaded）と、8 シーズンの走者・アウトの事実の照らし（P5）'
ACT = '単体 N1（段の決まり）・F7（主体は段で決まる・forced は tactic）と、8 シーズンの分類（P5：主体・戦術・段のまちがい 0）'
MAP = {
    229: (['P3'], 'PASS', '既存 415 規則・1,035 文面が元の ID と文のまま（移行表 415 行・build.json）'),
    230: (['P3'], 'PASS', '移行表 415 行：R.<code> と元の規則・文面 ID の対応を保つ'),
    231: (['P2'], 'PASS', '新しい文面を足した版で、表示の入り切り（ブラウザ）・毎試合 getPitchReasons を呼ぶ／呼ばない（ヘッドレス1シーズン）で試合・状態・乱数が土台と同じ'),
    232: (['P3'], 'PASS', '門の試し：既存の ID・新しい ID の重複で組み立てを止める'),
    233: (['P3', 'P4'], 'PASS', '門の試し：知らない差し込みの文面を無効にする。単体 F4・F6'),
    234: (['P4'], 'PASS', '単体 F5：球種名が PT_N に無い記録は記録の文のまま'),
    235: ([], '未実施', '直球を持たない投手の場面（fixture）を作っていない。門の版6(22) で {pitch} のある文面に球種の名前を書かないことは決めた'),
    236: ([], '未実施', '観測が十分／少ない場面（fixture）を作っていない'),
    **{k: (['P4', 'P5'], '条件つき', CNT) for k in range(237, 248)},
    **{k: (['P4', 'P5'], '条件つき', PREV + '。8 シーズンの前の球の照らし（P5 の e・eSide・hZ〜hD）も見る') for k in range(248, 251)},   # D44 の追記 2：P5 を足した
    251: ([], '未実施', '狙い球が未観測の場面（fixture）を作っていない'),
    252: ([], '未実施', '観測が十分／少ない場面（fixture）を作っていない'),
    **{k: (['P4'], '条件つき', CHG) for k in range(253, 256)},
    256: (['P3', 'P4', 'P5', 'P9'], 'PASS', '型の家族 S.：意味は cStyle=k がちょうど1つで anchor は型 k の規則だけ（P3）、単体 S1_cstyle_atom・S2_style_family_main_only（P4）、8 シーズンで記録の規則の型・主の型とのちがい 0（P5 の sRuleBad・sMainBad）、ブラウザの生中継で S. の文の主の型が意味の型と同じ（P9-live-style）'),
    257: (['P4', 'P5'], 'PASS', '主の型（記録の行の style[0]）だけを使い、副の型・対戦の型は読まない（単体 S2_style_family_main_only・P5 の sMainBad 0）'),
    258: ([], '未実施', '型の熟練度の比べは作っていない（記録に無い比べを出さない。PRG-3 以降）'),
    **{k: (['P4', 'P5'], '条件つき', RUN + '。併殺できないアウト・三塁走者なし・満塁 3 ボールの専用の場面は作っていない') for k in range(259, 262)},
    262: ([], '未実施', '物理の連携の意味は作っていない（根拠が記録に無い）'),
    263: ([], '未実施', '審判の観測の意味は作っていない（根拠が記録に無い）'),
    **{k: (['P4', 'P5'], 'PASS', ACT) for k in range(264, 268)},
    268: (['P4', 'P5'], 'PASS', '単体 F8・F8b と、8 シーズンで例外の球に PRG2 の理由 0'),
    269: (['P5'], '条件つき', '次の球の計画を言う記録の文（{finishPitch}：TAN-01・TAN-11・XSEQ-10-1〜3・TSU-13 が要求と同じ球、TSU-01・NIS-01・TAN-05 が要求とちがう球）の表示の食いちがいを 8 シーズンで見る（P5 の hF・hW）。条件つきの次の球の計画の専用の場面は作っていない（PRG-3 以降）'),   # D44 の追記 2
    270: (['P5'], 'PASS', '8 シーズンで strict の自動の中央の主張 0・新しい文面の確かめの不成立 0（中央の語の文は選ばない）。矛盾する根拠の同時表示の専用の場面は作っていないが、照らしは全部の球に当てる'),
    271: ([], '未実施', '比べの根拠なしの専用の場面は作っていない（PRG-3 以降）'),
    272: (['P4', 'P6'], 'PASS', '単体 F1 と、8 シーズンの Repeat-8 ≦ 2% かつ 1035 より小さい'),
    273: (['P4'], 'PASS', '単体 F2：文面が1つの意味は使いまわす'),
    274: (['P9'], 'PASS', '同じ球を10回作って同じ（ヘッドレス 60 試合）・毎フレームの作りなおしで同じ（ブラウザ）'),
    275: (['P9'], 'PASS', '短文・標準・詳細で意味 ID と段が同じ（単体 F12・ヘッドレス）'),
    276: (['P2'], 'PASS', '表示の入り切り・呼ぶ／呼ばないで試合の記録・状態・乱数が同じ'),
    277: (['P10'], 'PASS', '試合の途中・日の終わりの保存と読みこみで辞書の版・意味 ID・文面 ID・文が同じ（ヘッドレス・ブラウザ）'),
    278: (['P10'], 'PASS', '前の版のセーブ：記録の文を保ち、新しい文は辞書の版つきで「記録から作る」と示す'),
    279: (['P11'], '条件つき', 'ブラウザとヘッドレスの命令が同じ記録で同じ意味 ID・文面 ID・文。常駐（サーバーの形）の比べはしていない'),
    280: (['P7'], 'PASS', '登録数・発火確認済み（試合・場面）・確かめの不成立のある発火を別々に数える'),
    281: (['P6', 'P7'], 'PASS', '分母・文面の数・意味の数・重複数・Repeat-8 を別々に出す'),
    282: (['P13'], 'PASS', '縦 412・390・360・320 の球跡タブの文・詳細ログの一球の頁（390・320）で1文字だけの行・省略・はみ出し 0、canvas_qa の新しい A・B 0'),
    283: (['P12'], 'PASS', '静かな時間の1シーズン：呼ばない・毎試合呼ぶの CPU 時間の比が 1.05 以下、1行の時間 p99 ≦ 2 ms、メモリ ≦ 8 MB、セーブの大きさが土台と同じ'),
    284: ([], '条件つき', 'CI-229〜284 の台帳：欠け・重なり 0、未実施・条件つき・不合格を書いた。CI-001〜284 の全部の台帳は PRG-4'),
}
assert sorted(MAP) == list(range(229, 285)), sorted(set(range(229, 285)) - set(MAP))
OKP4 = {'PASS', 'PARTIAL'}
# ---- D42：P8・P15 の事実の誤りを CI に結ぶ ----
G_CNT, G_PREV, G_AGR, G_PLAN = list(range(237, 248)), list(range(248, 251)), list(range(264, 268)), [269]
CNT_AT = re.compile(r'^(cnt=|two$|ahead$|behind$|full$|first$|even$|three$)')
CNT_RX = re.compile(r'追い込|カウント|ボール先行|ストライク先行|初球|フルカウント|[0-3０-３]ボール|[0-2０-２]ストライク|ツーストライク|スリーボール|有利|不利')
PREV_RX = re.compile(r'前の球|前の一球|直前|前の打席|同じ球種を続|続けて|別の高さ|高さを変え|高さの異なる|高さの違|反対側|逆側|逆サイド|反対のコース')
AGR_RX = re.compile(r'首を振|首振り|合意|サイン|選び直|別の候補|別候補|見直した')
PLAN_RX = re.compile(r'finishPitch|決め球|主武器|次の球の計画|続きの計画|future')   # D44 の追記 2
PLAN_TPL = {'TAN-01', 'TAN-05', 'TAN-11', 'NIS-01', 'TSU-01', 'TSU-13', 'XSEQ-10-1', 'XSEQ-10-2', 'XSEQ-10-3'}
def groups_text(text, vid=''):
    g = set()
    if CNT_RX.search(text) or str(vid).startswith('COUNT-'): g.add('cnt')
    if PREV_RX.search(text): g.add('prev')
    if AGR_RX.search(text): g.add('agr')
    if PLAN_RX.search(text) or str(vid) in PLAN_TPL: g.add('plan')
    return g
def groups(item, text):
    g = set(); req = [a for a in str((item or {}).get('requires') or '').split(',') if a]
    vid = str((item or {}).get('variantId') or ''); mid = str((item or {}).get('meaningId') or '')
    if any(CNT_AT.match(a) for a in req) or vid.startswith('COUNT-') or 'count' in mid or CNT_RX.search(text): g.add('cnt')
    if any(a.startswith('prev') for a in req) or 'seq_' in mid or 'prev' in mid or PREV_RX.search(text): g.add('prev')
    if (item or {}).get('phase') == 'agreement' or AGR_RX.search(text): g.add('agr')
    if PLAN_RX.search(text) or vid in PLAN_TPL: g.add('plan')
    return g
GCI = {'cnt': G_CNT, 'prev': G_PREV, 'agr': G_AGR, 'plan': G_PLAN}
link = {ci: [] for ci in range(229, 285)}; unk = set()
def J0(n):
    f = os.path.join(HD, n)
    try: return json.load(open(f, encoding='utf-8'))
    except Exception: return None
p8, smp = J0('p8_review.json'), J0('p8_sample.json')
if p8 is None or smp is None: unk.add('P8')
else:
    arr = {'層': smp.get('stratified') or [], '無作為': smp.get('random') or []}
    for fi in p8.get('factualIds') or []:
        part, sid, vid, kind, why = (list(fi) + [None] * 5)[:5]; m = re.match(r'^(層|無作為)-(\d+)$', str(sid or '')); it = None
        if m and 1 <= int(m.group(2)) <= len(arr[m.group(1)]): it = arr[m.group(1)][int(m.group(2)) - 1]
        if it is not None and vid and it.get('variantId') != vid: it = None   # 見本の行と文面 ID が合わないときは文面 ID だけで分ける
        g = groups_text(str(why or ''), vid) if why else set()   # D44 の追記 2：審査役の理由（中身）で分ける
        if not g: g = groups(it or {'variantId': vid}, (it or {}).get('text') or '')
        tag = f'P8:{part}:{sid}:{vid}'
        if not g: link[284].append(tag + '（どの組にも入らない）')
        for k in g:
            for ci in GCI[k]: link[ci].append(tag)
try: p15 = open(os.path.join(HD, 'p15_review.txt'), encoding='utf-8').read()
except Exception: p15 = None
FE = [ln.strip() for ln in (p15 or '').splitlines() if re.match(r'^\s*[-・*]?\s*事実の誤り[：:]', ln)]
if p15 is None or not FE: unk.add('P15')
else:
    for k, ln in enumerate(FE, 1):
        body = re.sub(r'^\s*[-・*]?\s*事実の誤り[：:]\s*', '', ln)
        if re.match(r'^(なし|無し|0\s*件?|０)\s*[。．]?$', body): continue
        cis = sorted({int(x) for x in re.findall(r'CI-(\d{3})', body) if 229 <= int(x) <= 284}); tag = f'P15:{k}'
        if cis:
            for ci in cis: link[ci].append(tag)
            continue
        g = groups({}, body)
        if not g: link[284].append(tag + '（どの組にも入らない）')
        for kk in g:
            for ci in GCI[kk]: link[ci].append(tag)
LINKED = set(G_CNT + G_PREV + G_AGR + G_PLAN + [284])
rows = []
for ci in range(229, 285):
    tests, st0, why = MAP[ci]
    got = [(t, res.get(t, 'UNVERIFIED')) for t in tests]
    if st0 == '未実施' or not tests: st = st0
    elif any(s == 'FAIL' for _, s in got): st = 'FAIL'
    elif any(s == 'UNVERIFIED' for _, s in got): st = '未実施'
    elif any(s == 'PARTIAL' and t != 'P4' for t, s in got): st = '条件つき'
    elif all(s == 'PASS' or (t == 'P4' and s in OKP4) for t, s in got): st = st0
    else: st = '未実施'
    lk = link[ci]
    if lk: st = 'FAIL'   # D44c：結んだ事実の誤りがあれば、組の外の CI（P15 の行に CI 番号が書かれた物）も FAIL（O57zh4d では CI-269 が 4 件結ばれて「未実施」のままだった）
    elif ci in LINKED and unk and st != 'FAIL': st = '未実施'; why = why + f'（D42：{"・".join(sorted(unk))} の事実の誤りを確かめられない）'
    rows.append([f'CI-{ci}', st, '・'.join(f'{t}={s}' for t, s in got), why, (f'{len(lk)}：' + '・'.join(lk)) if lk else ('0' if ci in LINKED and not unk else ('-' if ci not in LINKED else '未確認'))])
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('CI\t状態\t試験の結果\t根拠・条件\t結んだ事実の誤り（D42）\n' + ''.join('\t'.join(r) + '\n' for r in rows))
import collections
print('PRG2_LEDGER', dict(collections.Counter(r[1] for r in rows)), 'linked', sum(1 for r in rows if r[4] not in ('0', '-', '未確認')), 'unknown', sorted(unk))
