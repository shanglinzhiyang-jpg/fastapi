# CI4 第2段.2b-7：審査 B7-T7 に渡す engine.js の抜き書きを作る（計画 §1 の V。§0 の D1〜D16 が使う行を全部ふくむ範囲）。
# python3 -I excerpt_b7.py <engine.js> <out.txt>。行番号は headless161（＝headless163・headless159）の engine.js の物。書いた時刻はファイルの保存の時刻を見ること。
import sys
R = [  # (始め, 終わり, 何のための範囲か)
 (836, 856, 'D15 AI_DEFAULT・AI_ALLOWED・resolveGameOptions・finalStart（g.final の flags）'),
 (1563, 1600, 'D12 finalEligible・finalRank（予算の条件をふくむ）'),
 (1640, 1712, 'D6・D8・D12 finalNegotiate（1648〜1653 の refused の枝）・reason と agreement（1684・1685）・exception（1692）・forced の式（1706）'),
 (1736, 1745, 'D1・D15 finalCommit の行を作る所'),
 (2310, 2316, 'D15 duel の flags（c=counterLead===2）'),
 (2478, 2500, 'D6・D8 duelNegotiate の override（2484・2495・2497）'),
 (2835, 2900, 'D6・D8・D12・D15 leadOptions（2843・2855）・leadNegotiate（2865・2873）・leadDecision（2876〜。rank と audit）'),
 (3150, 3165, 'D2・D9・D16 leadPolicy'),
 (3468, 3530, 'D2・D6・D14・D16 leadAtBat・preview・3508 の経路・敬遠と手動の球（3509〜3516）・side（3499〜3502）'),
 (3700, 3725, 'D16 intentionalWalk（敬遠の命令は一塁が空いているときだけ）'),
 (11855, 11865, 'D3 手動の操作の policy.manual'),
 (45230, 45245, 'D9・D16 lvCmdFor'),
 (46765, 46772, 'ブラウザの配球サインの set(z)（1つ目）'),
 (47468, 47473, 'ブラウザの配球サインの set(z)（2つ目）'),
 (109532, 109542, 'D7 本体のモジュールの注（109538）'),
 (110168, 110178, 'D7 本体A-4 の注（110173）'),
]
L = open(sys.argv[1], encoding='utf-8').read().split('\n')
out = ['# headless163 の engine.js（headless161・headless159 と同じ物）の抜き書き。行番号つき。範囲は excerpt_b7.py の R。', '']
for a, b, why in R:
    out.append(f'==== {a}〜{b} 行：{why}')
    for i in range(a, min(b, len(L)) + 1): out.append(f'{i}: {L[i-1]}')
    out.append('')
open(sys.argv[2], 'w', encoding='utf-8').write('\n'.join(out)); print('EXCERPT_OK', len(R), 'ranges', sum(min(b, len(L)) - a + 1 for a, b, _ in R), 'lines')
