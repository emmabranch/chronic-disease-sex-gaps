"""Deep dive analyses for the website (Deep dive page).

Reads assets/data/gap_data.json (made by 03_build_site_data.py) and writes
assets/data/deep_dive.json with, for 2024-25 unless stated:
  rd:    female to male ratio and rate difference, Canada
  meta:  DerSimonian-Laird random-effects pooling of the 13 provincial and
         territorial log ratios, with tau, I-squared and a prediction interval
  trend: weighted least squares of the Canada log ratio on year (error scaled to
         the residual spread), as an average annual percent change
Rows flagged suppressed, not reported or not available are left out.
"""
import json, math
from pathlib import Path
from collections import defaultdict
import numpy as np
from scipy import stats

ROOT = Path(__file__).resolve().parents[1]
D = json.load(open(ROOT / "assets" / "data" / "gap_data.json"))
OUT = ROOT / "assets" / "data" / "deep_dive.json"
rows=D['overall']
# index: (c,m,pt,y)->{sex:(r,lo,hi,rel)}
I=defaultdict(dict)
for c,m,pt,sx,y,r,lo,hi,rel in rows:
    if r is None or rel is None or rel>1 or r<=0 or lo is None or hi is None or lo<=0: continue
    I[(c,m,pt,y)][sx]=(r,lo,hi,rel)
conds=sorted(set(k[0] for k in I))
def lr(c,m,pt,y):
    o=I.get((c,m,pt,y));
    if not o or 0 not in o or 1 not in o: return None
    F,M=o[0],o[1]
    seF=(math.log(F[2])-math.log(F[1]))/3.92; seM=(math.log(M[2])-math.log(M[1]))/3.92
    v=seF**2+seM**2
    if v<=0:
        # interval rounded to zero width: use rounding (half of 0.01) as a floor
        v=(0.005/F[0])**2/3+(0.005/M[0])**2/3
    return math.log(F[0]/M[0]), v, F, M
PROV=["NL","PE","NS","NB","QC","ON","MB","SK","AB","BC","YT","NT","NU"]
Y=2024
out={'rd':[],'meta':[],'trend':[]}
for c in conds:
    # 1 rate difference, Canada, prevalence (%) -> per 100,000 ; incidence already per 100k
    for m,mult in ((1,1000),(3,1)):
        x=lr(c,m,'CA',Y)
        if not x: continue
        y,v,F,M=x
        rd=(F[0]-M[0])*mult; se=math.sqrt(((F[2]-F[1])/3.92)**2+((M[2]-M[1])/3.92)**2)*mult
        out['rd'].append(dict(c=c,m=m,ratio=math.exp(y),rlo=math.exp(y-1.96*math.sqrt(v)),rhi=math.exp(y+1.96*math.sqrt(v)),rd=rd,mult=mult,rdlo=rd-1.96*se,rdhi=rd+1.96*se,f=F[0]*mult,mm=M[0]*mult))
    # 2 meta-analysis across provinces, prevalence 2024
    for m in (1,3):
        ys=[];vs=[];pts=[]
        for pt in PROV:
            x=lr(c,m,pt,Y)
            if x: ys.append(x[0]);vs.append(x[1]);pts.append(pt)
        k=len(ys)
        if k<5: continue
        ys=np.array(ys);vs=np.array(vs);w=1/vs
        mu_fe=(w*ys).sum()/w.sum(); Q=(w*(ys-mu_fe)**2).sum(); df=k-1
        C=w.sum()-(w**2).sum()/w.sum(); tau2=max(0,(Q-df)/C)
        wr=1/(vs+tau2); mu=(wr*ys).sum()/wr.sum(); se=math.sqrt(1/wr.sum())
        I2=max(0,(Q-df)/Q)*100 if Q>0 else 0
        t=stats.t.ppf(.975,k-2); pi=math.sqrt(tau2+se**2)*t
        out['meta'].append(dict(c=c,m=m,k=k,pooled=math.exp(mu),lo=math.exp(mu-1.96*se),hi=math.exp(mu+1.96*se),pilo=math.exp(mu-pi),pihi=math.exp(mu+pi),I2=I2,tau2=tau2,taupct=(math.exp(math.sqrt(tau2))-1)*100,Q=Q,p=float(1-stats.chi2.cdf(Q,df)),prov={p_:round(math.exp(y_),3) for p_,y_ in zip(pts,ys)}))
    # 3 trend, Canada, weighted log-linear
    for m in (1,3):
        yrs=[];ys=[];vs=[]
        for y in range(2000,2025):
            x=lr(c,m,'CA',y)
            if x: yrs.append(y);ys.append(x[0]);vs.append(x[1])
        if len(yrs)<8: continue
        X=np.array(yrs)-2000;yv=np.array(ys);w=1/np.array(vs)
        Xm=np.column_stack([np.ones_like(X),X]);W=np.diag(w)
        beta=np.linalg.solve(Xm.T@W@Xm,Xm.T@W@yv)
        res=yv-Xm@beta; n=len(yv); s2=(w*res**2).sum()/(n-2)   # scale for overdispersion
        cov=np.linalg.inv(Xm.T@W@Xm)*s2; seb=math.sqrt(cov[1,1]); tq=stats.t.ppf(.975,n-2)
        b=beta[1]
        first=math.exp(beta[0]+beta[1]*(yrs[0]-2000)); last=math.exp(beta[0]+beta[1]*(yrs[-1]-2000))
        apc=(math.exp(b)-1)*100; alo=(math.exp(b-tq*seb)-1)*100; ahi=(math.exp(b+tq*seb)-1)*100
        sig=alo>0 or ahi<0
        # direction relative to 1
        if not sig: verdict="no clear change"
        elif (first>1)!=(last>1) and abs(math.log(first))>math.log(1.05) and abs(math.log(last))>math.log(1.05): verdict="flipped"
        else:
            toward = (last>=1 and b<0) or (last<1 and b>0)
            verdict="narrowing" if toward else "widening"
        out['trend'].append(dict(c=c,m=m,y0=yrs[0],y1=yrs[-1],r0=first,r1=last,apc=apc,lo=alo,hi=ahi,verdict=verdict,n=n))
def r4(o):
    if isinstance(o,float): return float(f"{o:.6g}")
    if isinstance(o,dict): return {k:r4(v) for k,v in o.items()}
    if isinstance(o,list): return [r4(v) for v in o]
    return o
OUT.write_text(json.dumps(r4(out), separators=(",", ":")))
print(f"Wrote {OUT}: {len(out['rd'])} rate differences, {len(out['meta'])} meta-analyses, {len(out['trend'])} trends")
