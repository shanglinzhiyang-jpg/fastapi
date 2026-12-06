#!/usr/bin/env python3
# Build TM_TESTS.tsv (試験ID / 段階 / 条件 / 期待 / 実測 / 合否) from the JSON results. Tests not run yet are written as 未実行 (never as pass).
import json, os, sys
OUT, DST = sys.argv[1], sys.argv[2]
UPTO = sys.argv[3] if len(sys.argv) > 3 else 'P1-07'
PH_ORDER = ['P0-01', 'P0-02', 'P0-03', 'P1-04', 'P1-05', 'P1-06', 'P1-07']
def J(p):
    p = os.path.join(OUT, p)
    try: return json.load(open(p, encoding='utf-8'))
    except Exception: return {}
def s(x, n=300):
    t = x if isinstance(x, str) else json.dumps(x, ensure_ascii=False)
    t = t.replace('\t', ' ').replace('\n', ' ')
    return t if len(t) <= n else t[:n] + '…'
JA = {'PASS': '合格', 'FAIL': '不合格', 'PARTIAL': '一部', 'UNVERIFIED': '未検証', 'BASELINE': '比較用（修正前）'}
rows = []
def add(tid, ph, cond, exp, src, key, summ):
    d = J(src).get(key) if src and PH_ORDER.index(ph) <= PH_ORDER.index(UPTO) else None
    if not d: rows.append((tid, ph, cond, exp, '—', '未実行')); return
    rows.append((tid, ph, cond, exp, s(summ(d.get('evidence') or {})), JA.get(d.get('status'), d.get('status'))))
p01, p02, p02d, p02db = 'p5a/p01.json', 'p5b2/p02.json', 'p5b2/p02_daily.json', 'p5b/p02_daily_base.json'
add('T01', 'P0-01', '1987阪神＋他球団2004。雨天中止で同じ日に同じカードの2試合（ダブルヘッダー）が起きるまで進める', '試合台帳・leadV2・ai1035・登板台帳にそれぞれ2件。末尾＋のIDなし', p01, 'T01',
    lambda e: f"ID {e.get('ids')}・同じ区切り {e.get('sameRound')}・振替 {e.get('makeup')}・leadV2 {e.get('leadV2')}・ai1035 {e.get('ai1035flag')}・登板台帳 {e.get('pen')}・＋のID {e.get('plus')}件・照合の不一致 {len((e.get('ledger') or {}).get('err', []))}件")
add('T02', 'P0-01', '確定済みの試合（直前の区切りの全試合＋ダブルヘッダーのカード2回）をもう一度進める。確定処理・台帳への追加も同じIDで再実行', '勝敗・個人成績・捕手成績・leadV2・ai1035・試合台帳・登板台帳・負荷台帳の増分0', p01, 'T02',
    lambda e: f"再実行{e.get('replayed')}試合 → {sorted(set(e.get('returned', [])))}・変化した集計 {e.get('changed')}")
add('T03', 'P0-01', '140区切り・全球団840試合。区切り70で保存→別ページで再開して最後まで', '日程の840試合が一度ずつ確定。勝敗合計・leadV2・ai1035がすべて840。年間成績の照合成功', p01, 'T03',
    lambda e: (lambda L: f"試合台帳{L.get('games')}・予定{L.get('expected')}・勝敗合計{L.get('wlt')}・leadV2 {(L.get('lead') or {}).get('ok')}・ai1035 {L.get('ai1035')}・ダブルヘッダー{L.get('dh')}試合（振替{L.get('makeup')}）・不一致{len(L.get('err', []))}・保存前{(e.get('mid') or {}).get('games')}／再開後{(e.get('resumed') or {}).get('games')}・年間成績の照合 {(e.get('seasonAudit') or {}).get('ok')}")(e.get('ledger') or {}))
add('T03b', 'P0-01', '1035オフ（守備記録なし）のモードで18日進める', 'leadV2がないことを「集計対象外」と理由つきで表示し、不一致にしない', p01, 'T03-1035off', lambda e: f"試合{e.get('games')}・不一致{len(e.get('err', []))}・理由「{(e.get('info') or [''])[0]}」")
add('T03c', 'P0-01', 'v1.5（FRANCHISE DNA版）で＋のIDができるまで進めたセーブを読み込む', 'ID変換表を作り、＋のIDを残さない。復元できない配球集計は欠測として表示（推計しない）', p01, 'COMPAT-ID',
    lambda e: f"変換{(e.get('conv') or {}).get('map')}件・例 {(e.get('conv') or {}).get('sample')}・欠測 {((e.get('conv') or {}).get('ledger') or {}).get('lead', {}).get('oldMiss')}件・再開後の不一致 {len((e.get('after') or {}).get('err', []))}")
add('T04', 'P0-02', 'ローテーションにいる投手を、別の先発の代わりにもう一度ローテへ入れる提案を採用', '拒否され、ローテは変わらない。kmSetRotation に重複を渡しても二重登録にならない', p02, 'T04', lambda e: f"結果 {e.get('st')}「{e.get('why')}」・前後のローテ同一 {e.get('rot0') == e.get('after')}・重複 {e.get('rotDup')}")
add('T05', 'P0-02', '同じ会議で、2人の先発を同じ候補に代える提案を続けて採用。抑えの交代とその逆も続けて採用', '2つ目は失効（理由つき）。ローテは6人のまま重複なし。登録の不整合なし', p02, 'T05', lambda e: f"状態 {e.get('st')}・理由 {e.get('why')}・ローテ人数 {e.get('rotLen')}・重複 {e.get('rotDup')}・不整合 {e.get('rosterErr')}")
add('T06', 'P0-02', '1シーズン、毎日（約2〜3試合ごと）会議を開き、会議の最初に作った提案をすべて採用（古い一覧のまま）', '緊急の理由なしの短期の逆戻り0、ローテの二重登録0、採用・保留・失効・実行失敗に理由', p02d, 'T06',
    lambda e: f"会議{e.get('meetings')}回・判断{e.get('decisions')}件 {e.get('status')}・逆戻り{e.get('reversals')}・二重登録のあった会議{e.get('meetingsWithRotDup')}・理由なし{e.get('noWhy')}")
add('T06-比較', 'P0-02', 'T06と同じ手順を v1.6 P0-01 版（P0-02の修正前）で実行', '（比較用）修正前の問題が再現するか', p02db, 'T06',
    lambda e: f"会議{e.get('meetings')}回・判断{e.get('decisions')}件 {e.get('status')}・逆戻り{e.get('reversals')} {e.get('revSample')}・二重登録のあった会議{e.get('meetingsWithRotDup')}")
p03, p03b = 'p5c/p03.json', 'p5c/p03_base.json'
add('T12', 'P0-03', '1987阪神で25日進め、外国人候補4人の費用をそれぞれ「欠落・NaN・負の数・文字」に壊す。スカウト報告・補強会議・首脳陣の提案・縦画面の外国人補強の表示を集める', 'すべての候補で費用が数値か「費用未確定」。NaN・見せかけの0万円なし。壊れた候補は契約できない', p03, 'T12',
    lambda e: f"NaNの表示{len(e.get('nan', []))}件・見せかけの0万円{len(e.get('zero', []))}件・「費用未確定」{e.get('undecided')}か所・契約の拒否 {e.get('refuse')}・資金は不変 {e.get('moneySame')}")
add('T13', 'P0-03', '資金不足（1円足りない）・資金がNaN・費用が不正・外国人の保有枠8人が満員・同じ名前（ターナー）の候補2人のうち2人目をIDで契約', '誤った契約なし（拒否の場合は状態が一切変わらない）。同名は役割・年齢で区別し、選んだ選手だけが費用どおりに契約', p03, 'T13',
    lambda e: f"資金不足「{(e.get('funds') or {}).get('msg')}」変化なし{(e.get('funds') or {}).get('unchanged')}・資金NaN 変化なし{(e.get('nanMoney') or {}).get('unchanged')}・費用不正 変化なし{(e.get('badCost') or {}).get('unchanged')}・保有枠満員 変化なし{(e.get('holdFull') or {}).get('unchanged')}・同名 {(e.get('sameName') or {}).get('labels')} 契約したのは2人目{(e.get('sameName') or {}).get('signedB')}・資金の減り{(e.get('sameName') or {}).get('moneyDrop')}＝費用{(e.get('sameName') or {}).get('costB')}・もう1人の費用は保持{(e.get('sameName') or {}).get('otherCostKept')}")
add('P0-03再現', 'P0-03', '契約が途中で失敗する（元のゲームが候補の費用を消したあとで例外）→ 同じ候補をもう一度契約', '費用が残り、資金は数値のまま', p03, 'REPRO',
    lambda e: f"失敗後の費用 {e.get('costAfter')}（元 {e.get('cost0')}）・再契約後の資金 {e.get('moneyAfter2')}・数値 {e.get('moneyIsNumber')}")
add('P0-03再現-比較', 'P0-03', '同じ手順を v1.6-2（P0-03の修正前）で実行', '（比較用）修正前の問題が再現するか', p03b, 'REPRO',
    lambda e: f"失敗後の費用 {e.get('costAfter', '（消えた）')}・再契約後の資金 {e.get('moneyAfter2')}（数値 {e.get('moneyIsNumber')}）＝費用なしで契約され、補強資金がNaNになった")
for tid, ph in [('T07', 'P1-04'), ('T08', 'P1-04'), ('T09', 'P1-05'), ('T10', 'P1-05'), ('T11', 'P1-05'), ('T12', 'P0-03'), ('T13', 'P0-03'), ('T14', 'P1-06'), ('T15', 'P1-07'), ('T16', 'P1-07'), ('T17', 'P1-07'), ('T18', 'P1-07')]:
    if not any(r[0] == tid for r in rows): rows.append((tid, ph, '（この段階ではまだ実装していない）', '仕様書の受入条件', '—', '未実行'))
# regression of the previous suites on the latest built phase that has results
for ph in ['p5g', 'p5f', 'p5e', 'p5d', 'p5c', 'p5b', 'p5a'][['p5g', 'p5f', 'p5e', 'p5d', 'p5c', 'p5b', 'p5a'].index('p5' + 'abcdefg'[PH_ORDER.index(UPTO)]):]:
    r = J(f'{ph}/scen_p0.json')
    if r:
        bad = [k for k, v in r.items() if isinstance(v, dict) and v.get('status') not in ('PASS', 'PENDING') and k != 'A08']
        rows.append(('REG-v1.5', ph.upper(), 'v1.5の回帰試験（サッカー・1035 FINAL・古いセーブ・保存と再開・打順固定など17項目。うちA08の簡易判定はv1.5でも同じ数値で不合格、A14はシーズン試験で確認する項目）', 'v1.5と同じ結果', s({k: v.get('status') for k, v in r.items() if isinstance(v, dict) and 'status' in v}, 400), '合格' if not bad else '不合格'))
        f = J(f'{ph}/fd_scen.json')
        if f: rows.append(('REG-DNA', ph.upper(), 'FRANCHISE DNA の試験（FD02〜FD09）', 'すべて合格', s({k: v.get('status') for k, v in f.items() if isinstance(v, dict) and 'status' in v}), '合格' if all(v.get('status') == 'PASS' for v in f.values() if isinstance(v, dict) and 'status' in v) else '不合格'))
        break
# extra rows (UI checks, base-game bug scans) written by the packaging step
for r in (json.load(open(os.path.join(OUT, 'v16/extra_rows.json'), encoding='utf-8')) if os.path.exists(os.path.join(OUT, 'v16/extra_rows.json')) else []):
    if PH_ORDER.index(r.get('upto', 'P0-01')) <= PH_ORDER.index(UPTO): rows.append(tuple(r['row']))
order = {r: i for i, r in enumerate(['T01', 'T02', 'T03', 'T03b', 'T03c', 'T04', 'T05', 'T06', 'T06-比較', 'T12', 'T13', 'P0-03再現', 'P0-03再現-比較', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16', 'T17', 'T18'])}
rows.sort(key=lambda r: order.get(r[0], 99))
with open(os.path.join(DST, 'TM_TESTS.tsv'), 'w', encoding='utf-8') as f:
    f.write('試験ID\t段階\t条件\t期待\t実測\t合否\n')
    for r in rows: f.write('\t'.join(str(x) for x in r) + '\n')
cnt = {}
for r in rows: cnt[r[5]] = cnt.get(r[5], 0) + 1
print(cnt)
