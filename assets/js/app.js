/* Tipping the Scales: interactive charts for the website.
   Data: assets/data/gap_data.json (scripts/03_build_site_data.py) and
   assets/data/deep_dive.json (scripts/04_deep_dive.py). */
(async function(){
const BASE=(document.currentScript&&document.currentScript.src||[...document.scripts].map(s=>s.src).find(s=>/app\.js/.test(s))||"").replace(/assets\/js\/app\.js.*$/,"");
const getJSON=f=>fetch(BASE+"assets/data/"+f).then(r=>r.json());

const PAGE=(document.querySelector("[data-page]")||{dataset:{page:"home"}}).dataset.page;

const D=await getJSON("gap_data.json");
const NAMES={CA:"Canada",NL:"Newfoundland and Labrador",PE:"Prince Edward Island",NS:"Nova Scotia",NB:"New Brunswick",QC:"Quebec",ON:"Ontario",MB:"Manitoba",SK:"Saskatchewan",AB:"Alberta",BC:"British Columbia",YT:"Yukon",NT:"Northwest Territories",NU:"Nunavut"};
const PTS=["BC","AB","SK","MB","ON","QC","NB","NS","PE","NL","YT","NT","NU","CA"];
const SHORT={1:"Diabetes",2:"Hypertension",5:"Schizophrenia",6:"Asthma",7:"COPD",8:"Ischemic heart disease",9:"Heart attack",11:"Heart failure",12:"Stroke",14:"Multiple sclerosis",15:"Parkinsonism",16:"Dementia",17:"Epilepsy",19:"Osteoporosis",25:"Osteoarthritis",26:"Gout",27:"Rheumatoid arthritis",28:"Juvenile arthritis",39:"2+ conditions",40:"3+ conditions",41:"Autism"};
const AGEORD=["1-19","10-19","16-34","20-34","35-49","40-49","50-64","65-79","80+"];
// index
const OV={},AG={};
for(const [c,m,pt,s,y,r,lo,hi,rel] of D.overall){if(r==null||rel>1)continue;((((OV[c]??={})[m]??={})[pt]??={})[y]??={})[s]=[r,lo,hi,rel];}
for(const [c,m,pt,s,y,a,r,lo,hi,rel] of D.age){if(r==null||rel>1)continue;(((((AG[c]??={})[m]??={})[pt]??={}).y=y),(((AG[c][m][pt].a??={})[a]??={})[s]=[r,lo,hi,rel]));}
const CONDS=Object.keys(SHORT).map(Number);
function ratio(F,M){if(!F||!M||F[0]<=0||M[0]<=0)return null;const se=x=>(Math.log(x[2])-Math.log(x[1]))/(2*1.96);const s=Math.sqrt(se(F)**2+se(M)**2);const r=F[0]/M[0];return{r,lo:r*Math.exp(-1.96*s),hi:r*Math.exp(1.96*s),caution:F[3]==1||M[3]==1,F,M};}
const get=(c,m,pt,y)=>{const o=OV[c]?.[m]?.[pt]?.[y];return o?ratio(o[0],o[1]):null};
// state
const S={pt:"BC",m:1,y:2024,sort:"gap",c:19};
try{const h=new URLSearchParams(location.hash.slice(1));if(h.get("pt")&&NAMES[h.get("pt")])S.pt=h.get("pt");if(h.get("m"))S.m=+h.get("m");if(h.get("y"))S.y=+h.get("y");if(h.get("c")&&SHORT[h.get("c")])S.c=+h.get("c");}catch(e){}
const $=id=>document.getElementById(id);
const unit=m=>m==1||m==2?"%":" per 100,000";
const fmt=v=>v>=100?v.toFixed(0):v>=10?v.toFixed(1):v.toFixed(2);
const tip=$("tip");
function showTip(e,html){tip.innerHTML=html;tip.style.display="block";const x=Math.min(e.clientX+14,innerWidth-300);tip.style.left=x+"px";tip.style.top=(e.clientY+14)+"px";}
function hideTip(){tip.style.display="none";}
function words(r){if(!r)return"";if(r.r>=1.05)return`${fmtx(r.r)} as often in females as in males`;if(r.r<=1/1.05)return`${fmtx(1/r.r)} as often in males as in females`;return"at about the same rate in females and males";}
function fmtx(v){return (v>=10?v.toFixed(0):v.toFixed(1))+"×";}
const LO=Math.log(0.2),HI=Math.log(5);
// controls
const sel=$("pt");if(sel){PTS.forEach(p=>{const o=document.createElement("option");o.value=p;o.textContent=NAMES[p];sel.appendChild(o)});
sel.onchange=()=>{S.pt=sel.value;draw()};
$("year").oninput=e=>{S.y=+e.target.value;draw()};
document.querySelectorAll("#measure button").forEach(b=>b.onclick=()=>{S.m=+b.dataset.m;draw()});
document.querySelectorAll("#sort button").forEach(b=>b.onclick=()=>{S.sort=b.dataset.s;draw()});
$("share").onclick=()=>{navigator.clipboard?.writeText(location.href).then(()=>{$("copied").textContent="Copied!";setTimeout(()=>$("copied").textContent="",2000)})};
}
function draw(){
 if(sel){sel.value=S.pt;$("year").value=S.y;$("yrout").textContent=S.y+"-"+String(S.y+1).slice(2);
 document.querySelectorAll("#measure button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.m==S.m));
 document.querySelectorAll("#sort button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.s==S.sort));
 if($("lg1"))$("lg1").textContent=NAMES[S.pt];
 history.replaceState(null,"","#pt="+S.pt+"&m="+S.m+"&y="+S.y+"&c="+S.c);}
 if($("dots"))drawDots();if($("hbg"))drawBarcode();if($("card"))drawCard();if($("heat"))drawHeat();if($("ageheat"))drawAge();if($("slope"))drawSlope();
}
function rows(){let R=CONDS.map(c=>({c,r:get(c,S.m,S.pt,S.y)})).filter(d=>d.r);if(S.sort=="gap")R.sort((a,b)=>b.r.r-a.r.r);else R.sort((a,b)=>SHORT[a.c].localeCompare(SHORT[b.c]));return R;}
function drawBarcode(){const R=CONDS.map(c=>({c,r:get(c,S.m,S.pt,S.y)})).filter(d=>d.r).map(d=>({...d,g:Math.abs(Math.log(d.r.r))})).sort((a,b)=>a.g-b.g);const mx=R.length?R[R.length-1].g:1;
 const h=$("hbg");h.innerHTML="";const a=[255,246,194],b=[35,64,255];R.forEach(d=>{const t=Math.pow(d.g/mx,0.8);const el=document.createElement("div");el.style.background=`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(",")})`;
  el.onmousemove=e=>showTip(e,`<b>${SHORT[d.c]} · ${NAMES[S.pt]}</b><br>Recorded ${words(d.r)}<br><span style="color:#FFE135">Click to open</span>`);el.onmouseleave=hideTip;el.onclick=()=>{S.c=d.c;draw()};h.appendChild(el)});
 $("hnote").textContent=`Background: one stripe per condition in ${NAMES[S.pt]}, ${S.y}-${String(S.y+1).slice(2)}, sorted by the size of the gap between females and males. The biggest gaps are on the right. Hover a stripe to see which.`;}
function drawDots(){
 const R=rows(),W=640,L=150,Rt=W-14,top=42,dy=24,H=top+dy*R.length+30;const svg=$("dots");svg.setAttribute("viewBox",`0 0 ${W} ${H}`);svg.style.width="100%";
 const X=v=>L+(Math.log(Math.min(5,Math.max(0.2,v)))-LO)/(HI-LO)*(Rt-L);let s="";
 [[0.2,"5×"],[0.5,"2×"],[1,"same"],[2,"2×"],[5,"5×"]].forEach(([t,l])=>{s+=`<line x1="${X(t)}" x2="${X(t)}" y1="${top-8}" y2="${H-22}" stroke="${t==1?"#111":"#E4DDCF"}" stroke-width="${t==1?2:1}"/><text x="${X(t)}" y="${H-8}" text-anchor="middle" font-size="10" font-family="Space Mono,monospace">${l}</text>`});
 s+=`<text x="${X(0.45)}" y="${top-16}" text-anchor="middle" font-size="11" font-weight="700">← more in males</text><text x="${X(2.2)}" y="${top-16}" text-anchor="middle" font-size="11" font-weight="700">more in females →</text>`;
 R.forEach((d,i)=>{const y=top+i*dy+10;let g=`<g class="row${d.c==S.c?" sel":""}" data-c="${d.c}" tabindex="0" role="button" aria-label="${SHORT[d.c]}: ${NAMES[S.pt]} recorded ${words(d.r)}"><rect class="rowbg" x="0" y="${y-11}" width="${W}" height="${dy}" fill="transparent"/><text x="${L-10}" y="${y+4}" text-anchor="end" font-size="12" font-weight="${d.c==S.c?800:500}">${SHORT[d.c]}</text>`;
  PTS.filter(p=>p!=S.pt&&p!="CA").forEach(p=>{const o=get(d.c,S.m,p,S.y);if(o)g+=`<circle cx="${X(o.r)}" cy="${y}" r="3.6" fill="#C9C1B3" data-p="${p}"/>`});
  if(S.pt!="CA"){const ca=get(d.c,S.m,"CA",S.y);if(ca)g+=`<line x1="${X(ca.r)}" x2="${X(ca.r)}" y1="${y-8}" y2="${y+8}" stroke="#111" stroke-width="2.6"/>`;}
  g+=`<line x1="${X(d.r.lo)}" x2="${X(d.r.hi)}" y1="${y}" y2="${y}" stroke="#2340FF" stroke-width="2"/>`;
  g+=`<circle cx="${X(d.r.r)}" cy="${y}" r="6.5" fill="${d.r.caution?"#fff":"#2340FF"}" stroke="#111" stroke-width="1.6" data-p="${S.pt}"/></g>`;s+=g;});
/* gem marker removed */
 svg.innerHTML=s;wireMk(svg);
 svg.querySelectorAll(".row").forEach(el=>{const c=+el.dataset.c;el.onclick=()=>{S.c=c;draw()};el.onkeydown=e=>{if(e.key=="Enter"||e.key==" "){e.preventDefault();S.c=c;draw()}};
  el.onmousemove=e=>{const p=e.target.dataset?.p||S.pt;const o=get(c,S.m,p,S.y);if(!o)return;const u=unit(S.m);
   showTip(e,`<b>${SHORT[c]} · ${NAMES[p]}</b><br>Females: ${fmt(o.F[0])}${u} (${fmt(o.F[1])} to ${fmt(o.F[2])})<br>Males: ${fmt(o.M[0])}${u} (${fmt(o.M[1])} to ${fmt(o.M[2])})<br>Recorded ${words(o)}<br><span style="color:#FFE135">Ratio ${o.r.toFixed(2)} (95% CI ${o.lo.toFixed(2)} to ${o.hi.toFixed(2)})</span>${o.caution?"<br>Interpret with caution: small numbers":""}`)};el.onmouseleave=hideTip;});
}
function lineChart(c){const W=420,H=190,L=40,T=14,B=26,R=10;const yrs=[];for(let y=2000;y<=2024;y++)yrs.push(y);
 const A=yrs.map(y=>({y,r:get(c,S.m,S.pt,y)})).filter(d=>d.r),C=yrs.map(y=>({y,r:get(c,S.m,"CA",y)})).filter(d=>d.r);const all=[...A,...C].flatMap(d=>[d.r.lo,d.r.hi,d.r.r]).concat([1]);
 let lo=Math.log(Math.min(...all)*0.9),hi=Math.log(Math.max(...all)*1.1);const X=y=>L+(y-2000)/24*(W-L-R),Y=v=>T+(hi-Math.log(v))/(hi-lo)*(H-T-B);
 let s=`<line x1="${L}" x2="${W-R}" y1="${Y(1)}" y2="${Y(1)}" stroke="#111" stroke-width="1.5" stroke-dasharray="3 3"/><text x="${W-R}" y="${Y(1)-4}" text-anchor="end" font-size="9" font-family="Space Mono,monospace">same rate</text>`;
 [2000,2010,2020].forEach(y=>s+=`<text x="${X(y)}" y="${H-8}" text-anchor="middle" font-size="9" font-family="Space Mono,monospace">${y}</text>`);
 const ticks=[0.2,0.3,0.5,0.7,1,1.5,2,3,5,7];ticks.filter(t=>Math.log(t)>lo&&Math.log(t)<hi).forEach(t=>s+=`<text x="${L-6}" y="${Y(t)+3}" text-anchor="end" font-size="9" font-family="Space Mono,monospace">${t}</text>`);
 if(A.length){s+=`<path d="M${A.map(d=>X(d.y)+","+Y(d.r.hi)).join("L")}L${A.slice().reverse().map(d=>X(d.y)+","+Y(d.r.lo)).join("L")}Z" fill="#2340FF" opacity=".15"/>`;}
 if(S.pt!="CA"&&C.length)s+=`<path d="M${C.map(d=>X(d.y)+","+Y(d.r.r)).join("L")}" fill="none" stroke="#111" stroke-width="2"/>`;
 if(A.length)s+=`<path d="M${A.map(d=>X(d.y)+","+Y(d.r.r)).join("L")}" fill="none" stroke="#2340FF" stroke-width="3"/>`;
 s+=`<line x1="${X(S.y)}" x2="${X(S.y)}" y1="${T}" y2="${H-B}" stroke="#111" stroke-width="1" opacity=".35"/>`;
 return `<svg viewBox="0 0 ${W} ${H}" style="width:100%" role="img" aria-label="Female to male ratio over time">${s}</svg>`;}
function ageChart(c){const m=S.m==1?2:4;const a=AG[c]?.[m];if(!a)return"<p class='note'>No age breakdown.</p>";const P=a[S.pt],Cn=a.CA;if(!P)return"<p class='note'>No age breakdown for this place.</p>";
 const ages=AGEORD.filter(g=>P.a[g]||Cn?.a[g]);const W=420,L=60,R=10,T=10,dy=22,H=T+dy*ages.length+24;const lo=Math.log(0.1),hi=Math.log(10);const X=v=>L+(Math.log(Math.min(10,Math.max(0.1,v)))-lo)/(hi-lo)*(W-L-R);
 let s="";[[0.2,"5×"],[0.5,"2×"],[1,"same"],[2,"2×"],[5,"5×"]].forEach(([t,l])=>s+=`<line x1="${X(t)}" x2="${X(t)}" y1="${T-4}" y2="${H-20}" stroke="${t==1?"#111":"#E4DDCF"}" stroke-width="${t==1?2:1}"/><text x="${X(t)}" y="${H-6}" text-anchor="middle" font-size="9" font-family="Space Mono,monospace">${l}</text>`);
 ages.forEach((g,i)=>{const y=T+i*dy+8;s+=`<text x="${L-8}" y="${y+4}" text-anchor="end" font-size="11">${g}</text>`;
  const cr=Cn?.a[g]?ratio(Cn.a[g][0],Cn.a[g][1]):null;if(cr&&S.pt!="CA")s+=`<line x1="${X(cr.r)}" x2="${X(cr.r)}" y1="${y-7}" y2="${y+7}" stroke="#111" stroke-width="2.4"/>`;
  const pr=P.a[g]?ratio(P.a[g][0],P.a[g][1]):null;if(pr){s+=`<line x1="${X(pr.lo)}" x2="${X(pr.hi)}" y1="${y}" y2="${y}" stroke="#2340FF" stroke-width="2"/><circle cx="${X(pr.r)}" cy="${y}" r="5.5" fill="${pr.caution?"#fff":"#2340FF"}" stroke="#111" stroke-width="1.4"/>`;}});
 return `<svg viewBox="0 0 ${W} ${H}" style="width:100%" role="img" aria-label="Female to male ratio by age group">${s}</svg><p class="note">Crude rates by age group, ${P.y}-${String(P.y+1).slice(2)}. ← more in males · more in females →</p>`;}
const TILE={YT:[0,0],NT:[1,0],NU:[2,0],NL:[7,0],BC:[0,1],AB:[1,1],SK:[2,1],MB:[3,1],ON:[4,1],QC:[5,1],PE:[6,1],NB:[5,2],NS:[6,2]};
function tiles(c){let cells=Array(24).fill("<div></div>");const vals=Object.keys(TILE).map(p=>[p,get(c,S.m,p,S.y)]);
 const mx=Math.max(0.01,...vals.filter(v=>v[1]).map(v=>Math.abs(Math.log(v[1].r))));
 vals.forEach(([p,o])=>{const [x,y]=TILE[p];const t=o?Math.abs(Math.log(o.r))/mx:0;const a=[255,246,194],b=[35,64,255];const bg=o?`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(",")})`:"#eee";const fg=t>0.55?"#fff":"#111";
  const lab=o?(o.r>=1?fmtx(o.r)+" F":fmtx(1/o.r)+" M"):"n/a";cells[y*8+x]=`<div class="tile${p==S.pt?" cur":""}" style="background:${bg};color:${fg}" data-p="${p}" title="${NAMES[p]}" role="button" tabindex="0">${p}<small>${lab}</small></div>`});
 return `<div class="tiles">${cells.join("")}</div><p class="note">Darker = bigger gap. “F” = recorded more in females, “M” = more in males. Click a tile to switch place.</p>`;}
function drawCard(){const c=S.c,r=get(c,S.m,S.pt,S.y),ca=get(c,S.m,"CA",S.y);const yr=S.y+"-"+String(S.y+1).slice(2);
 let diff="";if(r&&ca&&S.pt!="CA"){const far=Math.abs(Math.log(r.r/ca.r))>Math.log(1.1);diff=((r.lo>ca.hi||r.hi<ca.lo)&&far)?`<p class="note"><b>Noticeably different from Canada:</b> the gap differs by more than 10% and the confidence intervals don't overlap (Canada: ${words(ca)}).</p>`:`<p class="note">Similar to Canada (Canada: ${words(ca)}).</p>`;}
 $("card").innerHTML=`<h2>${SHORT[c]}</h2><p class="sub">${D.conditions[c]} · ${S.m==1?"people living with it":"new diagnoses"}</p>`+
 (r?`<div class="sentence">In ${yr}, ${NAMES[S.pt]} recorded ${SHORT[c].toLowerCase()} <b>${words(r)}</b>.</div>`:`<div class="sentence">No reliable estimate for ${NAMES[S.pt]} in ${yr}.</div>`)+diff+
 `<h3 style="margin:.9rem 0 .1rem;font-size:1rem">Over time ${({2:mk(8),19:mk(9),41:mk(10)})[c]||""}</h3><p class="note" style="margin:0">Female to male ratio. <b style="color:#2340FF">━</b> ${NAMES[S.pt]} (shaded: 95% CI) ${S.pt!="CA"?"· ━ Canada":""}</p>${lineChart(c)}`+
 `<h3 style="margin:.6rem 0 .1rem;font-size:1rem">By age ${({6:mk(4),5:mk(5),12:mk(6),1:mk(7)})[c]||""}</h3><p class="note" style="margin:0"><b style="color:#2340FF">●</b> ${NAMES[S.pt]} ${S.pt!="CA"?"· | Canada":""}</p>${ageChart(c)}`+
 `<h3 style="margin:.6rem 0 .1rem;font-size:1rem">Across Canada, ${yr}</h3>${tiles(c)}`;
 wireMk($("card"));$("card").querySelectorAll(".tile[data-p]").forEach(t=>{const go=()=>{S.pt=t.dataset.p;draw()};t.onclick=go;t.onkeydown=e=>{if(e.key=="Enter")go()}});}

function drawHeat(){const cols=["BC","AB","SK","MB","ON","QC","NB","NS","PE","NL","YT","NT","NU","CA"];
 const rowsC=CONDS.filter(c=>get(c,S.m,"CA",S.y)).sort((a,b)=>get(b,S.m,"CA",S.y).r-get(a,S.m,"CA",S.y).r);
 const a=[255,255,255],b=[35,64,255];let h=`<table class="heat"><thead><tr><th></th>${cols.map(p=>`<th class="${p==S.pt?"cur":""}" title="${NAMES[p]}">${p}</th>`).join("")}</tr></thead><tbody>`;
 rowsC.forEach(c=>{const ca=get(c,S.m,"CA",S.y);h+=`<tr><th class="rowh">${SHORT[c]}</th>`;cols.forEach(p=>{const o=get(c,S.m,p,S.y);if(!o){h+=`<td class="na">–</td>`;return}
  const dev=p=="CA"?0:Math.min(1,Math.abs(Math.log(o.r/ca.r))/Math.log(1.6));const sig=!(o.lo>ca.hi||o.hi<ca.lo);const t=p=="CA"?0:(sig?dev*0.35:dev);const bg=`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(",")})`;
  const lab=(o.r>0.95&&o.r<1.05)?"same":o.r>=1?(o.r>=10?o.r.toFixed(0):o.r.toFixed(1))+"F":((1/o.r)>=10?(1/o.r).toFixed(0):(1/o.r).toFixed(1))+"M";
  const gm=S.m==1?({"NB19":1,"NU7":2,"NU1":3,"NL5":11,"NU6":12})[p+c]:null;
  h+=`<td class="${p==S.pt&&c==S.c?"cur":""}" style="background:${p=="CA"?"#FFE135":bg};color:${t>0.55?"#fff":"#111"}" data-p="${p}" data-c="${c}">${lab}${gm?mk(gm):""}</td>`});h+=`</tr>`});
 h+=`</tbody></table><p class="note">Numbers show how many times more the condition is recorded in females (F) or males (M). Canada is in yellow on the right. Pale boxes are close to Canada, or too uncertain to tell apart.</p>`;
 $("heat").innerHTML=h;wireMk($("heat"));$("heat").querySelectorAll("td[data-p]").forEach(td=>{const p=td.dataset.p,c=+td.dataset.c;td.onclick=()=>{S.pt=p;S.c=c;draw();go("explore")};
  td.onmousemove=e=>{const o=get(c,S.m,p,S.y),ca=get(c,S.m,"CA",S.y);showTip(e,`<b>${SHORT[c]} · ${NAMES[p]}</b><br>Recorded ${words(o)}${p!="CA"?`<br>Canada: ${words(ca)}`:""}`)};td.onmouseleave=hideTip;});}

const AGECOLS=[["Under 20",["1-19","10-19"]],["20 to 34",["20-34","16-34"]],["35 to 49",["35-49","40-49"]],["50 to 64",["50-64"]],["65 to 79",["65-79"]],["80+",["80+"]]];
let AGESEL=1;
const BANDTXT=b=>b=="80+"?"80 and over":b.replace("-"," to ");
function ageCell(c,pt,ci){const m=S.m==1?2:4;const P=AG[c]?.[m]?.[pt];if(!P)return null;for(const b of AGECOLS[ci][1]){const a=P.a[b];if(a&&a[0]&&a[1]){const r=ratio(a[0],a[1]);if(r)return Object.assign(r,{band:b,year:P.y})}}return null;}
function ageCol(r){const t=Math.min(1,Math.abs(Math.log(r.r))/Math.log(4));const sig=r.lo>1||r.hi<1;const base=[255,210,63];const tt=sig?0.18+0.82*t:0.12;return{bg:`rgb(${[255,255,255].map((v,i)=>Math.round(v+(base[i]-v)*tt)).join(",")})`,ink:"#111",sig};}
const lab2=r=>(r.r>0.95&&r.r<1.05)?"same":r.r>=1?"F "+(r.r>=10?r.r.toFixed(0):r.r.toFixed(1))+"×":"M "+((1/r.r)>=10?(1/r.r).toFixed(0):(1/r.r).toFixed(1))+"×";
function drawAge(){$("ageplace").textContent=NAMES[S.pt];
 $("agechips").innerHTML=AGECOLS.map((a,i)=>`<button data-i="${i}" aria-pressed="${i==AGESEL}">${a[0]}</button>`).join("");
 $("agechips").querySelectorAll("button").forEach(b=>b.onclick=()=>{AGESEL=+b.dataset.i;drawAge()});
 const rows=CONDS.filter(c=>AGECOLS.some((_,i)=>ageCell(c,S.pt,i)));
 const info=rows.map(c=>{const cells=AGECOLS.map((_,i)=>ageCell(c,S.pt,i));const sg=cells.filter(x=>x&&(x.lo>1||x.hi<1));const flip=sg.some(x=>x.lo>1&&x.r>=1.1)&&sg.some(x=>x.hi<1&&x.r<=1/1.1);return{c,cells,flip}});
 info.sort((a,b)=>(b.flip-a.flip)||SHORT[a.c].localeCompare(SHORT[b.c]));
 const gemAt={"6":{0:4},"5":{5:5},"12":{1:6},"1":{1:7}};
 let h=`<table class="ageheat"><thead><tr><th></th>${AGECOLS.map((a,i)=>`<th class="${i==AGESEL?"colsel":""}" data-i="${i}" style="cursor:pointer">${a[0]}</th>`).join("")}</tr></thead><tbody>`;
 info.forEach(d=>{h+=`<tr><th class="rowh">${SHORT[d.c]}${d.flip?'<span class="flipb">FLIPS</span>':""}</th>`;d.cells.forEach((x,i)=>{if(!x){h+=`<td class="na${i==AGESEL?" colsel":""}">–</td>`;return}const k=ageCol(x);const gm=(S.pt=="CA"&&S.m==1)?gemAt[d.c]?.[i]:null;
  h+=`<td class="${k.sig?"":"faint"}${i==AGESEL?" colsel":""}" style="background:${k.bg};color:${k.ink}" data-c="${d.c}" data-i="${i}">${lab2(x)}${gm?mk(gm):""}</td>`});h+=`</tr>`});
 h+=`</tbody></table>`;$("ageheat").innerHTML=h;wireMk($("ageheat"));requestAnimationFrame(()=>{const th=$("ageheat").querySelector("th.colsel"),tb=$("ageheat").querySelector("table"),bd=$("ageband");if(th&&tb&&bd){bd.style.left=(th.offsetLeft-4)+"px";bd.style.width=(th.offsetWidth+8)+"px";bd.style.top="-4px";bd.style.height=(tb.offsetHeight+8)+"px"}});
 $("ageheat").querySelectorAll("th[data-i]").forEach(th=>th.onclick=()=>{AGESEL=+th.dataset.i;drawAge()});
 $("ageheat").querySelectorAll("td[data-c]").forEach(td=>{const c=+td.dataset.c,i=+td.dataset.i;td.onclick=()=>{AGESEL=i;S.c=c;draw();go("explore")};
  td.onmousemove=e=>{const x=ageCell(c,S.pt,i);showTip(e,`<b>${SHORT[c]} · ages ${BANDTXT(x.band)}</b><br>${NAMES[S.pt]}: recorded ${words(x)}${(x.lo>1||x.hi<1)?"":"<br><i>Could be chance: the range includes no difference.</i>"}`)};td.onmouseleave=hideTip;});
 const yr=info[0]?.cells.find(x=>x)?.year;$("ageyr").textContent=yr?yr+"-"+String(yr+1).slice(2):"the latest year";
 const col=info.map(d=>({c:d.c,x:d.cells[AGESEL]})).filter(d=>d.x&&(d.x.lo>1||d.x.hi<1));
 const F=col.filter(d=>d.x.r>1).sort((a,b)=>b.x.r-a.x.r).slice(0,3),M=col.filter(d=>d.x.r<1).sort((a,b)=>a.x.r-b.x.r).slice(0,3);
 const li=(d,f)=>`<li><b>${SHORT[d.c]}</b>: ${f?d.x.r.toFixed(1):(1/d.x.r).toFixed(1)}× more in ${f?"females":"males"} <span class="note">(ages ${BANDTXT(d.x.band)})</span></li>`;
 $("agetop").innerHTML=`<p class="eyebrow" style="background:#FFE135">Ages ${AGECOLS[AGESEL][0].toLowerCase()} · ${NAMES[S.pt]}</p><div><h3 class="swF">More in females →</h3>${F.length?`<ol>${F.map(d=>li(d,1)).join("")}</ol>`:`<p class="note">None clear at this age.</p>`}</div><div><h3 class="swM">← More in males</h3>${M.length?`<ol>${M.map(d=>li(d,0)).join("")}</ol>`:`<p class="note">None clear at this age.</p>`}</div><p class="note">Only gaps we can be confident about are listed. ${S.m==1?"Living with it":"New diagnoses"}, recorded rates.</p>`;}


const SCENES={};const SCORDER=["explore","grid","age","time"];
function sceneSVG(k,tag){const sc=SCENES[k];const ids=Object.keys(sc.slots).map(Number);const done=ids.every(i=>GOT.has(i));
 let s=sc.svg.replace(/§(#[0-9A-Fa-f]{6})§/g,done?"$1":"#FFFDF4").replace(/SCID/g,"sc"+k+tag);let st="";
 ids.forEach(i=>{const [x,y,z,r]=sc.slots[i];const w=z*1.3;if(GOT.has(i)){st+=`<g class="stk" data-gem="${i}" transform="rotate(${r} ${x} ${y})" style="cursor:pointer" filter="url(#sc${k}${tag}w)">`+ICONS[GEMS[i-1].k].replace('<svg ',`<svg x="${x-w/2}" y="${y-w/2}" width="${w}" height="${w}" `).replace(/id="d"/g,`id="d${i}${tag}"`).replace(/url\(#d\)/g,`url(#d${i}${tag})`)+`<title>${GEMS[i-1].t}</title></g>`}
  else{const rr=z/2+4;st+=`<g><circle cx="${x}" cy="${y}" r="${rr}" fill="#fff" fill-opacity=".7" stroke="#151515" stroke-width="2.2" stroke-dasharray="5 5"/><text x="${x}" y="${y+rr*0.35}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="${Math.max(14,rr)}" style="fill:#999">?</text><title>Hint: ${GEMS[i-1].hint}</title></g>`}});
 return s.replace(/<\/svg>$/,st+'</svg>');}
function drawBook(){if(!$("book"))return;$("book").innerHTML=SCORDER.map((k,n)=>{const ids=Object.keys(SCENES[k].slots).map(Number);const c=ids.filter(i=>GOT.has(i)).length;const done=c==ids.length;
  return `<div class="bookpage"><div class="bphead"><span class="ftag">Page ${n+1}</span><b>${SCENES[k].title}</b><span class="${done?"done":"note"}">${done?"Complete!":c+" of "+ids.length+" stickers"}</span><button class="share" data-go="${k}">Go to ${PAGES.find(x=>x[0]==k)[1]}</button></div>${sceneSVG(k,"b"+n)}</div>`}).join("");
 wireMk($("book"));$("book").querySelectorAll("button[data-go]").forEach(b=>b.onclick=()=>go(b.dataset.go));}
const FLASH={};
const PAGES=[["home","Home"],["findings","Findings"],["explore","Explore"],["grid","Every gap"],["age","By age"],["time","Since 2000"],["deep","Deep dive"],["notes","About the data"]];
const PFL={findings:"gems",explore:"explore",grid:"grid",age:"age",time:"time",notes:"notes"};
const PGEM={explore:[9,10,13],grid:[1,2,3,11,12],age:[4,5,6,7],time:[8,14]};
const GEMPAGE={};Object.entries(PGEM).forEach(([k,v])=>v.forEach(i=>GEMPAGE[i]=k));
const uniq=(svg,tag)=>svg.replace(/id="(d[wl]\d)"/g,`id="$1${tag}"`).replace(/url\(#(d[wl]\d)\)/g,`url(#$1${tag})`);
function drawNav(){}
function drawPG(){}
const PAGEURL={home:"index.html",findings:"findings.html",explore:"explore.html",grid:"every-gap.html",age:"by-age.html",time:"since-2000.html",deep:"deep-dive.html",notes:"about.html"};
function go(p){const h="#pt="+S.pt+"&m="+S.m+"&y="+S.y+"&c="+S.c;if(p==PAGE){draw();window.scrollTo(0,0);return}location.href=BASE+(PAGEURL[p]||"index.html")+h;}
document.querySelectorAll(".fsvg").forEach(el=>el.innerHTML=uniq(FLASH[el.dataset.flash],"b"));
document.querySelectorAll(".homebtns [data-go]").forEach(a=>a.onclick=()=>go(a.dataset.go));


const FORD=[1,2,3,11,12,4,5,6,7,8,9,10,14,13];const DN=id=>FORD.indexOf(+id)+1;
const FGROUPS=[["Across places",[1,2,3,11,12]],["By age",[4,5,6,7]],["Over time",[8,9,10,14]],["The biggest gaps",[13]]];
function drawFindings(){if(!$("findings"))return;$("findings").innerHTML=FGROUPS.map(([t,ids])=>`<h3 class="fgh">${t}</h3><div class="fgrid">`+ids.map(id=>{const g=GEMS[id-1];return `<article class="fcard"><div class="fchead"><div><span class="ftag">Finding ${DN(id)}</span><h4>${g.t}</h4><span class="fbig">${CARDS[id].big}</span></div></div><p>${g.x}</p>${g.why?`<p class="note">${g.why}</p>`:""}${g.ideas?`<p class="note" style="margin-bottom:2px"><b>Ideas to explore (not tested):</b></p><ul class="note" style="margin-top:0;padding-left:1.1rem">${g.ideas.map(x=>`<li>${x}</li>`).join("")}</ul>`:""}<div class="fbtns"><button class="share" data-show="${id}">Show in the charts</button><button class="share" data-card="${id}">Share card</button><button class="share" data-cite="${id}">Copy citation</button><span class="note" data-msg="${id}"></span></div></article>`}).join("")+`</div>`).join("")+`<p class="note">Know more about any of these? We'd love to hear from you.</p>`;
 $("findings").querySelectorAll("[data-show]").forEach(b=>b.onclick=()=>{const g=GEMS[+b.dataset.show-1];Object.assign(S,g.s);go(GEMPAGE[g.id]||"explore")});
 $("findings").querySelectorAll("[data-card]").forEach(b=>b.onclick=()=>{openGem(+b.dataset.card);shareView(GEMS[+b.dataset.card-1])});
 $("findings").querySelectorAll("[data-cite]").forEach(b=>b.onclick=()=>{const id=+b.dataset.cite,m=$("findings").querySelector(`[data-msg="${id}"]`);(navigator.clipboard?navigator.clipboard.writeText(CITE(GEMS[id-1])):Promise.reject()).then(()=>{m.textContent="Copied!"},()=>{m.textContent="Couldn't copy: "+CITE(GEMS[id-1])});setTimeout(()=>{if(m.textContent=="Copied!")m.textContent=""},2500)});}

const MNAME={1:"living with it (age-standardized prevalence)",3:"new diagnoses (age-standardized incidence)"};
const csvq=v=>/[",\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':v;
function dlCSV(name,rows){const t=rows.map(r=>r.map(csvq).join(",")).join("\n");const a=document.createElement("a");a.download=name;a.href=URL.createObjectURL(new Blob([t],{type:"text/csv"}));a.click();}
function csvRatios(){const rows=[["condition","measure","rate_unit","place","fiscal_year","female_rate","female_lo","female_hi","male_rate","male_lo","male_hi","ratio_f_to_m","ratio_lo","ratio_hi","interpret_with_caution"]];
 for(const c of CONDS)for(const m of [1,3])for(const pt of Object.keys(NAMES))for(let y=2000;y<=2024;y++){const o=get(c,m,pt,y);if(!o)continue;rows.push([SHORT[c],MNAME[m],m==1?"percent":"per 100,000",NAMES[pt],y+"-"+String(y+1).slice(2),o.F[0],o.F[1],o.F[2],o.M[0],o.M[1],o.M[2],o.r.toFixed(3),o.lo.toFixed(3),o.hi.toFixed(3),o.caution?"yes":"no"])}
 dlCSV("tipping-the-scales-ratios.csv",rows);}
function csvAge(){const rows=[["condition","measure","rate_unit","place","fiscal_year","age_group","female_rate","male_rate","ratio_f_to_m","ratio_lo","ratio_hi"]];
 for(const c of CONDS)for(const m of [2,4])for(const pt of Object.keys(NAMES)){const P=AG[c]?.[m]?.[pt];if(!P)continue;for(const b of AGEORD){const a=P.a[b];if(!a||!a[0]||!a[1])continue;const r=ratio(a[0],a[1]);if(!r)continue;rows.push([SHORT[c],m==2?"living with it (crude prevalence)":"new diagnoses (crude incidence)",m==2?"percent":"per 100,000",NAMES[pt],P.y+"-"+String(P.y+1).slice(2),b,a[0][0],a[1][0],r.r.toFixed(3),r.lo.toFixed(3),r.hi.toFixed(3)])}}
 dlCSV("tipping-the-scales-age-ratios.csv",rows);}
const SITECITE="Branch E. Tipping the Scales: sex differences in recorded chronic disease across Canada. 2026. Data: Public Health Agency of Canada, Canadian Chronic Disease Surveillance System (CCDSS).";

const EPI=await getJSON("deep_dive.json");let DM=3;
const FCOL="#2340FF",MCOL="#2340FF";
const VCOL={narrowing:"#2340FF",widening:"#FFD23F",flipped:"#111",["no clear change"]:"#B8B0A2"};
const fx=v=>v>=10?v.toFixed(0):v.toFixed(2);const f1=v=>v.toFixed(1);
const sideTxt=r=>r>=1?`${f1(r)}× more in females`:`${f1(1/r)}× more in males`;
function drawDeep(){if(!$("d1"))return;
 document.querySelectorAll("#deepm button").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.m==DM));
 $("deepmnote").textContent=DM==3?"New diagnoses: age-standardized incidence, per 100,000 people per year.":"Living with it: age-standardized prevalence, shown per 1,000 people.";
 const unit=DM==3?"per 100,000 per year":"per 1,000";const sc=DM==3?1:0.01;
 // 1
 const R=EPI.rd.filter(d=>d.m==DM).map(d=>({...d,rd:d.rd*sc,rdlo:d.rdlo*sc,rdhi:d.rdhi*sc})).sort((a,b)=>b.rd-a.rd);
 const W=920,L=170,top=48,dy=22,H=top+dy*R.length+14;const P1=[L,L+300],P2=[L+340,W-20];
 const lx=v=>P1[0]+(Math.log(v)-Math.log(0.2))/(Math.log(5)-Math.log(0.2))*(P1[1]-P1[0]);
 const mx=Math.max(...R.map(d=>Math.max(Math.abs(d.rdlo),Math.abs(d.rdhi))));const rx=v=>(P2[0]+P2[1])/2+v/mx*(P2[1]-P2[0])/2;
 let g=`<text x="${(P1[0]+P1[1])/2}" y="14" text-anchor="middle" font-weight="700" font-size="12">Ratio (log scale)</text><text x="${(P2[0]+P2[1])/2}" y="14" text-anchor="middle" font-weight="700" font-size="12">Extra cases ${unit}</text>`;
 [0.25,0.5,1,2,4].forEach(t=>g+=`<line x1="${lx(t)}" x2="${lx(t)}" y1="${top-8}" y2="${H-10}" stroke="${t==1?"#111":"#ddd"}"/><text x="${lx(t)}" y="${top-12}" text-anchor="middle" font-size="10">${t}</text>`);
 g+=`<line x1="${rx(0)}" x2="${rx(0)}" y1="${top-8}" y2="${H-10}" stroke="#111"/><text x="${P2[0]}" y="${top-12}" font-size="10" style="fill:#111" font-weight="700">← more in males</text><text x="${P2[1]}" y="${top-12}" text-anchor="end" font-size="10" style="fill:#111" font-weight="700">more in females →</text>`;
 R.forEach((d,i)=>{const y=top+i*dy+10,col=d.rd>=0?FCOL:MCOL;g+=`<text x="${L-10}" y="${y+4}" text-anchor="end" font-size="12">${SHORT[d.c]}</text>`;
  g+=`<line x1="${lx(Math.max(.2,d.rlo))}" x2="${lx(Math.min(5,d.rhi))}" y1="${y}" y2="${y}" stroke="#111" stroke-width="2"/><circle cx="${lx(Math.min(5,Math.max(.2,d.ratio)))}" cy="${y}" r="5" fill="${d.ratio>=1?FCOL:MCOL}" stroke="#111"/>`;
  g+=`<rect x="${Math.min(rx(0),rx(d.rd))}" y="${y-7}" width="${Math.abs(rx(d.rd)-rx(0))}" height="14" fill="#FFD23F" stroke="#111" stroke-width="1"><title>${SHORT[d.c]}: ${Math.round(Math.abs(d.rd)).toLocaleString()} ${unit} more in ${d.rd>=0?"females":"males"} (95% CI ${Math.round(d.rdlo).toLocaleString()} to ${Math.round(d.rdhi).toLocaleString()})</title></rect>`;});
 $("d1").setAttribute("viewBox",`0 0 ${W} ${H}`);$("d1").innerHTML=g;
 const lr_=d=>Math.abs(Math.log(d.ratio));const bigR=[...R].sort((a,b)=>lr_(b)-lr_(a))[0];
 const modest=R.filter(d=>lr_(d)<Math.log(1.5)).sort((a,b)=>Math.abs(b.rd)-Math.abs(a.rd))[0];
 const beaten=modest?R.filter(d=>lr_(d)>lr_(modest)&&Math.abs(d.rd)<Math.abs(modest.rd)).sort((a,b)=>lr_(b)-lr_(a))[0]:null;
 const nr=d=>Math.round(Math.abs(d.rd)).toLocaleString();
 $("d1sum").innerHTML=`The female to male ratio is a relative measure; the rate difference is an absolute measure. The largest ratio is for <b>${SHORT[bigR.c].toLowerCase()}</b> (${sideTxt(bigR.ratio)}).`+(modest&&beaten?` <b>${SHORT[modest.c]}</b> has a smaller ratio (${sideTxt(modest.ratio)}) but a larger rate difference (about ${nr(modest)} ${unit}) than <b>${SHORT[beaten.c].toLowerCase()}</b> (${sideTxt(beaten.ratio)}, about ${nr(beaten)} ${unit}).`:"");
 // 2
 const M2=EPI.meta.filter(d=>d.m==DM).sort((a,b)=>b.taupct-a.taupct);
 const L2=170,R2=W-160,dy2=24,H2=top+dy2*M2.length+14;const lx2=v=>L2+(Math.log(v)-Math.log(0.15))/(Math.log(6)-Math.log(0.15))*(R2-L2);
 let h=`<text x="${R2+12}" y="${top-14}" font-weight="700" font-size="12">Typical spread</text><text x="${R2+112}" y="${top-14}" font-weight="700" font-size="12">I²</text>`;
 [0.25,0.5,1,2,4].forEach(t=>h+=`<line x1="${lx2(t)}" x2="${lx2(t)}" y1="${top-8}" y2="${H2-10}" stroke="${t==1?"#111":"#ddd"}"/><text x="${lx2(t)}" y="${top-12}" text-anchor="middle" font-size="10">${t}</text>`);
 h+=`<text x="${L2}" y="12" font-size="11" style="fill:#111" font-weight="700">← more in males</text><text x="${R2-10}" y="12" text-anchor="end" font-size="11" style="fill:#111" font-weight="700">more in females →</text>`;
 M2.forEach((d,i)=>{const y=top+i*dy2+10;h+=`<text x="${L2-10}" y="${y+4}" text-anchor="end" font-size="12">${SHORT[d.c]}</text>`;
  h+=`<line x1="${lx2(d.pilo)}" x2="${lx2(d.pihi)}" y1="${y}" y2="${y}" stroke="#FFE98A" stroke-width="12"><title>Prediction interval ${fx(d.pilo)} to ${fx(d.pihi)}</title></line>`;
  Object.entries(d.prov).forEach(([pt,v])=>h+=`<circle cx="${lx2(v)}" cy="${y}" r="3.2" fill="#9A9284" opacity=".85"><title>${NAMES[pt]}: ${fx(v)}</title></circle>`);
  const c=lx2(d.pooled);h+=`<line x1="${lx2(d.lo)}" x2="${lx2(d.hi)}" y1="${y}" y2="${y}" stroke="#111" stroke-width="2.5"/><path d="M${c-7} ${y} L${c} ${y-7} L${c+7} ${y} L${c} ${y+7} Z" fill="${d.pooled>=1?FCOL:MCOL}" stroke="#111" stroke-width="1.5"><title>Pooled ${fx(d.pooled)} (95% CI ${fx(d.lo)} to ${fx(d.hi)}), ${d.k} places</title></path>`;
  h+=`<text x="${R2+12}" y="${y+4}" font-size="12" font-weight="700">±${d.taupct.toFixed(0)}%</text><text x="${R2+112}" y="${y+4}" font-size="12">${d.I2.toFixed(0)}%</text>`;});
 h+=`<text x="${L2}" y="${H2-1}" font-size="10">◆ pooled ratio with 95% CI · yellow band: prediction interval · grey dots: each province and territory</text>`;
 $("d2").setAttribute("viewBox",`0 0 ${W} ${H2+6}`);$("d2").innerHTML=h;
 const t3=M2.slice(0,3),low=M2[M2.length-1];
 $("d2sum").innerHTML=`The female to male ratio varies between provinces and territories. A random-effects model separates variation between places from sampling error. Variation between places is largest for <b>${t3.map(d=>SHORT[d.c].toLowerCase()).join("</b>, <b>").replace(/<\/b>, <b>([^<]*)$/,"</b>, and <b>$1")}</b> (typical spread ±${t3[0].taupct.toFixed(0)}% for ${SHORT[t3[0].c].toLowerCase()}) and smallest for <b>${SHORT[low.c].toLowerCase()}</b> (±${low.taupct.toFixed(0)}%). Variation between places may reflect differences in testing, coding, or care as well as in risk.`;
 // 3
 const T=EPI.trend.filter(d=>d.m==DM).sort((a,b)=>a.apc-b.apc);
 const L3=170,R3=W-230,dy3=22;const top3=top+14,H3=top3+dy3*T.length+14;const ext=Math.max(...T.map(d=>Math.max(Math.abs(d.lo),Math.abs(d.hi))));const ax=v=>(L3+R3)/2+v/ext*(R3-L3)/2;
 let k=`<text x="${(L3+R3)/2}" y="14" text-anchor="middle" font-weight="700" font-size="12">Average change in the female to male ratio per year</text><text x="${L3}" y="${top-26}" font-size="11">← towards males</text><text x="${R3}" y="${top-26}" text-anchor="end" font-size="11">towards females →</text><text x="${R3+14}" y="${top3-14}" font-weight="700" font-size="12">Female to male ratio, start → end</text>`;
 const tk=[-3,-2,-1,0,1,2,3].filter(v=>Math.abs(v)<=ext);tk.forEach(t=>k+=`<line x1="${ax(t)}" x2="${ax(t)}" y1="${top3-8}" y2="${H3-10}" stroke="${t==0?"#111":"#ddd"}"/><text x="${ax(t)}" y="${top3-12}" text-anchor="middle" font-size="10">${t>0?"+":""}${t}%</text>`);
 T.forEach((d,i)=>{const y=top3+i*dy3+10,col=VCOL[d.verdict];k+=`<text x="${L3-10}" y="${y+4}" text-anchor="end" font-size="12">${SHORT[d.c]}</text>`;
  k+=`<line x1="${ax(d.lo)}" x2="${ax(d.hi)}" y1="${y}" y2="${y}" stroke="#111" stroke-width="5"/><line x1="${ax(d.lo)}" x2="${ax(d.hi)}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="3"/><circle cx="${ax(d.apc)}" cy="${y}" r="5.5" fill="${col}" stroke="#111"><title>${SHORT[d.c]}: ${d.apc>0?"+":""}${d.apc.toFixed(2)}% a year (95% CI ${d.lo.toFixed(2)} to ${d.hi.toFixed(2)}), ${d.y0}-${String(d.y0+1).slice(2)} to ${d.y1}-${String(d.y1+1).slice(2)}</title></circle>`;
  k+=`<text x="${R3+14}" y="${y+4}" font-size="12">${fx(d.r0)} → ${fx(d.r1)} <tspan font-weight="700" style="fill:${d.verdict=="widening"?"#111":col}">${d.verdict=="widening"?"▲ ":d.verdict=="narrowing"?"▼ ":""}${d.verdict}</tspan></text>`;});
 $("d3").setAttribute("viewBox",`0 0 ${W} ${H3}`);$("d3").innerHTML=k;
 const nar=T.filter(d=>d.verdict=="narrowing"),wid=T.filter(d=>d.verdict=="widening"),fl=T.filter(d=>d.verdict=="flipped"),nc=T.filter(d=>d.verdict=="no clear change");
 const nm=a=>a.map(d=>SHORT[d.c].toLowerCase()).join(", ").replace(/, ([^,]*)$/,", and $1");
 $("d3sum").innerHTML=`Of ${T.length} conditions in Canada${DM==3?" (new diagnoses)":" (living with it)"}: ${nar.length} ${nar.length==1?"gap is":"gaps are"} narrowing, ${wid.length} ${wid.length==1?"is":"are"} widening${fl.length?`, ${fl.length} flipped (${nm(fl)})`:""}, and ${nc.length} ${nc.length==1?"shows":"show"} no clear change. The largest average yearly change is for <b>${SHORT[[...T].sort((a,b)=>Math.abs(b.apc)-Math.abs(a.apc))[0].c].toLowerCase()}</b>.`;}
function deepCSV(n){const r=[];if(n==1){r.push(["condition","measure","rate_unit","female_rate","male_rate","ratio","ratio_lo","ratio_hi","rate_difference","rd_lo","rd_hi"]);EPI.rd.forEach(d=>r.push([SHORT[d.c],d.m==3?"new diagnoses":"living with it",d.m==3?"per 100,000 per year":"per 100,000",d.f.toFixed(1),d.mm.toFixed(1),d.ratio.toFixed(3),d.rlo.toFixed(3),d.rhi.toFixed(3),d.rd.toFixed(1),d.rdlo.toFixed(1),d.rdhi.toFixed(1)]))}
 if(n==2){r.push(["condition","measure","places","pooled_ratio","lo","hi","prediction_lo","prediction_hi","tau2","typical_spread_pct","I2_pct","Q","Q_p"]);EPI.meta.forEach(d=>r.push([SHORT[d.c],d.m==3?"new diagnoses":"living with it",d.k,d.pooled.toFixed(3),d.lo.toFixed(3),d.hi.toFixed(3),d.pilo.toFixed(3),d.pihi.toFixed(3),d.tau2.toFixed(5),d.taupct.toFixed(1),d.I2.toFixed(1),d.Q.toFixed(1),d.p.toExponential(2)]))}
 if(n==3){r.push(["condition","measure","first_year","last_year","fitted_ratio_start","fitted_ratio_end","annual_pct_change","lo","hi","verdict"]);EPI.trend.forEach(d=>r.push([SHORT[d.c],d.m==3?"new diagnoses":"living with it",d.y0,d.y1,d.r0.toFixed(3),d.r1.toFixed(3),d.apc.toFixed(2),d.lo.toFixed(2),d.hi.toFixed(2),d.verdict]))}
 dlCSV(`tipping-the-scales-deep-dive-${n}.csv`,r);}
function drawSlope(){$("slopeplace").textContent=NAMES[S.pt];const W=640,H=440,L=170,R=470,T=24,B=24;const items=[];
 CONDS.forEach(c=>{let y0=null;for(let y=2000;y<=2024;y++){if(get(c,S.m,S.pt,y)){y0=y;break}}const a=y0!=null?get(c,S.m,S.pt,y0):null,b=get(c,S.m,S.pt,S.y);if(a&&b&&y0<S.y)items.push({c,y0,a:a.r,b:b.r,flip:(a.r-1)*(b.r-1)<0&&Math.abs(Math.log(a.r))>0.03&&Math.abs(Math.log(b.r))>0.03})});
 const lo=Math.log(0.2),hi=Math.log(6);const Y=v=>T+(hi-Math.log(Math.min(6,Math.max(.2,v))))/(hi-lo)*(H-T-B);let s="";
 [[0.2,"5× M"],[0.5,"2× M"],[1,"same"],[2,"2× F"],[5,"5× F"]].forEach(([t,l])=>s+=`<line x1="${L}" x2="${R}" y1="${Y(t)}" y2="${Y(t)}" stroke="${t==1?"#111":"#E4DDCF"}" stroke-width="${t==1?2:1}"/><text x="${R+8}" y="${Y(t)+4}" font-size="10" font-family="Space Mono,monospace">${l}</text>`);
 s+=`<text x="${L}" y="${H-4}" text-anchor="middle" font-size="11" font-weight="700">first year</text><text x="${R}" y="${H-4}" text-anchor="middle" font-size="11" font-weight="700">${S.y}-${String(S.y+1).slice(2)}</text>`;
 const lab=items.filter(d=>d.flip||Math.abs(Math.log(d.b/d.a))>0.25).map(d=>({c:d.c,y:Y(d.a),flip:d.flip})).sort((p,q)=>p.y-q.y);for(let k=1;k<lab.length;k++)if(lab[k].y-lab[k-1].y<13)lab[k].y=lab[k-1].y+13;const LY={};lab.forEach(l=>LY[l.c]=l);
 items.sort((x,y)=>x.flip-y.flip).forEach(d=>{const col=d.flip?"#2340FF":"#B8B0A2";s+=`<g class="sl" data-c="${d.c}" style="cursor:pointer"><line x1="${L}" x2="${R}" y1="${Y(d.a)}" y2="${Y(d.b)}" stroke="${col}" stroke-width="${d.flip?4:2}"/><circle cx="${L}" cy="${Y(d.a)}" r="3.5" fill="${col}"/><circle cx="${R}" cy="${Y(d.b)}" r="4.5" fill="${col}" stroke="#111" stroke-width="1"/>`+(LY[d.c]?`<text x="${L-8}" y="${LY[d.c].y+4}" text-anchor="end" font-size="10.5" font-weight="${d.flip?800:500}">${SHORT[d.c]}</text>`:"")+`</g>`});
 const svg=$("slope");svg.setAttribute("viewBox",`0 0 ${W} ${H}`);svg.style.width="100%";svg.innerHTML=s;
/* gem marker removed */
 svg.querySelectorAll(".sl").forEach(g=>{const c=+g.dataset.c,d=items.find(x=>x.c==c);g.onmousemove=e=>showTip(e,`<b>${SHORT[c]}</b><br>${d.y0}-${String(d.y0+1).slice(2)}: ${words({r:d.a})}<br>${S.y}-${String(S.y+1).slice(2)}: ${words({r:d.b})}${d.flip?"<br><span style='color:#FFE135'>The gap flipped</span>":""}`);g.onmouseleave=hideTip;g.onclick=()=>{S.c=c;draw();go("explore")}});}

const ICONS={};
const iconURI=k=>"data:image/svg+xml;utf8,"+encodeURIComponent(ICONS[k].replace('<svg ','<svg width="120" height="120" '));
const GEMS=[
 {id:1,k:"bone",t:"Osteoporosis: the gap varies by province",s:{pt:"NB",m:1,y:2024,c:19},hint:"Look in the grid for a province that's very different",
  x:"Osteoporosis is recorded far more in females everywhere, but the size of the gap varies a lot: 5.3× in New Brunswick, 2.8× in Quebec, and 2.4× in the Northwest Territories (Canada: 3.5×).",why:"Research suggests the gap partly reflects testing: PHAC found that men were 3.5 times less likely than women to get a bone density test after a fracture. Why New Brunswick\'s gap is so much bigger isn\'t clear. New Brunswick changed how doctors code diagnoses in 2020, but its gap has been the largest in Canada every year since 2000, with no jump in 2020. <a href='https://www.canada.ca/en/public-health/services/publications/diseases-conditions/care-gap-osteoporsis-related-fractures-canada-2021.html' target='_blank' rel='noopener'>Source: PHAC</a>"},
 {id:2,k:"lungs",t:"COPD is recorded more in women in Nunavut",s:{pt:"NU",m:1,y:2024,c:7},hint:"Look in the grid, up north",
  x:"In Nunavut, COPD is recorded 1.4× more in women. In Canada as a whole it leans slightly towards men (0.94×). It is the only province or territory where COPD is recorded more in women.",why:"A possible link: in Inuit Nunangat, women and men smoke at similar, very high rates (74% and 75% in 2012), unlike the rest of Canada. This is a possible connection, not a proven cause. Nunavut\'s population is small, so read with care. <a href='https://www150.statcan.gc.ca/n1/pub/82-003-x/2018003/article/54920-eng.htm' target='_blank' rel='noopener'>Source: Statistics Canada</a>"},
 {ideas:["More blood tests in pregnancy: Nunavut has had by far the highest birth rate in Canada for decades, so many women have extra blood tests through prenatal care. That could pick up more diabetes in women.","How visits get recorded: many northern doctors are salaried, and their visits may not always show up in billing data. But a study in eight provinces found this made little difference for diabetes.","Small numbers: Nunavut's population is small, so estimates can move around."],id:3,k:"raindrop",t:"Diabetes is recorded about equally in women and men in Nunavut",s:{pt:"NU",m:1,y:2024,c:1},hint:"Look in the grid, up north",
  x:"Diabetes (not counting gestational diabetes) is recorded about equally in women and men in Nunavut (1.0×). Across Canada it's recorded more in men (0.81×).",why:"Why isn\'t clear from this data. Nunavut\'s population is small, so read with care."},
 {id:4,k:"butterfly",t:"Asthma: more in males when young, females from 35",s:{pt:"CA",m:1,y:2024,c:6},hint:"Open a condition and look at its age chart",
  x:"Asthma is recorded more in boys and young men (about 0.7× to 0.8×), then 1.3× to 1.5× more in women from age 35. The same pattern shows up in 10 provinces.",why:"This is a well-known pattern: asthma is more common in boys before puberty and in women after it. Sex hormones are suspected, but the evidence is still mixed. <a href='https://pmc.ncbi.nlm.nih.gov/articles/PMC8863331' target='_blank' rel='noopener'>Source: review, J Asthma Allergy</a>"},
 {id:5,k:"sunflower",t:"Schizophrenia: more in men aged 20 to 49, women over 80",s:{pt:"CA",m:1,y:2024,c:5},hint:"Open a condition and look at its age chart",
  x:"Schizophrenia is recorded about twice as often in men aged 20 to 49, but 1.7× more in women over 80.",why:"Research finds schizophrenia usually starts a few years later in women, with a second peak around menopause. One theory is that oestrogen is protective until then. <a href='https://pmc.ncbi.nlm.nih.gov/articles/PMC9743981/' target='_blank' rel='noopener'>Source: review, Psychological Medicine</a>"},
 {id:6,k:"bolt",t:"Stroke is recorded more in women aged 20 to 34",s:{pt:"CA",m:1,y:2024,c:12},hint:"Open a condition and look at its age chart",
  x:"Stroke is recorded 1.25× more in women aged 20 to 34, then more in men after 50.",why:"A meta-analysis of 16 studies found women aged 35 and under were 44% more likely than men to have an ischemic stroke. Possible factors include pregnancy, oestrogen-containing contraceptives, and migraine. <a href='https://www.nhlbi.nih.gov/news/2022/younger-women-may-be-greater-risk-stroke-according-large-review' target='_blank' rel='noopener'>Source: NHLBI</a>"},
 {id:7,k:"lollipop",t:"Diabetes is recorded more in women aged 20 to 34",s:{pt:"CA",m:1,y:2024,c:1},hint:"Open a condition and look at its age chart",
  x:"Diabetes (not counting gestational diabetes) is recorded slightly more in women aged 20 to 34 (1.17×), then more in men from 50 (about 0.77×).",why:"Research from England finds young women are leading the rise in early-onset type 2 diabetes. Polycystic ovary syndrome and a past pregnancy with gestational diabetes both raise the risk. <a href='https://www.diabetes.org.uk/about-us/news-and-views/type-2-diabetes-rises-twice-fast-younger-women-compared-older-women' target='_blank' rel='noopener'>Source: Diabetes UK</a>"},
 {ideas:["Who gets their blood pressure checked, and when, may have changed over 20 years.","Risk factors such as weight may have changed differently for men and women."],id:8,k:"heart",t:"Hypertension: from more in women to more in men",s:{pt:"CA",m:1,y:2024,c:2},hint:"Look at how a gap has changed since 2000",
  x:"In the early 2000s, hypertension was recorded more in women (1.10×). By 2024, it's recorded more in men (0.89×). The same flip happened in every province with data, for new diagnoses too.",why:"Why it flipped isn\'t clear. We didn\'t find a published explanation."},
 {id:9,k:"hourglass",t:"The osteoporosis gap has narrowed since 2000",s:{pt:"CA",m:1,y:2024,c:19},hint:"Look at a condition's trend over time",
  x:"The osteoporosis gap has shrunk from 5.4× in 2000-01 to 3.5× in 2024-25, as more men are diagnosed.",why:"Canadian guidelines have recommended bone density tests for all men over 65 since 2002, though uptake has been low. That could be part of the story, but it\'s not proven. <a href='https://www.cmaj.ca/content/176/3/345' target='_blank' rel='noopener'>Source: CMAJ</a>"},
 {id:10,k:"sun",t:"Autism: the share of new diagnoses in girls has increased",s:{pt:"CA",m:3,y:2024,c:41},hint:"Switch to new diagnoses and look at a trend",
  x:"New autism diagnoses went from about 1 girl for every 4 boys in 2000-01 to about 1 for every 2 in 2024-25 (0.25× to 0.46×).",why:"PHAC reports the same trend, from 4.0 times more new cases in males in 2000-01 to 2.3 times in 2023-24. Researchers link it to better recognition of autism in girls. <a href='https://publications.gc.ca/collections/collection_2026/aspc-phac/HP35-197-2025-eng.pdf' target='_blank' rel='noopener'>Source: PHAC</a>"},
 {ideas:["Access to psychiatric care may differ between provinces.","How doctors record the diagnosis may differ between provinces."],id:11,k:"anchor",t:"Schizophrenia: a larger gap in three Atlantic provinces",s:{pt:"NL",m:1,y:2024,c:5},hint:"Look in the grid, out east",
  x:"Schizophrenia leans further towards men in Newfoundland and Labrador (0.57×), PEI (0.59×), and Nova Scotia (0.60×) than in Canada (0.75×).",why:"Why isn\'t clear from this data."},
 {ideas:["More health-care contact for women, for example through prenatal care, could mean more asthma gets diagnosed in women.","Small populations: estimates for the territories are less precise."],id:12,k:"northstar",t:"Asthma: a larger gap in Nunavut and the Northwest Territories",s:{pt:"NU",m:1,y:2024,c:6},hint:"Look in the grid, up north",
  x:"Asthma leans further towards women in Nunavut (1.5×) and the Northwest Territories (1.4×) than in Canada (1.1×).",why:"Why isn\'t clear from this data. These are small populations, so read with care."},
 {id:13,k:"crown",t:"Gout and osteoporosis have the largest gaps",s:{pt:"CA",m:1,y:2024,c:26},hint:"Look at the bottom of the gap explorer",
  x:"Gout is recorded about 4× more in men, and osteoporosis 3.5× more in women. These are the two largest sex gaps in Canada.",why:"Oestrogen helps the kidneys clear uric acid, so women\'s gout risk rises after menopause. <a href='https://www.arthritis.org/diseases/more-about/women-not-immune-to-gout' target='_blank' rel='noopener'>Source: Arthritis Foundation</a>"},
 {id:14,k:"cherries",t:"Multiple conditions in BC: from slightly more women to slightly more men",s:{pt:"BC",m:1,y:2024,c:39},hint:"Look at what's changed since 2000",
  x:"In 2007, people living with 2 or more conditions were slightly more often women (1.04×). Now they're slightly more often men in BC (0.97×), Saskatchewan, and Manitoba.",why:"A small but steady change."}];
let GOT=new Set();try{GOT=new Set(JSON.parse(localStorage.getItem("gapgems")||"[]"))}catch(e){}
const saveGot=()=>{try{localStorage.setItem("gapgems",JSON.stringify([...GOT]))}catch(e){}};
const CARDS={"1": {"big": "5.3×", "line": "Osteoporosis is recorded 5.3× more in females than males in New Brunswick. Across Canada: 3.5×."}, "2": {"big": "1.4×", "line": "In Nunavut, COPD is recorded 1.4× more in women. Across Canada, it leans slightly towards men."}, "3": {"big": "1.0×", "line": "Diabetes is recorded about equally in women and men in Nunavut. Across Canada, it's recorded more in men."}, "4": {"big": "0.7× → 1.5×", "line": "Asthma is recorded more in boys and young men, then 1.3× to 1.5× more in women from age 35."}, "5": {"big": "1.7×", "line": "Schizophrenia is recorded about 2× more in men aged 20 to 49, but 1.7× more in women over 80."}, "6": {"big": "1.25×", "line": "Stroke is recorded 1.25× more in women aged 20 to 34 than in men the same age."}, "7": {"big": "1.17×", "line": "Diabetes is recorded slightly more in women aged 20 to 34. From 50, it's recorded more in men."}, "8": {"big": "1.10× → 0.89×", "line": "Hypertension was recorded more in women in the early 2000s (1.10×). Now it's recorded more in men (0.89×)."}, "9": {"big": "5.4× → 3.5×", "line": "The osteoporosis gap between females and males has shrunk since 2000-01, as more men are diagnosed."}, "10": {"big": "1 in 4 → 1 in 2", "line": "New autism diagnoses went from about 1 girl for every 4 boys in 2000-01 to about 1 for every 2 in 2024-25."}, "11": {"big": "0.57×", "line": "Schizophrenia leans further towards men in Newfoundland and Labrador (0.57×) than in Canada as a whole (0.75×)."}, "12": {"big": "1.5×", "line": "Asthma is recorded 1.5× more in women in Nunavut, compared with 1.1× across Canada."}, "13": {"big": "4× and 3.5×", "line": "Gout is recorded about 4× more in men. Osteoporosis is recorded 3.5× more in women. These are the two largest sex gaps in Canada."}, "14": {"big": "1.04× → 0.97×", "line": "In 2007, people in BC living with 2 or more conditions were slightly more often women. Now they're slightly more often men."}};

function wrapLines(x,t,maxW){const w=t.split(" ");const L=[];let cur="";w.forEach(word=>{const tr=cur?cur+" "+word:word;if(x.measureText(tr).width>maxW&&cur){L.push(cur);cur=word}else cur=tr});if(cur)L.push(cur);return L;}
function gemLink(g){const u=BASE+"findings.html";const q=new URLSearchParams({pt:g.s.pt,m:g.s.m,y:g.s.y,c:g.s.c,gem:g.id});return u+"#"+q.toString();}
const CITE=g=>`Branch E. Tipping the Scales: sex differences in recorded chronic disease across Canada (prototype). 2026. Finding ${DN(g.id)}: ${g.t}. Data: Public Health Agency of Canada, Canadian Chronic Disease Surveillance System (CCDSS). ${gemLink(g)}`;
const SCALESVG=await fetch(BASE+"images/motif.svg").then(r=>r.text()).catch(()=>"");
function star(x,cx,cy,r,col){x.save();x.translate(cx,cy);x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,rr=i%2?r*.28:r;x.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}x.closePath();x.fillStyle=col;x.fill();x.lineWidth=5;x.strokeStyle="#111";x.stroke();x.restore();}
function svgImg(svg){return new Promise(r=>{const i=new Image();const u=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));i.onload=()=>{r(i)};i.onerror=()=>r(null);i.src=u;});}
async function makeStory(g){const c=CARDS[g.id];const W=1080,H=1920;const cv=document.createElement("canvas");cv.width=W;cv.height=H;const x=cv.getContext("2d");
 try{await document.fonts.load('800 100px "Bricolage Grotesque"');await document.fonts.load('700 20px "Space Mono"')}catch(e){}
 x.fillStyle="#FFE135";x.fillRect(0,0,W,H);
 // sunburst
 const SX=540,SY=580;x.save();x.beginPath();x.rect(0,0,W,H-400);x.clip();for(let i=0;i<32;i++){if(i%2)continue;const a0=i*Math.PI*2/32,a1=(i+1)*Math.PI*2/32;x.beginPath();x.moveTo(SX,SY);x.lineTo(SX+Math.cos(a0)*2200,SY+Math.sin(a0)*2200);x.lineTo(SX+Math.cos(a1)*2200,SY+Math.sin(a1)*2200);x.closePath();x.fillStyle="#FFF3A3";x.fill()}x.restore();
 // footer
 x.fillStyle="#111";x.fillRect(0,H-400,W,400);
 x.textAlign="center";
 // title sticker
 x.save();x.translate(540,190);x.rotate(-4*Math.PI/180);x.font='800 50px "Bricolage Grotesque", sans-serif';const tw=x.measureText("TIPPING THE SCALES").width+70;x.fillStyle="#111";x.beginPath();x.roundRect(-tw/2+8,-50+8,tw,84,42);x.fill();x.fillStyle="#2340FF";x.beginPath();x.roundRect(-tw/2,-50,tw,84,42);x.fill();x.lineWidth=5;x.strokeStyle="#111";x.stroke();x.fillStyle="#fff";x.fillText("TIPPING THE SCALES",0,10);x.restore();
 x.save();x.translate(560,280);x.rotate(3*Math.PI/180);x.font='700 28px "Space Mono", monospace';const gw=x.measureText(`FINDING ${DN(g.id)} OF 14`).width+40;x.fillStyle="#fff";x.beginPath();x.roundRect(-gw/2,-32,gw,50,8);x.fill();x.lineWidth=4;x.strokeStyle="#111";x.stroke();x.fillStyle="#111";x.fillText(`FINDING ${DN(g.id)} OF 14`,0,2);x.restore();
 // transfer tattoo with shadow, cut line, peeled corner
 const img=await svgImg(SCALESVG);const h=200;
 x.save();x.translate(SX,SY);x.rotate(-7*Math.PI/180);
 x.fillStyle="#111";x.beginPath();x.roundRect(-h+16,-h+16,2*h,2*h,36);x.fill();
 x.fillStyle="#fff";x.lineWidth=7;x.strokeStyle="#111";x.beginPath();x.roundRect(-h,-h,2*h,2*h,36);x.fill();x.stroke();

 if(img)x.drawImage(img,-h+50,-h+50,2*h-100,2*h-100);

 x.restore();
 star(x,210,420,56,"#2340FF");star(x,900,700,44,"#D7261E");star(x,885,400,32,"#fff");star(x,185,740,30,"#D7261E");
 // big number with offset shadow
 let fs=190;x.font=`800 ${fs}px "Bricolage Grotesque", sans-serif`;while(x.measureText(c.big).width>960&&fs>90){fs-=10;x.font=`800 ${fs}px "Bricolage Grotesque", sans-serif`}
 const by=990;x.lineJoin="round";x.lineWidth=14;x.strokeStyle="#111";x.fillStyle="#111";x.fillText(c.big,548,by+10);x.strokeText(c.big,540,by);x.fillStyle="#2340FF";x.fillText(c.big,540,by);
 // title banner
 x.font='800 58px "Bricolage Grotesque", sans-serif';const TL=wrapLines(x,g.t,900).slice(0,2);const th=TL.length*68+34;const tW=Math.min(1000,Math.max(...TL.map(l=>x.measureText(l).width))+80);
 x.save();x.translate(540,1040);x.rotate(-2*Math.PI/180);x.fillStyle="#111";x.beginPath();x.roundRect(-tW/2,0,tW,th,10);x.fill();x.fillStyle="#FFE135";TL.forEach((l,i)=>x.fillText(l,0,58+i*68));x.restore();
 // sentence card
 x.font='400 40px "Bricolage Grotesque", sans-serif';const L=wrapLines(x,c.line,880).slice(0,5);const cy0=1040+th+36,ch=L.length*54+46;
 x.fillStyle="#111";x.beginPath();x.roundRect(70+10,cy0+10,940,ch,14);x.fill();x.fillStyle="#fff";x.beginPath();x.roundRect(70,cy0,940,ch,14);x.fill();x.lineWidth=5;x.strokeStyle="#111";x.stroke();
 x.fillStyle="#111";L.forEach((l,i)=>x.fillText(l,540,cy0+58+i*54));
 // footer
 x.fillStyle="#FFE135";x.font='800 40px "Bricolage Grotesque", sans-serif';x.fillText("See all 14 findings",540,H-326);
 x.fillStyle="#fff";x.font='700 22px "Space Mono", monospace';x.fillText("Recorded diagnoses, not everyone who has the condition.",540,H-278);
 x.fillStyle="#FFE135";x.font='700 24px "Space Mono", monospace';x.fillText("Data: Public Health Agency of Canada, CCDSS · By Emma Branch",540,H-238);
 return cv.toDataURL("image/png");}

async function makeSquare(g){const c=CARDS[g.id];const W=1080,H=1080;const cv=document.createElement("canvas");cv.width=W;cv.height=H;const x=cv.getContext("2d");
 try{await document.fonts.load('800 100px "Bricolage Grotesque"');await document.fonts.load('700 20px "Space Mono"')}catch(e){}
 x.fillStyle="#FFE135";x.fillRect(0,0,W,H);const FB=170;
 const SX=800,SY=300;x.save();x.beginPath();x.rect(0,0,W,H-FB);x.clip();for(let i=0;i<32;i+=2){const a0=i*Math.PI*2/32,a1=(i+1)*Math.PI*2/32;x.beginPath();x.moveTo(SX,SY);x.lineTo(SX+Math.cos(a0)*2000,SY+Math.sin(a0)*2000);x.lineTo(SX+Math.cos(a1)*2000,SY+Math.sin(a1)*2000);x.closePath();x.fillStyle="#FFF3A3";x.fill()}x.restore();
 x.fillStyle="#111";x.fillRect(0,H-FB,W,FB);
 // title sticker
 x.textAlign="center";x.save();x.translate(270,95);x.rotate(-4*Math.PI/180);x.font='800 40px "Bricolage Grotesque", sans-serif';const tw=x.measureText("TIPPING THE SCALES").width+56;x.fillStyle="#111";x.beginPath();x.roundRect(-tw/2+7,-40+7,tw,68,34);x.fill();x.fillStyle="#2340FF";x.beginPath();x.roundRect(-tw/2,-40,tw,68,34);x.fill();x.lineWidth=5;x.strokeStyle="#111";x.stroke();x.fillStyle="#fff";x.fillText("TIPPING THE SCALES",0,8);x.restore();
 x.save();x.translate(250,168);x.rotate(3*Math.PI/180);x.font='700 24px "Space Mono", monospace';const gw=x.measureText(`FINDING ${DN(g.id)} OF 14`).width+36;x.fillStyle="#fff";x.beginPath();x.roundRect(-gw/2,-28,gw,44,8);x.fill();x.lineWidth=4;x.strokeStyle="#111";x.stroke();x.fillStyle="#111";x.fillText(`FINDING ${DN(g.id)} OF 14`,0,2);x.restore();
 // tattoo transfer
 const img=await svgImg(SCALESVG);const h=165;x.save();x.translate(SX,SY);x.rotate(-7*Math.PI/180);
 x.fillStyle="#111";x.beginPath();x.roundRect(-h+14,-h+14,2*h,2*h,30);x.fill();
 x.fillStyle="#fff";x.lineWidth=6;x.strokeStyle="#111";x.beginPath();x.roundRect(-h,-h,2*h,2*h,30);x.fill();x.stroke();

 if(img)x.drawImage(img,-h+40,-h+40,2*h-80,2*h-80);
x.restore();
 star(x,600,110,40,"#2340FF");star(x,1010,520,34,"#D7261E");star(x,1000,95,26,"#fff");
 // big number (left)
 x.textAlign="left";let fs=170;x.font=`800 ${fs}px "Bricolage Grotesque", sans-serif`;while(x.measureText(c.big).width>540&&fs>70){fs-=10;x.font=`800 ${fs}px "Bricolage Grotesque", sans-serif`}
 const by=390;x.lineJoin="round";x.lineWidth=12;x.strokeStyle="#111";x.fillStyle="#111";x.fillText(c.big,66,by+9);x.strokeText(c.big,60,by);x.fillStyle="#2340FF";x.fillText(c.big,60,by);
 // title banner
 x.font='800 50px "Bricolage Grotesque", sans-serif';const TL=wrapLines(x,g.t,900).slice(0,2);const th=TL.length*60+30;const tW=Math.max(...TL.map(l=>x.measureText(l).width))+70;
 x.save();x.translate(60,520);x.rotate(-2*Math.PI/180);x.fillStyle="#111";x.beginPath();x.roundRect(0,0,tW,th,10);x.fill();x.fillStyle="#FFE135";TL.forEach((l,i)=>x.fillText(l,35,50+i*60));x.restore();
 // sentence card
 x.font='400 36px "Bricolage Grotesque", sans-serif';const L=wrapLines(x,c.line,880).slice(0,4);const cy0=520+th+34,ch=L.length*48+40;
 x.fillStyle="#111";x.beginPath();x.roundRect(68,cy0+8,950,ch,12);x.fill();x.fillStyle="#fff";x.beginPath();x.roundRect(60,cy0,950,ch,12);x.fill();x.lineWidth=5;x.strokeStyle="#111";x.stroke();
 x.fillStyle="#111";L.forEach((l,i)=>x.fillText(l,94,cy0+52+i*48));
 // footer
 x.fillStyle="#FFE135";x.font='800 36px "Bricolage Grotesque", sans-serif';x.fillText("See all 14 findings",60,H-110);
 x.fillStyle="#fff";x.font='700 20px "Space Mono", monospace';x.fillText("Recorded diagnoses, not everyone who has the condition.",60,H-70);
 x.fillStyle="#FFE135";x.fillText("Data: Public Health Agency of Canada, CCDSS · By Emma Branch",60,H-38);
 return cv.toDataURL("image/png");}
async function makeCard(g,fmt){if(fmt=="story")return makeStory(g);return makeSquare(g);const c=CARDS[g.id];const W=1080,H=fmt=="story"?1920:1080,ST=fmt=="story";const cv=document.createElement("canvas");cv.width=W;cv.height=H;const x=cv.getContext("2d");
 try{await document.fonts.load('800 100px "Bricolage Grotesque"');await document.fonts.load('700 20px "Space Mono"')}catch(e){}
 x.fillStyle="#FFE135";x.fillRect(0,0,W,H);
 const FB=ST?420:150;x.fillStyle="#111";x.fillRect(0,H-FB,W,FB);
 x.strokeStyle="#111";x.lineWidth=10;x.strokeRect(5,5,W-10,H-10);
 const svg=SCALESVG;const img=new Image();const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));
 await new Promise(r=>{img.onload=r;img.onerror=r;img.src=url});
 const T=ST?{cx:540,cy:560,h:200}:{cx:840,cy:250,h:150};
 x.save();x.translate(T.cx,T.cy);x.rotate(-8*Math.PI/180);x.fillStyle="#fff";x.strokeStyle="#111";x.lineWidth=6;x.beginPath();x.roundRect(-T.h,-T.h,2*T.h,2*T.h,32);x.fill();x.stroke();try{x.drawImage(img,-T.h+20,-T.h+20,2*T.h-40,2*T.h-40)}catch(e){}x.restore();URL.revokeObjectURL(url);
 x.fillStyle="#111";x.textAlign=ST?"center":"left";const X0=ST?540:70;
 const top=ST?260:100;x.font='700 26px "Space Mono", monospace';x.fillText("TIPPING THE SCALES",X0,top);
 x.font='700 22px "Space Mono", monospace';x.fillText(`FINDING ${DN(g.id)} OF 14`,X0,top+40);
 const maxBig=ST?940:590;let fs=ST?190:170;x.font=`800 ${fs}px "Bricolage Grotesque", sans-serif`;while(x.measureText(c.big).width>maxBig&&fs>80){fs-=10;x.font=`800 ${fs}px "Bricolage Grotesque", sans-serif`}
 x.fillStyle="#2340FF";x.fillText(c.big,ST?540:64,ST?1000:330);
 x.fillStyle="#111";x.font='800 64px "Bricolage Grotesque", sans-serif';const TL=wrapLines(x,g.t,ST?920:940).slice(0,2);const ty=ST?1130:500;TL.forEach((l,i)=>x.fillText(l,X0,ty+i*72));
 const ly=ty+(TL.length-1)*72+(ST?90:80);x.font=`400 ${ST?46:42}px "Bricolage Grotesque", sans-serif`;wrapLines(x,c.line,ST?900:930).slice(0,6).forEach((l,i)=>x.fillText(l,X0,ly+i*(ST?62:56)));
 x.font='700 22px "Space Mono", monospace';x.fillText("Recorded diagnoses, not everyone who has the condition.",X0,H-FB-30);
 x.fillStyle="#FFE135";x.font='700 26px "Space Mono", monospace';const fy=ST?H-FB+90:H-92;x.fillText("Data: Public Health Agency of Canada, CCDSS",X0,fy);x.fillText("By Emma Branch",X0,fy+42);
 return cv.toDataURL("image/png");}
async function shareView(g,fmt){fmt=fmt||"sq";const box=$("modal").querySelector(".mbox");const close=()=>{$("modal").style.display="none"};
 const png=await makeCard(g,fmt);const st=fmt=="story";
 box.innerHTML=`<button class="mclose" aria-label="Close">×</button><p class="eyebrow" style="background:#FFE135">Share finding ${DN(g.id)}</p><div role="group" aria-label="Card size" style="display:flex;gap:8px;margin-top:10px"><button class="share" id="fsq" aria-pressed="${!st}" style="${st?"":"background:#111;color:#FFE135"}">Square post</button><button class="share" id="fst" aria-pressed="${st}" style="${st?"background:#111;color:#FFE135":""}">Story</button></div><img src="${png}" alt="Share card, finding: ${g.t}. ${CARDS[g.id].big}. ${CARDS[g.id].line}" style="display:block;${st?"width:58%":"width:100%"};margin:10px auto;border:2px solid #111"><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="share" id="sdl" href="${png}" download="hidden-gem-${g.id}-${st?"story":"square"}.png" style="text-decoration:none">Download image</a><button class="share" id="slink">Copy link</button><button class="share" id="scite">Copy citation</button><button class="share" id="sback">Back</button></div><p class="note" id="smsg" aria-live="polite" style="min-height:1.2em"></p><details class="note"><summary>Citation for journalists and researchers</summary><p style="user-select:all">${CITE(g)}</p></details>`;
 box.querySelector(".mclose").onclick=close;
 const msg=t=>{$("smsg").textContent=t;setTimeout(()=>$("smsg").textContent="",2500)};
 const cp=t=>{(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>msg("Copied!"),()=>msg("Couldn't copy. Select the text below instead."))};
 $("slink").onclick=()=>cp(gemLink(g));$("scite").onclick=()=>cp(CITE(g));$("sback").onclick=()=>openGem(g.id);
 $("fsq").onclick=()=>shareView(g,"sq");$("fst").onclick=()=>shareView(g,"story");$(st?"fst":"fsq").focus();}
function openGem(id){const g=GEMS.find(x=>x.id==id);
 $("modal").innerHTML=`<div class="mbox" role="dialog" aria-modal="true" aria-labelledby="mt"><button class="mclose" aria-label="Close">×</button><p class="eyebrow" style="background:#FFE135">Finding ${DN(g.id)} of 14</p><h2 id="mt">${g.t}</h2><p>${g.x}</p>${g.why?`<p class="note">${g.why}</p>`:""}${g.ideas?`<p class="note" style="margin-bottom:2px"><b>Ideas to explore (not tested):</b></p><ul class="note" style="margin-top:0;padding-left:1.1rem">${g.ideas.map(t=>`<li>${t}</li>`).join("")}</ul><p class="note">Know more about this? We'd love to hear from you.</p>`:""}<p class="note">Numbers checked against the CCDSS data. Reasons are from published research and are possible explanations, not proof.</p><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px"><button class="share" id="mgo">Show me in the charts</button><button class="share" id="mshare">Share this</button><button class="share" id="mok">Close</button></div></div>`;
 $("modal").style.display="flex";const close=()=>{$("modal").style.display="none"};
 $("modal").querySelector(".mclose").onclick=close;$("mok").onclick=close;$("mshare").onclick=()=>shareView(g);$("mgo").onclick=()=>{Object.assign(S,g.s);close();go(GEMPAGE[g.id]||"explore")};
 $("modal").onclick=e=>{if(e.target.id=="modal")close()};document.onkeydown=e=>{if(e.key=="Escape"&&$("modal").style.display=="flex")close()};$("mgo").focus();}
const mk=id=>"";
function wireMk(root){root.querySelectorAll("[data-gem]").forEach(b=>{b.onclick=e=>{e.stopPropagation();openGem(+b.dataset.gem)}})}
function drawSheet(){}
const ARMPATH="M60 52 C180 34 380 70 520 86 L572 84 C588 70 610 48 630 44 Q650 40 652 54 Q653 66 640 74 C628 82 630 92 652 98 L716 98 Q732 98 732 109 Q732 120 720 120 L732 121 Q748 121 748 132 Q748 143 734 143 L728 144 Q742 144 742 155 Q742 166 728 166 L708 167 Q720 167 720 176 Q720 186 706 186 L640 190 C600 194 560 184 520 178 C380 196 180 220 60 210 C18 206 18 56 60 52 Z";
const SLOTS=[[92,94,-8],[158,90,6],[224,94,-5],[290,98,8],[356,104,-6],[422,110,5],[122,164,7],[188,166,-7],[254,166,5],[320,162,-8],[386,158,6],[452,152,-5],[496,128,9],[598,142,-10]];
let TONE="#E8B998";
function armSVG(){const W=760,H=270;let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><clipPath id="armclip"><path d="${ARMPATH}"/></clipPath><pattern id="adots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1" fill="#111"/></pattern></defs><rect width="${W}" height="${H}" fill="#FFE135"/>`;
 s+=`<path d="${ARMPATH}" fill="${TONE}"/>`;
 s+=`<g clip-path="url(#armclip)"><path d="M20 196 C180 214 380 186 520 170 C580 178 640 182 760 176 L760 270 L0 270 Z" fill="#000" opacity=".13"/><path d="M40 56 C180 40 380 74 520 90 C570 88 610 92 760 100 L760 0 L0 0 Z" fill="#fff" opacity=".16"/><path d="M20 192 C180 210 380 182 520 166 L520 200 L20 220 Z" fill="url(#adots)" opacity=".18"/></g>`;
 s+=`<path d="${ARMPATH}" fill="none" stroke="#111" stroke-width="5" stroke-linejoin="round"/>`;
 // creases, knuckles, nails
 s+=`<g fill="none" stroke="#111" stroke-linecap="round" opacity=".55"><path d="M48 104 C40 120 40 140 48 156" stroke-width="3"/><path d="M528 104 C522 124 522 146 528 164" stroke-width="2.5"/><path d="M540 108 C535 126 535 144 540 160" stroke-width="2"/><path d="M664 120 L718 120 M672 143 L730 143 M668 166 L724 166" stroke-width="3"/><path d="M650 104 q6 4 0 9 M656 126 q6 4 0 9 M654 149 q6 4 0 9 M648 171 q5 4 0 8" stroke-width="2.4"/><path d="M612 66 q8 6 2 14" stroke-width="2.4"/></g>`;
 s+=`<g fill="#fff" opacity=".55"><path d="M720 103 q8 0 8 6 q0 6-8 6 z"/><path d="M736 126 q8 0 8 6 q0 6-8 6 z"/><path d="M728 149 q8 0 8 6 q0 6-8 6 z"/><path d="M708 171 q7 0 7 5 q0 5-7 5 z"/><path d="M636 50 q8 -2 9 5 q0 5 -7 6 z"/></g>`;
 SLOTS.forEach(([x,y,r],i)=>{const id=i+1;if(GOT.has(id)){const dk=["#8D5A3B","#5A3826"].includes(TONE);s+=`<g transform="rotate(${r} ${x} ${y})">`+(dk?`<rect x="${x-27}" y="${y-27}" width="54" height="54" rx="10" fill="#fff" opacity=".22"/>`:"")+ICONS[GEMS[i].k].replace('<svg ',`<svg x="${x-29}" y="${y-29}" width="58" height="58" `).replace(/id="d"/g,`id="d${id}"`).replace(/url\(#d\)/g,`url(#d${id})`)+`</g>`}else{s+=`<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="#111" stroke-width="1.6" stroke-dasharray="3 5" opacity=".28"/>`}});
 s+=`<text x="380" y="254" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="17" fill="#111">My sex gap tattoos: ${GOT.size} of 14 found</text></svg>`;return s;}
function drawArm(){}
const FINDS=[
 {big:"1 in 2",t:"girls for every boy in new autism diagnoses, up from 1 in 4 in 2000-01"},
 {big:"1.25×",t:"more stroke recorded in women than in men aged 20 to 34"},
 {big:"5.3×",t:"more osteoporosis recorded in females than males in New Brunswick (Canada: 3.5×)"}];
if($("finds")){$("finds").innerHTML=FINDS.map((f,i)=>`<button class="stat-box find" data-i="${i}"><span class="num">${f.big}</span><span class="lab">${f.t}</span></button>`).join("");}
const FG=[10,6,1];document.querySelectorAll(".find").forEach(b=>b.onclick=()=>openGem(FG[+b.dataset.i]));
let busy=false;function gumball(){if(busy)return;busy=true;const g=document.querySelector(".gum");const left=GEMS.filter(x=>!GOT.has(x.id));const pick=(left.length?left:GEMS)[Math.floor(Math.random()*(left.length||GEMS.length))];
 const cols=["#D7261E","#F2B705","#2E6FD6","#2E8B57","#F49AA6","#FF8A3D"];g.querySelector(".outball").setAttribute("fill",cols[Math.floor(Math.random()*cols.length)]);
 const still=matchMedia("(prefers-reduced-motion: reduce)").matches;g.classList.remove("spin","drop");void g.getBoundingClientRect();g.classList.add("spin");
 setTimeout(()=>g.classList.add("drop"),still?0:600);setTimeout(()=>{openGem(pick.id);g.classList.remove("spin","drop");busy=false;},still?150:1250);}

drawSheet();drawArm();if($("csv1")){$("csv1").onclick=csvRatios;$("csv2").onclick=csvAge;$("sitecite").textContent=SITECITE;$("copycite").onclick=()=>{(navigator.clipboard?navigator.clipboard.writeText(SITECITE):Promise.reject()).then(()=>{$("citemsg").textContent="Copied!"},()=>{$("citemsg").textContent="Select the text to copy."})}}
if($("deepm")){document.querySelectorAll("#deepm button").forEach(b=>b.onclick=()=>{DM=+b.dataset.m;drawDeep()});document.querySelectorAll(".dcsv").forEach(b=>b.onclick=()=>deepCSV(+b.dataset.csv))}
const H0=new URLSearchParams(location.hash.slice(1));drawFindings();drawDeep();try{const gh=+H0.get("gem");if(gh>=1&&gh<=14)setTimeout(()=>openGem(gh),300)}catch(e){}


draw();

})();
