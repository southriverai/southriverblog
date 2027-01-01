"""Makes data/spelling/: Jaap's own posts from data/jaap/ with only the typos fixed.

    python3 spelling.py

It takes a word over from the corrected posts in data/edited/ only if it looks like the one Jaap wrote.
Everything else Claude changed there, such as punctuation and rewritten sentences, is left out.
"""
import difflib,glob,os,re
W=re.compile(r"[A-Za-z]+(?:['’][A-Za-z]+)*")
tot=0
for p in sorted(glob.glob('data/jaap/*.md')):
    a=open(p).read(); b=open(p.replace('/jaap/','/edited/')).read()
    A=list(W.finditer(a)); B=[m.group() for m in W.finditer(b)]
    la=[m.group().lower().replace('’',"'") for m in A]; lb=[x.lower().replace('’',"'") for x in B]
    out=[];subs=[]
    for op,i,j,k,l in difflib.SequenceMatcher(None,la,lb,autojunk=False).get_opcodes():
        if op=='replace' and j-i==l-k and j-i<=3:
            for x,y in zip(range(i,j),range(k,l)):
                if difflib.SequenceMatcher(None,la[x],lb[y]).ratio()>=.6 and la[x]!=lb[y]:
                    n=B[y]; o=A[x].group()
                    if o[0].isupper() and not n[0].isupper(): n=n[0].upper()+n[1:]
                    subs.append((A[x].span(),n,o))
        elif op=='replace' and (j-i,l-k) in((1,2),(2,1)) and ''.join(la[i:j])==''.join(lb[k:l]) and re.fullmatch(r'[\w\s’\x27]+',a[A[i].start():A[j-1].end()]):
            subs.append(((A[i].start(),A[j-1].end()),' '.join(B[k:l]),a[A[i].start():A[j-1].end()]))
    t=a
    for (s,e),n,o in reversed(subs): t=t[:s]+n+t[e:]
    open('data/spelling/'+os.path.basename(p),'w').write(t); tot+=len(subs)
    print(os.path.basename(p)[:30],len(subs),'; '.join(f'{o}>{n}' for _,n,o in subs))
print(tot)
