S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; W=$S/work/s3
python3 - "$W" <<'PY'
import sys,re
W=sys.argv[1]
r=open(W+'/S3_REPORT_results.md',encoding='utf-8').read()
st=open(W+'/S3_REPORT_static.md',encoding='utf-8').read()
s31=open(W+'/S3_REPORT_s31.md',encoding='utf-8').read()
s12=open(W+'/S3_REPORT_s12.md',encoding='utf-8').read()
i3=r.index('## 3. 試験の結果')
head, sec3 = r[:i3], r[i3:]
i4=st.index('## 4. ')
sec2, rest = st[:i4], st[i4:]
out=head+sec2+'\n'+sec3+'\n'+rest+'\n'+s31+'\n'+s12
open(W+'/S3_REPORT.md','w',encoding='utf-8').write(out)
print('wrote', len(out), 'placeholders', len(re.findall(r'__S31_[0-9A-Z_]+v?__', out)))
PY
