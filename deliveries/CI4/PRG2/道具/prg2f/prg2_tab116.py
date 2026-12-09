# PRG-2.4（O57zh4g）の報告の表（P5・P6・strict の中央）を h*.json・prg2_judge3.json・center116.json から作る（読むだけ）
import json, sys, os
H, OUT = sys.argv[1], sys.argv[2]
J = {r['id']: r for r in json.load(open(os.path.join(H, 'prg2_judge3.json'), encoding='utf-8'))['results']}
C = json.load(open(os.path.join(H, 'center116.json'), encoding='utf-8'))
f = lambda n: '{:,}'.format(n)
fr = lambda p: '%d/%s' % (p[1], f(p[0]))
L = []
L.append('| 季節 | 設定 | 年・種 | 試合（記録の取れない） | 行 | 理由 | e 高さ | eSide 横 | f 合意の語 | g2 2 ストライク | gFork | hZ | hT | hS | hD | hF | hW | **p1** | **p2** | **p3** | **p4** | **p5** | skip |')
L.append('|' + '---|' * 23)
ss = J['P5']['info']['seasons']
for i in range(1, 9):
    h = 'h%d' % i; s = ss[h]; p = s['p5（D42）']
    L.append('| %s | %s | %d・%d | %d（%d） | %s | %s | %s |' % (h, s['mode'], s['year'], s['seed'], s['games'], s['lost'], f(s['rows']), f(s['reasons']),
        ' | '.join(fr(p[k]) for k in ('e', 'eSide', 'f', 'g2', 'gFork', 'hZ', 'hT', 'hS', 'hD', 'hF', 'hW', 'p1', 'p2', 'p3', 'p4', 'p5'))) + ' %d |' % p['skip'])
L.append('')
L.append('| 季節 | 設定 | 数えた理由 | PRG2 の文（完全一致） | 1035 の文（同じ窓） | 近い文（PRG2／1035。文字の近さ） |')
L.append('|---|---|---|---|---|---|')
ps = J['P6']['info']['perSeason']
for i in range(1, 9):
    h = 'h%d' % i; s = ps[h]
    L.append('| %s | %s | %s | %.3f%% | %.3f%% | %.3f%%／%.3f%% |' % (h, ss[h]['mode'], f(s['n']), s['exactPrg2'] * 100, s['exactOrig'] * 100, s['nearPrg2_text'] * 100, s['nearOrig_text'] * 100))
L.append('')
cols = ['h1', 'h3', 'h5', 'h7']
def row(name, fn): L.append('| %s | %s |' % (name, ' | '.join(fn(h) for h in cols)))
L.append('| | ' + ' | '.join('%s（%d・種 %d）' % (h, C[h]['year'], C[h]['seed']) for h in cols) + ' |')
L.append('|---|' + '---|' * 4)
pc = lambda k, n: '%s／%s（%.3f%%）' % (f(k), f(n), (k / n * 100) if n else 0)
row('(1) 判断：例外でない行で、要求か合意が区画 4／例外でない行', lambda h: pc(C[h]['nonExcZone4'], C[h]['nonExcRows']))
row('(1) **自動の中央要求**：自動の行で要求が区画 4／自動の行', lambda h: '**' + pc(C[h]['gz'].get('autoReqZone4', 0), C[h]['gz']['autoRows']) + '**')
row('(1) **自動の中央合意**：自動の行で合意が区画 4／自動の行', lambda h: '**' + pc(C[h]['gz'].get('autoAgZone4', 0), C[h]['gz']['autoRows']) + '**')
row('(1) 理由の文：要求の段の文が「ど真ん中」を要求したと書いた／要求の段の文のある自動の行', lambda h: '%s／%s' % (f(C[h]['gz'].get('autoReqDoMannaka', 0)), f(C[h]['gz']['autoReqTextRows'])))
row('(1) 理由の文：合意の段の文が「ど真ん中」で合意したと書いた／合意の段の文のある自動の行', lambda h: '%s／%s' % (f(C[h]['gz'].get('autoAgDoMannaka', 0)), f(C[h]['gz']['autoAgTextRows'])))
row('(1) 別集計：作戦の行（forced）／そのうち要求か合意が区画 4', lambda h: '%s／%s' % (f(C[h]['gz']['forcedRows']), f(C[h]['gz'].get('forcedZone4', 0))))
row('(1) 別集計：例外の行（申告敬遠・手動。区画は数えない）', lambda h: f(C[h]['excRows']))
for h in cols:
    hj = json.load(open(os.path.join(H, h + '.json'), encoding='utf-8')); C[h]['cs'] = hj['centerStats']['all']; C[h]['fp'] = hj['fp']['save']
row('(2) リーグ全体：要求（1035 の第 1 候補）が区画 4／申告敬遠を除く球', lambda h: '%s／%s（%.3f%%。95%% の上限 %.4f%%）' % (f(C[h]['cs']['req']['k']), f(C[h]['cs']['req']['n']), C[h]['cs']['req']['rate'] * 100, C[h]['cs']['req']['ci'][1] * 100))
row('(2) 別集計：**実際の中央の失投**（要求は区画 4 でないのに実投球が区画 4）／同じ球', lambda h: '%s／%s（%.3f%%）' % (f(C[h]['cs']['offToCenter']['k']), f(C[h]['cs']['offToCenter']['n']), C[h]['cs']['offToCenter']['rate'] * 100))
row('(2) 別集計：除いた申告敬遠の球', lambda h: f(C[h]['cs']['ibb']))
row('指紋（セーブ）', lambda h: '`%s`' % C[h]['fp'])
open(OUT, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('TAB116 OK', len(L))
