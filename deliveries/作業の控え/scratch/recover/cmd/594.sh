kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='s3_browser.js'; s=open(p).read()
TAGF="const tagsOf = (B, e0) => B.errs.slice(e0).map(x => (/^(?:console|pageerror): (\\[[^\\]]+\\](?: [a-z]+)?)/.exec(x) || [null, '（印なし）'])[1]);\n"
s=s.replace("const variant = (j, f) =>", TAGF+"const variant = (j, f) =>",1)
s=s.replace("    let nF = 0, nFp = 0, nN = 0;\n    for (const q of pts1) {\n      await p.evaluate(j => window.__s3.open(j), ST[M]); const s0",
            "    let nF = 0, nFp = 0, nN = 0; const swal = {};\n    for (const q of pts1) {\n      const e0 = B.errs.length; await p.evaluate(j => window.__s3.open(j), ST[M]); const s0")
s=s.replace("""      } else { nN++;
        C(`B-4[${M}] 1日 K=${q.K}`, `毎日の処理 ${q.hook}（${q.day}日目）の途中のエラーをエンジンの中で受けとめて先へ進んだ（毎日の処理の外へ出ない）。取り消しは起きない。直す前の版と同じかは下の B-4 で比べる`, null, { threwAt: r.threwAt, day: [s0.day, s1.day], thrown: r.thrown, diffFromStart: d.length });
        (run.non = run.non || []).push({ K: q.K, s1: lite(s1), draws: r.draws }); }""",
"""      } else { nN++; const tg = tagsOf(B, e0).join(' ') || (r.threwAt ? '（記録なし＝黙って受けとめた）' : '（エラーを起こす前に1日が終わった）'); (swal['1日 ' + tg] = swal['1日 ' + tg] || []).push(q.K);
        if ((run.non || []).length < 6) (run.non = run.non || []).push({ K: q.K, s1: lite(s1), draws: r.draws, tag: tg }); }""")
s=s.replace("""    for (const q of ptsW) {
      await p.evaluate(j => window.__s3.open(j), ST[M]); const i0""","""    for (const q of ptsW) {
      const e0 = B.errs.length; await p.evaluate(j => window.__s3.open(j), ST[M]); const i0""")
s=s.replace("/処理のエラー/.test(msg) && /止まった/.test(r.said || '') ;","/処理のエラー/.test(msg) && /処理のエラーで止めた/.test(r.said || '');")
s=s.replace("""      } else { nN++; C(`B-4[${M}] 1週間 K=${q.K}`, `${q.hook} の途中のエラーをエンジンの中で受けとめて先へ進んだ`, null, { threwAt: r.threwAt, said: r.said, thrown: r.thrown }); (run.nonW = run.nonW || []).push({ K: q.K, s1: lite(s1), draws: r.draws }); }""",
"""      } else { nN++; const tg = tagsOf(B, e0).join(' ') || (r.threwAt ? '（記録なし＝黙って受けとめた）' : '（エラーを起こす前に終わった）'); (swal['1週間 ' + tg] = swal['1週間 ' + tg] || []).push(q.K); if ((run.nonW || []).length < 4) (run.nonW = run.nonW || []).push({ K: q.K, s1: lite(s1), draws: r.draws, tag: tg }); }""")
s=s.replace("""    run.pts = { day: pts1.length, week: ptsW.length, fatal: nF, fatalPass: nFp, non: nN };""","""    run.pts = { day: pts1.length, week: ptsW.length, fatal: nF, fatalPass: nFp, non: nN }; run.swallowed = Object.fromEntries(Object.entries(swal).map(([k, v]) => [k, { n: v.length, K: v.slice(0, 8) }]));
    C(`B-4[${M}] 受けとめた所`, 'エンジンの中で受けとめた点を、受けとめた処理の印ごとに数えた（毎日の処理の外へ出ないので、取り消しは起きない）', null, run.swallowed);""")
open(p,'w').write(s)
EOF
node --check s3_browser.js && echo OK; grep -c "tagsOf" s3_browser.js