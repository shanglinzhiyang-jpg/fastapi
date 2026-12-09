# O.・R. の下書きに審査（review_OR.tsv）の指摘を入れる（R. の文面だけ。O. の意味は門の版3〔D25 の8〕で take2_zone 以外が落ちる）。
# drop と f（言いかえだけ・ほかの文面と同じ事実）は消す。a（言いすぎ）・b（この球のあとの計画に読める）・d（規則に無い比べ）・e（不自然）は書きなおす。
# 前の球の事実を言う書きなおしは、記録の原子（prevOuter・prevLow）を文面の requires に入れる。消した行・書きなおした行は 辞書/下書き2/審査_OR_適用.tsv に残す。
import os
P = '/home/user/fastapi/deliveries/CI4/PRG2/辞書/下書き2'
DROP = {'R.slider_to_fast/21', 'R.fast_to_fork/21', 'R.curve_to_fast/21', 'R.change_to_break/21', 'R.fork_to_fast/21', 'R.react_foul_pull/21',
        'R.react_foul_oppo/21', 'R.whiff_repeat/23',                                  # 審査 drop
        'R.count_32_foul_escape/21', 'R.count_00_take_prior/23',                      # f：ほかの文面・規則の文とちがう事実が無い
        'R.setup_slow/24'}                                                            # a・d：直すと requires の behind を言えなくなる
NEW = {   # variantId: (text, requires)
    'R.inside_to_outside/21': ('追い込んだ場面。内角を意識させたあとなので、今度は外角で打者の打点をずらす。', 'two'),
    'R.outside_to_inside/21': ('追い込んだ場面。前の球は外角だったので、ここは内角へ攻めを切り替える。', 'two,prevOuter'),
    'R.outside_to_inside/22': ('{count}。外角を投げた次の球なので、内角に投げて配球を切り替える。', 'prevOuter'),
    'R.outside_to_inside/23': ('走者{runners}の場面。直前に外角を投げているので、内角へ切り替える。', 'prevOuter'),
    'R.outside_to_inside/25': ('内角へ切り替えます。{outs}の場面で、前の球が外角だったためです。', 'prevOuter'),
    'R.seq_same_pitch_new_height/24': ('前の球が低めに来た。同じ球種の{pitch}を、今度は別の高さに要求して打者の目線を動かす。', 'prevLow'),
    'R.command_good/25': ('初球はゾーンのぎりぎりを攻める。きょうの投手は狙ったところへ投げられていると推定した。', 'first'),
    'R.setup_cancel/23': ('{count}。予定していた組み立てを続けられなくなったので、決め球にする球を選び直す。', ''),
    'R.setup_cancel/24': ('決め球の候補を見直す。追い込んではいるが、予定していた組み立てがここで途切れた。', 'two'),
    'R.best_matchup/24': ('この打者への初球に{pitch}を使います。打者との相性で有効と推定される球を優先しました。', 'first'),
    'R.react_foul_oppo/22': ('追い込んだ場面。流したファウルに打点の遅れが見えるため、打点を合わせにくい{pitch}を使う。', 'two'),
    'R.read_break/21': ('追い込んだ場面。変化球を待たれている可能性に備え、ここは直球で勝負する。', 'two'),
    'R.best_command/23': ('狙ったところへ投げ切ることを重んじます。ボール先行のカウントで、{pitch}の制球が安定しているためです。', 'behind'),
    'R.change_to_break/22': ('追い込んだ場面。緩い球を見せたあとなので、変化球の{pitch}で勝負する。', 'two'),
    'R.change_to_break/23': ('{count}。緩い球を見せたので、ここは変化球の{pitch}を使って目先を変える。', ''),
}
log = []
vp = os.path.join(P, 'OR', '文面_OR.tsv')
V = [ln.rstrip('\n').split('\t') for ln in open(vp, encoding='utf-8') if ln.strip()]
h = V[0]; ti = h.index('text'); ri = h.index('requires'); out = [h]; seen = set()
for r in V[1:]:
    while len(r) < len(h): r.append('')
    if r[0] in DROP: log.append(['消した', r[0], r[ti]]); seen.add(r[0]); continue
    if r[0] in NEW:
        t, q = NEW[r[0]]; log.append(['書きなおした', r[0], f'{r[ti]}〔{r[ri]}〕 → {t}〔{q}〕']); r[ti] = t; r[ri] = q; seen.add(r[0])
    out.append(r)
miss = (DROP | set(NEW)) - seen
assert not miss, miss
open(vp, 'w', encoding='utf-8').write(''.join('\t'.join(r) + '\n' for r in out))
with open(os.path.join(P, '審査_OR_適用.tsv'), 'w', encoding='utf-8') as f:
    f.write('操作\tvariantId\t中身\n' + ''.join('\t'.join(x) + '\n' for x in log))
import collections; print('APPLY_OR_OK', dict(collections.Counter(x[0] for x in log)))
