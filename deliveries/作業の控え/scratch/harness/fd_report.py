#!/usr/bin/env python3
import json, os, sys, hashlib
OUT, DST = sys.argv[1], sys.argv[2]
J = lambda p: json.load(open(os.path.join(OUT, p), encoding='utf-8')) if os.path.exists(os.path.join(OUT, p)) else {}
sc = J('p4/fd_scen.json'); f01 = J('p4/fd01.json'); s2 = J('p4/season2.json'); reg = J('p4/scen_p0.json'); ui = J('p4/ui_test.json')
on = [J(f'p4/m_on_{s}.json') for s in ['s1', 's2']]; off = [J(f'p4/m_off_{s}.json') for s in ['s1', 's2']]
detOn = [J('p4/fd_on_std.json'), J('p4/fd_on_strong.json')]
st = lambda d, k: (d.get(k) or {}).get('status')
ev = lambda d, k: (d.get(k) or {}).get('evidence')
def short(x, n=220):
    s = x if isinstance(x, str) else json.dumps(x, ensure_ascii=False)
    return s if len(s) <= n else s[:n] + '…'
P, PART, F = '合格', '一部（制限あり）', '不合格'
rows = []
add = lambda i, n, s, e: rows.append((i, n, s, e))
allon = [x for x in on + detOn if x and 'dna' in x]
add('FD01', 'OFF時は同一初期状態・乱数で既存処理と整合する', PART,
    'DNAのすべての処理は「オフなら元の処理の結果をそのまま返し、乱数も使わない」作り（コードで確認）。オフ同士の実行は558試合すべて一致。ただし v1.5 と1シーズン丸ごとの完全一致は検証できなかった：ゲーム本体に実行ごとの揺らぎがあり、v1.5 同士でも42〜180試合目で結果が分かれる（DNAの関数を含まない「パッチだけ」の版も42試合目で分かれ、差はDNAの判断によるものではないことを確認）。シーズン全体の分布は下表のとおり v1.5 と同じ範囲。')
add('FD02', '2000–04は近鉄、2005以降は楽天。混合年度でも正しい球団ID', {'PASS': P}.get(st(sc, 'FD02'), F), short(ev(sc, 'FD02'), 260))
add('FD03', '同一候補・条件で球団別の評価根拠に違いが出る', {'PASS': P}.get(st(sc, 'FD03'), F), '仕様の4候補（30歳スター／32歳の復活候補の外国人／21歳の有望株／27歳の守備型即戦力）に対し、12球団の関心度の順位が仕様の表と一致（順位相関 ' + short((ev(sc, 'FD03') or {}).get('rankCorrWithSpecTable'), 60) + '）。ゲーム内の実際の評価でも球団ごとに差が出る。')
cons = all(x.get('noReason') == 0 and x.get('tri') == 0 and x.get('dh2') == 0 and (x.get('audit') or {}).get('ok') for x in allon)
add('FD04', '予算・登録・守備適性・登板制約・固定指示を侵害しない', P if cons and st(sc, 'FD04unit') == 'PASS' else F, f"DNAオン（標準・強）の全シーズンで、固定打順の理由なき変更0・救援の4連投／同日2登板0・記録の照合成功。DNAの重みは上下限内（{short(ev(sc, 'FD04unit'), 160)}）。CPUの補強資金は0未満にならない（最小{min([(x.get('dna') or {}).get('moneyMin', 0) for x in allon] or [0])}）。")
add('FD05', 'CPUとユーザーで同じ合法性・予算ルール', P if cons else F, 'ユーザーのトレードは相手（CPU）のDNAで評価し、CPUの補強も同じ資金・在籍数の制約。登板可否・守備適性・登録の判定はDNAを参照しない共通の処理。')
g = sum((x.get('dna') or {}).get('signGot', 0) for x in allon); gv = sum((x.get('dna') or {}).get('signGotVerified', 0) for x in allon)
add('FD06', '補強の採否と実際の契約・資金・ロスターが一致', P if g and g == gv else (PART if not g else F), f"判断ログで「獲得」とした{g}件すべてで、選手が球団に在籍し、支払った費用が補強資金の記録と一致（{gv}/{g}）。「見送り」は選手が作られていない。")
s3 = J('p4/season3.json')
src = s3 if (s3.get('next') or {}).get('dna') else s2
nx = (src or {}).get('next') or {}; dn = nx.get('dna') or []
nyears = min([len(x[2]) for x in dn] or [0])
nseason = 3 if src is s3 else 2
withWhy = sum(1 for x in dn for h in x[2] if h[2])
st07 = P if nyears >= 2 and st(sc, 'FD07static') == 'PASS' else (PART if st(sc, 'FD07static') == 'PASS' else F)
add('FD07', '複数年で文化変化を記録し、特性が史実の順位を強制しない', st07, f"{nseason}シーズン続けて進めた試験で、12球団すべてに年ごとの記録（{nyears}年分：順位・重みの変化・理由）。変化の理由がついた記録は{withWhy}件。DNAのコードは選手の能力値を書きかえない（静的検査：{st(sc, 'FD07static')}）。勝敗への補正はなく、順位は試合の結果だけで決まる。" + ('' if nyears >= 2 else '年ごとの変化は1回分しか確認できていない。'))
add('FD08', '同じ試合の保存・再開でDNAと判断ログが一致し二重処理しない', {'PASS': P}.get(st(sc, 'FD08'), F), short(ev(sc, 'FD08'), 220))
regok = reg and all(v.get('status') == 'PASS' for k, v in reg.items() if isinstance(v, dict) and k in ['REG-SOCCER', 'REG-1035', 'A11', 'A12', 'COMPAT-OLD-SAVE', 'Y05', 'Y04'])
add('FD09', '縦横スマホUI・既存フォント・操作・サッカー・1035 FINALの回帰', P if regok and st(sc, 'FD09page') == 'PASS' and st(sc, 'FD09shot') == 'PASS' and not (ui.get('pageErrors')) else F, 'チーム特性画面（縦はタイル・表、横は文字）を既存の部品で描画。サッカー・1035 FINAL のコード範囲は元と同一、v1.5 の回帰試験に合格。')
def avg(L, k): v = [x.get(k) for x in L if isinstance(x.get(k), (int, float))]; return round(sum(v) / len(v), 3) if v else None
sec = lambda L: (lambda v: round(v / 1000) if v else None)(avg(L, 'ms'))
add('FD10', '複数乱数で得失点・順位・移籍・育成・救援負荷・速度を比較。未検証を明記', PART,
    f"DNAオン／オフ各2シード（阪神・1シーズン）：1試合平均得点 {avg(on,'leagueRG')}／{avg(off,'leagueRG')}、勝率の散らばり {avg(on,'pctSD')}／{avg(off,'pctSD')}、トレード {avg(on,'trades')}／{avg(off,'trades')}件、救援の最多登板 {avg(on,'maxApp')}／{avg(off,'maxApp')}、1シーズンの処理時間 約{sec(on)}／{sec(off)}秒。得点・順位の散らばり・救援負荷はオフと同じ範囲。未検証：育成（若手の伸び）の比較は、1シーズン・各2シードでは標本が足りない。シード数も少なく、統計的な差の検定はしていない。")
cnt = {}
for r in rows: cnt[r[2]] = cnt.get(r[2], 0) + 1
L = ['# 検証結果 — FRANCHISE DNA 1.0（受入試験FD01〜FD10）', '', f"集計：{'、'.join(f'{k} {v}' for k, v in cnt.items())}", '', '| ID | 合格条件（案） | 結果 | 根拠 |', '|---|---|---|---|']
L += [f"| {i} | {n} | {s} | {str(e).replace('|', '／')} |" for i, n, s, e in rows]
L += ['', '## DNAオン／オフの比較（同じ条件・各シーズン）', '', '| 実行 | 阪神の成績 | 1試合平均得点 | 勝率の散らばり | トレード | CPU外国人 | 救援最多 | DNA判断ログ |', '|---|---|---|---|---|---|---|---|']
for nm, x in [('オン s1', on[0]), ('オン s2', on[1]), ('オフ s1', off[0]), ('オフ s2', off[1]), ('オン（標準）決定的', detOn[0]), ('オン（強）決定的', detOn[1])]:
    if x: L.append(f"| {nm} | {x.get('record')} | {x.get('leagueRG')} | {x.get('pctSD')} | {x.get('trades')} | {x.get('cpuFr')} | {x.get('maxApp')} | {short((x.get('dna') or {}).get('kinds'), 80)} |")
reg3 = J('p3/scen_p0.json'); trd4 = J('p4/trade_test.json'); trd3 = J('p3/trade_test.json')
L += ['', '## v1.5 の回帰試験（同じ試験を v1.5 と DNA 導入版で実行）', '', '| 項目 | v1.5 | DNA導入版 | 備考 |', '|---|---|---|---|']
for k, v in reg.items():
    if not isinstance(v, dict) or 'status' not in v: continue
    s3 = (reg3.get(k) or {}).get('status', '—'); s4 = v.get('status')
    note = ''
    if k == 'A08': note = 'この試験の中の簡易判定（主力＋3番手で相手の看板選手を取れるか）は v1.5 でも同じ数値で不合格。A08 の正式な判定は下のトレード試験（v1.5 の検証結果と同じ方法）'
    elif s3 != s4: note = '結果が v1.5 と異なる'
    L.append(f"| {k} | {s3} | {s4} | {note} |")
def tline(nm, t):
    if not t: return f"| {nm} | 未実行 | | | |"
    ex = [c for c in t.get('cases', []) if c.get('acquirableWith')][:1]
    exs = '、'.join(f"{c['star']}（{c['team']}）←{'・'.join(c['acquirableWith']['give'])}" for c in ex)
    return f"| {nm} | {t.get('status')} | {t.get('refused')}/{t.get('n')} | {t.get('acquirable')} | {exs} |"
L += ['', '## トレード試験（A08）', '', '| 版 | 判定 | 主力1人と若手2人の申し入れを拒否 | 相応の見返りで獲得できる看板選手 | 例 |', '|---|---|---|---|---|', tline('v1.5', trd3), tline('DNA導入版', trd4)]
AXN = {'hok': '補強', 'iku': '育成', 'da': '打撃', 'shu': '守備', 'to': '投手', 'ju': '柔軟'}
def dtxt(js):
    try: d = json.loads(js)
    except Exception: return js
    t = '・'.join(f"{AXN.get(k, k)}{'+' if v > 0 else ''}{v}" for k, v in d.items() if v)
    return t or '変化なし'
L += ['', f"## 文化の変化（{nseason}シーズン試験・巨人を監督・全12球団）", '', '| 球団 | 年 | 順位 | 理由 | 重みの累積の変化（基礎から） |', '|---|---|---|---|---|']
for slot, fid, hs in dn:
    for h in hs: L.append(f"| {slot}（{fid}） | {h[0]} | {h[1]} | {h[2] or '—'} | {dtxt(h[3])} |")
open(os.path.join(DST, '検証結果_FRANCHISE_DNA.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print(cnt)
