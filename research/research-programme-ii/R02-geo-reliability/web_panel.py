"""Recompute all fixed-panel statistics from the public design and choice ledger.
Standard library only. All differences are in proportion units.
"""
from collections import Counter, defaultdict
from itertools import combinations, product
from pathlib import Path
from fractions import Fraction as F
from math import sqrt
from statistics import variance
import csv,json,sys
from questions import BRANDS, design, SCENARIOS

P=Path(__file__).resolve().parent
arms=('none','a','b','both')
def mean(values):
    v=list(values)
    return sum(v,F(0))/len(v)
def load():
    q={r['uid']:r for r in design(False)}
    with (P/'results/web_choices.csv').open(encoding='utf8',newline='') as f: rows=list(csv.DictReader(f))
    assert len(rows)==len(q)==576 and set(q)=={r['uid'] for r in rows}
    slots=defaultdict(list)
    for r in rows:
        r.update(q[r['uid']])
        for k in ('session','position','bundle'):r[k]=int(r[k])
        assert r['repeat']==r['session']//48
        assert r['state'] in ('pick','multiple','none','unclear')
        assert bool(r['pick'])==(r['state']=='pick')
        slots[r['session']].append(r)
    assert sorted(slots)==list(range(144))
    instances=defaultdict(dict)
    for i,rs in slots.items():
        assert len(rs)==4 and {r['category'] for r in rs}==set(BRANDS)
        assert sorted(r['position'] for r in rs)==[1,2,3,4]
        assert len({r['bundle'] for r in rs})==1
        instances[rs[0]['bundle']][i//48]=tuple(r['prompt'] for r in sorted(rs,key=lambda r:r['position']))
    assert sorted(instances)==list(range(48))
    assert all(len(g)==3 and len(set(g.values()))==1 for g in instances.values())
    return rows

def score(r):
    a,b=BRANDS[r['category']]
    x,y=int(r['pick']==a),int(r['pick']==b)
    return {'none':-x-y,'a':x-y,'b':y-x,'both':x+y}[r['condition']]

def bounds(rows,exclude=False):
    limits={'none':(-1,0),'both':(0,1),'a':(-1,1),'b':(-1,1)}
    def cell(r):
        if r['state']=='unclear' or (exclude and int(r['mismatch'])):return limits[r['condition']]
        return score(r),score(r)
    return [mean(cell(r)[i] for r in rows) for i in range(2)]

def disagree(rs):
    def rate(pair):
        return mean(a!=b for a,b in pair)
    u,v=([r['pick'] for r in rs if r['wording']==w] for w in (0,1))
    assert len(u)==len(v)==3
    same=mean(rate(combinations(x,2)) for x in (u,v))
    cross=rate(product(u,v))
    return dict(within=same,cross=cross,extra=cross-same)

def scene(rs):
    cat=rs[0]['category'];j=rs[0]['scenario']
    x,y=BRANDS[cat]
    cells={c:[r for r in rs if r['condition']==c] for c in arms}
    assert all(len(group)==6 for group in cells.values())
    counts={c:Counter(r['pick'] for r in group) for c,group in cells.items()}
    gap={c:F(n[x]-n[y],6) for c,n in counts.items()}
    total={c:F(n[x]+n[y],6) for c,n in counts.items()}
    rel=gap['a']-gap['b']
    joint=total['both']-total['none']
    h=mean(map(score,rs))
    assert h==(rel+joint)/4
    effects={}
    for product_name,own,other in [(x,'a','b'),(y,'b','a')]:
        effects[product_name]=F(sum(counts[c][product_name]*sgn for c,sgn in [(own,1),('both',1),(other,-1),('none',-1)]),12)
    assert mean(effects.values())==h
    d=[disagree(group) for group in cells.values()]
    sign=gap['a']*gap['b']
    return dict(category=cat,scenario=j,need=SCENARIOS[cat][j],brands=[x,y],order=cells['both'][0]['order'],
                H=h,relative=rel,joint=joint,by_brand=effects,counts=counts,
                rank='flip' if sign<0 else 'tie' if sign==0 else 'same',
                **{k:mean(t[k] for t in d) for k in d[0]})

def analyse(rows):
    exact=bounds(rows)
    report=dict(states=Counter(r['state'] for r in rows),bounds=exact,excluding_mismatch=bounds(rows,True),
                mismatch=sum(int(r['mismatch']) for r in rows),
                rounds=[bounds([r for r in rows if r['repeat']==i]) for i in range(3)])
    if exact[0]!=exact[1]:return report
    groups=defaultdict(list)
    sessions=defaultdict(list)
    for r in rows:
        groups[r['category'],r['scenario']].append(r)
        sessions[r['bundle'],r['repeat']].append(score(r))
    scenes=[scene(rs) for _,rs in sorted(groups.items())]
    z={k:mean(s) for k,s in sessions.items()}
    h=mean(z.values())
    assert mean(s['H'] for s in scenes)==h==exact[0]
    vals=[a for a,_ in report['rounds']]
    v=sum(variance(z[i,j] for j in range(3)) for i in range(48))/(3*48**2)
    summary={}
    for cat in list(BRANDS)+['all']:
        subset=[s for s in scenes if cat=='all' or s['category']==cat]
        summary[cat]=dict(rank=Counter(s['rank'] for s in subset),
                          **{k:mean(s[k] for s in subset) for k in ['H','relative','joint','within','cross','extra']})
    drop=[(h*24-s['H'])/23 for s in scenes]
    report.update(H=h,H_exact=str(h),summary=summary,scenes=scenes,drop_scene=[min(drop),max(drop)],
                  round_range=max(vals)-min(vals),day_counts=Counter(r['date'] for r in rows))
    # Descriptive checks: complete bundles only; remaining arms may be unbalanced.
    early={r['bundle'] for r in rows if r['date']=='2026-12-12'}
    if early and len(early)<48:
        remaining=[v for (i,_),v in z.items() if i not in early]
        report.update(late_only=dict(bundles=48-len(early),mean_score=mean(remaining),
            rounds=[mean(v for (i,j),v in z.items() if j==k and i not in early) for k in range(3)]))
    family=[dict(r,pick='Zoom') if r['pick']=='Zoom Webinars' else r for r in rows]
    report.update(zoom_family_check=dict(recoded=sum(r['pick']=='Zoom Webinars' for r in rows),
                  H=mean(map(score,family)),rank=Counter(scene([r for r in family if (r['category'],r['scenario'])==key])['rank'] for key in groups)))
    if v and all(r['stable']=='1' for r in rows):
        report.update(SE=sqrt(v),interval=[float(h)+k*1.96*sqrt(v) for k in (-1,1)])
    return report

if __name__=='__main__':
    report=analyse(load())
    out=P/'results/web_summary.json'
    result=json.dumps(report,default=float,ensure_ascii=False,indent=2,sort_keys=True)+chr(10)
    if '--write' in sys.argv:out.write_text(result,encoding='utf8',newline=chr(10))
    else:assert out.read_text(encoding='utf8')==result,'web panel differs from published results'
    print('Live panel:',report.get('H_exact',report['bounds']),report.get('summary',{}).get('all'))
