#!/bin/bash
# S3 の報告を組み立てる：結果（1・3章）＋変わらない文（2・4〜6章）＋S3.1（7章）＋S1・S2（8章）＋付録（自動の表）。
# <!--INCLUDE rep/xxx.md--> は work/s3/rep の自動の表に置きかえる。残った __…__（まだ結果の無い欄）の数を出す。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; W=$S/work/s3
python3 -I - "$W" <<'PY'
import sys,re
W=sys.argv[1]
rd=lambda f: open(W+'/'+f,encoding='utf-8').read()
r=rd('S3_REPORT_results.md'); st=rd('S3_REPORT_static.md'); s31=rd('S3_REPORT_s31.md'); s12=rd('S3_REPORT_s12.md')
r=re.sub(r'<!--INCLUDE (rep/[^ ]+\.md)-->', lambda m: rd(m.group(1)).replace('## 3.1 ', '### 3.1 ', 1), r)
i3=r.index('## 3. 試験の結果'); head, sec3 = r[:i3], r[i3:]
i4=st.index('## 4. '); sec2, rest = st[:i4], st[i4:]
app='\n## 付録 A. 結果の一覧（O57z3・headless146。自動で作った表）\n\n'+rd('rep/t_final.md').replace('## 3.0 ','### ',1)+'\n## 付録 B. 帰属と診断の結果の一覧\n\n'+rd('rep/t_attr.md').replace('## 3.0 ','### ',1)+'\n## 付録 C. S3.1 と補いの試験の結果の一覧（O57z4・headless147）\n\n'+rd('rep/t_s31.md').replace('## 3.0 ','### ',1)+'\n## 付録 D. そのほか\n\n'+rd('rep/t_misc.md').replace('## ','### ')
out=head+sec2+'\n'+sec3+'\n'+rest+'\n'+s31+'\n'+s12+app
open(W+'/S3_REPORT.md','w',encoding='utf-8').write(out)
ph=sorted(set(re.findall(r'__[A-Z0-9][A-Za-z0-9_]*__', out)))
print('wrote', len(out), 'placeholders', len(ph), ' '.join(ph))
PY
