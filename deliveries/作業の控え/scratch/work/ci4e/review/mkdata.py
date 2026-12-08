# CI4 第2段.1 D-T10：ci4_ui3.js の書き出し（R.data.dump）から、審査役に渡す表（Markdown）を作る。読むだけ。書いた時刻はファイルの保存の時刻を見ること。
# 使い方：python3 -I mkdata.py <ui3.json> <版の名前> <out.md>
import json, sys
j = json.load(open(sys.argv[1], encoding='utf-8')); V = sys.argv[2]; D = j['data']['dump']; o = []
P = o.append
def cell(c): return '—（分母 0）' if not c else f"{c['rate']}%（{c['k']:,}/{c['n']:,}）"
def esc(x): return str(x).replace('|', '／').replace('\n', ' ')
P(f"# 表：分析タブの CI4 の欄（版 {V}）\n")
P("- 状態：試合のあるセーブ（2005年・巨人・12 試合済み）を読みこみ、自分の球団の試合を2日進めたあと、同じ状態で写真を撮り、この表を書き出した（写真の道具の中で、ゲームの集計の関数を呼んだ値。画面の文字ではない）。")
P(f"- 2日進めたときの記録（直近の試合の行の数・判断のときの事実の数）：{json.dumps(j['data'].get('days'), ensure_ascii=False)}\n")
A = D.get('audit') or {}
P("## 1. 理由の構造の検査（欄「配球の監査：理由の構造の検査」）\n")
if 'err' in A: P(f"- 書き出せなかった：{A['err']}\n")
else:
    P(f"- 検査した範囲：{A['games']}試合・{A['rows']:,}球・理由 {A['reasons']:,}件。検査の版 {A.get('v')}。")
    P(f"- 範囲の説明の文：{A.get('scope')}")
    P(f"- 判断のときの事実のまとめ：{json.dumps(A.get('deep'), ensure_ascii=False)}（reasons＝判断のときの事実がある理由の数、missing＝無い理由の数、condOnly＝記録で決まらず判断のときの事実だけで確かめた条件の数、condFail＝判断のときに成り立たない条件の数、diff＝記録と判断のときでちがう条件の数、fin＝決め球の差し込みを照らした数、finFail＝合わない数）\n")
    P("| 検査 | 対象 | 通らない | 確かめられない | 通らない例（最初の8件まで） |"); P("|---|---|---|---|---|")
    for c in A['checks']: P(f"| {esc(c['label'])} | {c['n']:,} | {c['fail']:,} | {c['skip']:,} | {esc(' ／ '.join(c['ex'][:8])) or 'なし'} |")
    P("\n### 1.2 規則の条件（使われた条件すべて。ゲームの集計の順）\n")
    P("| 条件 | 記録で確かめた | 記録で成り立たない | 判断のときの事実だけで確かめた | 判断のときに成り立たない | 記録と判断のときでちがう | どちらでも決まらない |"); P("|---|---|---|---|---|---|---|")
    for c in A['conds']: P(f"| {esc(c['jp'])} | {c['n']:,} | {c['fail']:,} | {c.get('deep') if c.get('deep') is not None else '値なし'} | {c.get('deepFail') if c.get('deepFail') is not None else '値なし'} | {c.get('diff') if c.get('diff') is not None else '値なし'} | {c['skip']:,} |")
    P(f"\n- 条件の種類：{len(A['conds'])}\n")
B = D.get('battery') or {}
P("## 2. 首振り・合意・要求の達成（欄「配球の監査：首振り・合意・要求の達成」）\n")
for k, nm in (('C', '捕手'), ('P', '投手')):
    b = B.get(k)
    if not b or 'err' in (b or {}): P(f"- 単位 {nm}：書き出せなかった {b}\n"); continue
    P(f"### 単位：{nm}（全 {b['total']}行。形成中＝球数が {b['min']}球に届かない行）\n")
    P(f"| {nm} | 球数 | 首振り率 | 合意区画どおり | 要求どおり | 要求の区画どおり | 形成中 |"); P("|---|---|---|---|---|---|---|")
    for r in b['rows']: P(f"| {esc(r['who'])} | {r['n']:,} | {cell(r['shake'])} | {cell(r['agreedZone'])} | {cell(r['reqTZ'])} | {cell(r['reqZ'])} | {'形成中' if r['forming'] else ''} |")
    P('')
C = D.get('center') or {}
P(f"## 3. 中央（真ん中の区画）の要求と実投球（欄「配球の監査：中央・12カウント」。{C.get('y')}年・絞り込み {json.dumps(C.get('f'), ensure_ascii=False)}）\n")
for k, nm in (('team', '守備球団別'), ('c', '捕手別'), ('p', '投手別')):
    c = C.get(k)
    if not c or 'err' in (c or {}): P(f"- {nm}：書き出せなかった\n"); continue
    P(f"### 分け方：{nm}（全 {c['total']}行。形成中＝要求の球が {c['min']}球に届かない行）\n")
    P(f"- 全体：球数 {c['all']['n']:,}・要求が中央 {cell(c['all']['req'])}・実投球が中央 {cell(c['all']['actual'])}\n")
    P("| 行 | 球数 | 要求が中央 | 実投球が中央 | 中央以外の要求→中央へ | 中央の要求→中央を外れた | 3ボールになった打席→四球 | 形成中 |"); P("|---|---|---|---|---|---|---|---|")
    for r in c['rows']: P(f"| {esc(r['who'])} | {r['n']:,} | {cell(r['req'])} | {cell(r['actual'])} | {cell(r['offToCenter'])} | {cell(r['centerMissed'])} | {cell(r['threeBallWalk'])} | {'形成中' if r['forming'] else ''} |")
    P('')
T = D.get('dict') or {}
P("## 4. 理由の辞書（欄「配球の監査：理由の辞書と文面の反復」）\n")
if 'err' in T: P(f"- 書き出せなかった：{T['err']}")
else:
    P(f"- 規則 {T['rules']}・文面 {T['templates']}。今季に使われた規則 {T['firedRules']}／{T['rules']}・文面 {T['firedTemplates']}／{T['templates']}。今季の使用：全球団の公式戦 {T['games']:,}試合・理由 {T['uses']:,}件。\n")
    P("| よく使われた規則（辞書の最初の文面） | 回数 |"); P("|---|---|")
    for t in T['top']: P(f"| {esc(t['rule'])} | {t['n']:,} |")
    P(f"\n### まだ使われていない規則（{len(T['unfired'])}件）\n"); P("| 規則（辞書の最初の文面） | 使う段階 |"); P("|---|---|")
    for u in T['unfired']: P(f"| {esc(u['rule'])} | {u['phase']} |")
open(sys.argv[3], 'w', encoding='utf-8').write('\n'.join(o) + '\n'); print('書いた', sys.argv[3], len(o), '行')
