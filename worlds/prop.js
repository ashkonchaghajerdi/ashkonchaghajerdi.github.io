/* Viridis UAV world: a 3D propeller (software renderer, Canvas 2D) you reshape by dragging a blade, scored by a simplified BEM model */
(function(){
let S=null;
const W={mount(el,api){S=build(el,api);},unmount(){if(S){S.stop();S=null;}}};
window.WORLDS=window.WORLDS||{};window.WORLDS["prop"]=W;

/* ---------- simplified blade element momentum model (toy) ---------- */
const RHO=1.2,NB=2,LA=5.7,IN=0.0254,R0=.15;
const M={kv:900,v:14.8,r:.075,i0:.7,imax:30,hover:650}; // sample motor
const LIM={D:[7,12],P:[2,10],ch:[.08,.25],tp:[.3,1]};
const chordAt=(g,r)=>g.ch*(1-(1-g.tp)*(r-R0)/(1-R0));
const betaAt=(g,r)=>Math.atan(g.P*IN/(2*Math.PI*r*g.D*IN/2));
function coef(g){const N=18,dr=(1-R0)/N;let CT=0,CP=0;
  for(let i=0;i<N;i++){const r=R0+(i+.5)*dr,th=betaAt(g,r),s=NB*chordAt(g,r)/Math.PI;let F=1,l=0;
    for(let k=0;k<4;k++){l=(s*LA/(16*F))*(Math.sqrt(1+32*F*th*r/(s*LA))-1);const f=(NB/2)*(1-r)/Math.max(l,1e-4);F=Math.max(.05,(2/Math.PI)*Math.acos(Math.exp(-f)));}
    const ph=l/r,al=th-ph,stl=.2,cl=LA*Math.min(al,stl)-(al>stl?(al-stl)*3:0),cd=.011+1.2*al*al+(al>stl?(al-stl)*1.5:0);
    CT+=.5*s*r*r*(cl*Math.cos(ph)-cd*Math.sin(ph))*dr;CP+=.5*s*r*r*r*(cl*Math.sin(ph)+cd*Math.cos(ph))*dr;}
  return{CT,CP};}
function evalProp(g){const m=M,{CT,CP}=coef(g),R=g.D*IN/2,kT=CT*RHO*Math.PI*R**4,kQ=CP*RHO*Math.PI*R**5,kv=m.kv*2*Math.PI/60,Kt=1/kv;
  const Th=m.hover*9.81/1000,w=Math.sqrt(Th/kT),I=kQ*w*w/Kt+m.i0,V=I*m.r+w/kv;
  const a=kQ*m.r/Kt,b=1/kv,c=m.i0*m.r-m.v,wf=(-b+Math.sqrt(b*b-4*a*c))/(2*a),If=kQ*wf*wf/Kt+m.i0,Tf=kT*wf*wf/9.81*1000;
  return{eff:m.hover/(V*I),ok:V<m.v&&If<=m.imax&&Tf>=2*m.hover,over:If>m.imax||V>=m.v};}
const score=e=>e.ok?e.eff:e.eff*.5-5;
const clampG=g=>{for(const k in LIM)g[k]=Math.min(LIM[k][1],Math.max(LIM[k][0],g[k]));return g;};
const STOCK=(function(){let b=null;for(let D=7;D<=12;D++)for(let P=2;P<=10;P+=.5){const g={D,P,ch:.14,tp:.55},e=evalProp(g);if(e.ok&&(!b||e.eff>b.e.eff))b={g,e};}return b;})();
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
const gauss=R=>Math.sqrt(-2*Math.log(R()+1e-9))*Math.cos(6.2832*R());
function hexA(h,a){const n=parseInt(h.slice(1),16);return`rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;}
function optimizer(seed,start){const R=rng(seed),N=3000;let best={g:{...start},s:score(evalProp(start))};const sb=score(STOCK.e);if(sb>best.s)best={g:{...STOCK.g},s:sb};
  let n=0;return{N,get n(){return n;},best:()=>best,step(k){let cand=null;for(let i=0;i<k&&n<N;i++,n++){let g;
    if(n<N*.45)g={D:7+R()*5,P:2+R()*8,ch:.08+R()*.17,tp:.3+R()*.7};
    else{const T=1-n/N,b=best.g;g=clampG({D:b.D+gauss(R)*T*.8,P:b.P+gauss(R)*T*1.2,ch:b.ch+gauss(R)*T*.03,tp:b.tp+gauss(R)*T*.12});}
    const s=score(evalProp(g));cand=g;if(s>best.s)best={g,s};}return cand;}};}
// opening design: partway from the stock prop toward the optimum, so it already beats stock but leaves room
const OPEN=(function(){const o=optimizer(7,STOCK.g);while(o.n<o.N)o.step(500);const b=o.best().g;
  for(let t=.1;t<=1;t+=.05){const g={};for(const k in b)g[k]=STOCK.g[k]+(b[k]-STOCK.g[k])*t;const e=evalProp(g);if(e.ok&&e.eff>STOCK.e.eff*1.008)return g;}return{...b};})();

/* ---------- tiny 3D helpers ---------- */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];};
const LIGHT=norm([-.45,.35,.85]);

/* one blade along +x, leading edge toward +y (direction of spin), lofted from cambered airfoil sections */
function bladeMesh(g,NS,H){const Rt=g.D/12,xs=[];for(let k=0;k<=H;k++)xs.push((1-Math.cos(Math.PI*k/H))/2);
  const ring=[];for(let k=H;k>=0;k--)ring.push([xs[k],1]);for(let k=1;k<H;k++)ring.push([xs[k],-1]); // upper TE->LE, lower LE->TE
  const RN=ring.length,P=[],REF=[],LE=[],TE=[];
  for(let i=0;i<=NS;i++){const s=i/NS,rn=.05+(1.02-.05)*(1-(1-s)*(1-s*.35)),r=Math.min(1,rn),shank=r<R0?.55+.45*(r-.05)/(R0-.05):1,tip=r>.84?Math.max(.1,Math.sqrt(Math.max(0,1-((r-.84)/.16)**2))):1;
    const c=chordAt(g,Math.max(R0,r))*Rt*tip*shank,be=betaAt(g,Math.max(R0,r)),cb=Math.cos(be),sb=Math.sin(be),T=(r<R0?.2:.12-.055*s)*(.6+.4*tip),sw=.07*r*r*Rt,rw=r*Rt;
    const at=(xa,ya)=>{const u=(xa-.3)*c,v=ya*c;return[rw,-u*cb-v*sb-sw,-u*sb+v*cb];};
    ring.forEach(([x,side])=>{const yc=x<.4?.04/.16*(.8*x-x*x):.04/.36*(.2+.8*x-x*x),yt=5*T*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4);
      P.push(at(x,yc+side*yt));REF.push(at(x,yc));});
    LE.push(at(0,0));TE.push(at(1,0));}
  const F=[];for(let i=0;i<NS;i++)for(let j=0;j<RN;j++){const a=i*RN+j,b=i*RN+(j+1)%RN;F.push([a,a+RN,b+RN,b]);}
  const cap=[];for(let j=RN-1;j>=0;j--)cap.push(NS*RN+j);F.push(cap);
  return{P,REF,F,LE,TE,tipR:Rt};}
function cylinder(out,r,z0,z1,n,base,spinA,capTop){const pts=k=>{const a=spinA+k/n*6.2832;return[r*Math.cos(a),r*Math.sin(a)];};
  for(let k=0;k<n;k++){const p=pts(k),q=pts(k+1),m=pts(k+.5);out.push({v:[[p[0],p[1],z0],[q[0],q[1],z0],[q[0],q[1],z1],[p[0],p[1],z1]],n:norm([m[0],m[1],0]),base});}
  if(capTop){const v=[];for(let k=n;k>0;k--){const p=pts(k);v.push([p[0],p[1],z1]);}out.push({v,n:[0,0,1],base});}}

/* ---------- world ---------- */
function build(el,api){
const AC=api.color||"#9ad1ff",RM=!!api.reduceMotion,GOOD="#8af0a8",BAD="#ffb38a",ACR=[154,209,255];
el.innerHTML=`<style>
.w-prop{position:absolute;inset:0;background:radial-gradient(110% 85% at 50% 55%,#0c2a4c 0%,#061a31 45%,#020914 100%);color:#dceeff;font-family:var(--f);overflow:hidden;--a:${AC}}
.w-prop canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:move}
.w-prop canvas.onb{cursor:grab}.w-prop canvas.grab{cursor:grabbing}
.w-prop canvas:focus-visible{outline:2px solid var(--a);outline-offset:-6px}
.w-prop .tt{position:absolute;top:84px;left:32px;pointer-events:none;max-width:calc(100% - 64px)}
.w-prop h2{font-family:var(--f);font-weight:750;font-stretch:75%;font-size:clamp(36px,5vw,72px);letter-spacing:-.04em;line-height:.9;color:#fff}
.w-prop .tt p{font-family:var(--s);font-style:italic;font-size:22px;color:#8fb2d3;margin-top:8px}
.w-prop .sc{position:absolute;right:40px;bottom:34px;text-align:right;pointer-events:none}
.w-prop .num{font-family:var(--f);font-weight:750;font-stretch:75%;font-size:clamp(56px,8vw,112px);letter-spacing:-.04em;line-height:.85;transition:color .4s}
.w-prop .cap{font-family:var(--s);font-style:italic;font-size:20px;color:#8fb2d3;margin-top:6px}
.w-prop .opt{position:absolute;left:32px;bottom:52px;min-height:44px;padding:0 20px;font-family:var(--f);font-size:15px;font-weight:600;border-radius:999px;background:rgba(154,209,255,.1);color:#dceeff;border:1px solid rgba(154,209,255,.25);cursor:pointer}
.w-prop .opt:hover{background:rgba(154,209,255,.18)}.w-prop .opt:disabled{opacity:.5;cursor:default}
.w-prop .opt:focus-visible{outline:2px solid var(--a);outline-offset:3px}
.w-prop .sl{position:absolute;left:32px;bottom:112px;display:grid;gap:14px;width:min(300px,calc(100% - 64px));padding:16px 18px;border-radius:14px;background:rgba(6,26,49,.55);border:1px solid rgba(154,209,255,.14);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.w-prop .sl label{display:grid;gap:6px;font-size:14px;color:#a9c6e2}
.w-prop .sl label span{display:flex;justify-content:space-between}
.w-prop .sl b{font-weight:600;color:#fff;font-variant-numeric:tabular-nums}
.w-prop .sl input{width:100%;accent-color:var(--a);height:24px;cursor:pointer}
.w-prop .sl input:disabled{opacity:.5}
.w-prop .demo{position:absolute;left:32px;bottom:20px;font-size:12px;color:#5f7f9e;pointer-events:none}
@media (max-width:720px){.w-prop .tt{left:20px;top:80px}.w-prop .tt p{font-size:19px}
 .w-prop .sc{right:20px;bottom:92px}.w-prop .opt{left:20px;bottom:40px}.w-prop .sl{left:20px;bottom:96px;width:calc(100% - 40px);padding:12px 14px;gap:8px}.w-prop .sc{bottom:250px!important}.w-prop .sl label{font-size:13px}.w-prop .demo{left:20px;bottom:14px}.w-prop .cap{font-size:17px}}
</style>
<div class="w-prop"><canvas aria-label="3D propeller. Drag a blade to reshape it, drag the background to look around. Arrow keys change length and pitch."></canvas>
<div class="tt"><h2>Viridis UAV</h2><p>Custom props for the motor you already have.</p></div>
<div class="sc" aria-live="polite"><div class="num"></div><div class="cap"></div></div>
<div class="sl"><label><span>Length <b class="vD"></b></span><input type="range" class="iD" min="7" max="12" step="0.1"></label><label><span>Pitch <b class="vP"></b></span><input type="range" class="iP" min="2" max="10" step="0.1"></label></div>
<button class="opt">Let the optimizer try</button>
<div class="demo">Toy model: simplified BEM, sample motor.</div></div>`;
const root=el.querySelector(".w-prop"),cv=root.querySelector("canvas"),ctx=cv.getContext("2d"),$=s=>root.querySelector(s);
let w=0,h=0,dpr=1,raf=0,last=performance.now(),ang=.5,omega=RM?0:5,mob=false,cx=0,cy=0,Fpx=300,NS=20,H=7;
let yaw=-1.05,el_=.6,idle=0,g={...OPEN},ev=evalProp(g),drag=null,opt=null,flash=0,mesh=null,mkey="",outlines=[];
const cam={p:[0,0,0],R:[1,0,0],U:[0,1,0],Fw:[0,0,1]},TGT=[0,0,-.06],DIST=3.6;
function resize(){dpr=Math.min(2,devicePixelRatio||1);w=root.clientWidth;h=root.clientHeight;cv.width=w*dpr|0;cv.height=h*dpr|0;mob=w<720;
  NS=mob?13:20;H=mob?5:7;mkey="";cx=w/2;cy=mob?h*.47:h*.5;Fpx=(mob?Math.min(w*.42,h*.3):Math.min(w*.3,h*.42))*DIST*1.02;if(RM||!raf)draw();}
addEventListener("resize",resize);
function setCam(){const ce=Math.cos(el_),p=[TGT[0]+DIST*ce*Math.cos(yaw),TGT[1]+DIST*ce*Math.sin(yaw),TGT[2]+DIST*Math.sin(el_)];
  cam.p=p;cam.Fw=norm(sub(TGT,p));cam.R=norm(cross(cam.Fw,[0,0,1]));cam.U=cross(cam.R,cam.Fw);}
const proj=q=>{const d=sub(q,cam.p),z=dot(d,cam.Fw);return[cx+Fpx*dot(d,cam.R)/z,cy-Fpx*dot(d,cam.U)/z,z];};
function planeHit(sx,sy){const d=norm([0,1,2].map(i=>cam.R[i]*(sx-cx)/Fpx-cam.U[i]*(sy-cy)/Fpx+cam.Fw[i]));if(Math.abs(d[2])<1e-3)return null;const t=-cam.p[2]/d[2];return t>0?[cam.p[0]+d[0]*t,cam.p[1]+d[1]*t]:null;}
function syncS(){for(const k of ["D","P"]){const i=$(".i"+k);if(document.activeElement!==i)i.value=g[k];$(".v"+k).textContent=g[k].toFixed(1)+" in";i.disabled=!!opt;}}
function setNum(){syncS();const d=(ev.eff/STOCK.e.eff-1)*100,n=$(".num");
  if(!ev.ok){n.textContent=ev.over?"Overload":"Too weak";n.style.color=BAD;$(".cap").textContent=ev.over?"this shape overloads the motor":"not enough thrust to climb";return;}
  n.textContent=(d>=0?"+":"−")+Math.abs(d).toFixed(1)+"%";n.style.color=d>0?GOOD:BAD;$(".cap").textContent="efficiency vs the best stock prop";}
function update(){clampG(g);ev=evalProp(g);setNum();if(RM)draw();}

/* ---- interaction: drag a blade to reshape, drag the background to orbit ---- */
const pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
const hitBlade=(x,y)=>{for(let b=0;b<NB;b++)if(outlines[b]&&inPoly(x,y,outlines[b]))return b;return -1;};
cv.addEventListener("pointerdown",e=>{const[x,y]=pt(e),b=opt?-1:hitBlade(x,y);idle=0;cv.setPointerCapture(e.pointerId);
  if(b<0){drag={id:e.pointerId,orbit:1,x,y};return;}
  const p=planeHit(x,y);drag={id:e.pointerId,bi:b,p,to:p?Math.atan2(p[1],p[0])-b*Math.PI:ang};cv.classList.add("grab");if(RM)draw();});
cv.addEventListener("pointermove",e=>{const[x,y]=pt(e);
  if(!drag){cv.classList.toggle("onb",!opt&&hitBlade(x,y)>=0);return;}if(e.pointerId!==drag.id)return;idle=0;
  if(drag.orbit){yaw-=(x-drag.x)*.006;el_=Math.min(1.15,Math.max(.32,el_+(y-drag.y)*.004));drag.x=x;drag.y=y;if(RM)draw();return;}
  const p=planeHit(x,y);if(!p||!drag.p){drag.p=p;return;}const a=ang+drag.bi*Math.PI,dx=p[0]-drag.p[0],dy=p[1]-drag.p[1];drag.p=p;
  g.D+=(dx*Math.cos(a)+dy*Math.sin(a))*12;g.P+=(-dx*Math.sin(a)+dy*Math.cos(a))*8;update();});
const up=e=>{if(!drag||e.pointerId!==drag.id)return;drag=null;cv.classList.remove("grab");if(RM)draw();};
cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
cv.tabIndex=0;
cv.addEventListener("keydown",e=>{const k={ArrowUp:["D",.2],ArrowDown:["D",-.2],ArrowRight:["P",.2],ArrowLeft:["P",-.2]}[e.key];if(!k)return;e.preventDefault();g[k[0]]+=k[1];update();});
let slid=false;const unslide=()=>{if(!root.querySelector(".sl input:focus"))slid=false;};
[["D",".iD"],["P",".iP"]].forEach(([k,c])=>{const i=$(c);
  i.addEventListener("input",e=>{if(opt)return;slid=true;g[k]=+e.target.value;idle=0;update();});
  i.addEventListener("pointerdown",()=>{slid=true;});i.addEventListener("focus",()=>{slid=true;});
  i.addEventListener("pointerup",()=>{slid=false;});i.addEventListener("pointercancel",()=>{slid=false;});i.addEventListener("blur",()=>{slid=false;});});
$(".opt").onclick=()=>{if(opt)return;opt=optimizer(Date.now()&0xffff,g);$(".opt").disabled=true;if(RM){while(opt.n<opt.N)opt.step(500);finish();}};
function finish(){g={...opt.best().g};opt=null;$(".opt").disabled=false;flash=1;update();}

/* ---- renderer ---- */
function shade(n,c,base){const v=norm(sub(cam.p,c)),nv=dot(n,v);if(nv<=0)return null;
  const di=Math.max(0,dot(n,LIGHT)),hv=norm([LIGHT[0]+v[0],LIGHT[1]+v[1],LIGHT[2]+v[2]]),sp=Math.pow(Math.max(0,dot(n,hv)),16)*.5,rim=Math.pow(1-nv,3)*.85,sea=Math.max(0,-n[2])*.22;
  return[0,1,2].map(i=>Math.min(255,base[i]*(.16+.9*di)+255*sp+ACR[i]*rim+[30,70,110][i]*sea)|0);}
function ellipse(r,z,steps){const o=[];for(let k=0;k<steps;k++){const a=k/steps*6.2832;o.push(proj([r*Math.cos(a),r*Math.sin(a),z]));}return o;}
function path(P){ctx.beginPath();P.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();}
function draw(){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);setCam();
  const key=[g.D,g.P,g.ch,g.tp].map(v=>v.toFixed(3)).join()+NS;if(key!==mkey){mesh=bladeMesh(g,NS,H);mkey=key;}
  const Rt=mesh.tipR,spin=Math.min(1,omega/5),o=proj(TGT);
  // shadow far below, then instrument rings in the disc plane
  const sh=ellipse(Rt*.95,-1.1,40);path(sh);const sg=ctx.createRadialGradient(o[0],(sh[10][1]+sh[30][1])/2,0,o[0],(sh[10][1]+sh[30][1])/2,Fpx*Rt/DIST);sg.addColorStop(0,"rgba(0,4,12,.32)");sg.addColorStop(1,"rgba(0,4,12,0)");ctx.fillStyle=sg;ctx.fill();
  ctx.lineWidth=1;for(let d=7;d<=12;d++){path(ellipse(d/12,0,72));ctx.strokeStyle=`rgba(154,209,255,${d===12?.16:.07})`;ctx.stroke();}
  ctx.strokeStyle="rgba(154,209,255,.16)";for(let k=0;k<72;k++){const a=k/72*6.2832,l=k%6?.03:.07,p=proj([1.06*Math.cos(a),1.06*Math.sin(a),0]),q=proj([(1.06+l)*Math.cos(a),(1.06+l)*Math.sin(a),0]);ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.stroke();}
  const win=ev.ok&&ev.eff>STOCK.e.eff,disc=ellipse(Rt,0,72);path(disc);const dg=ctx.createRadialGradient(o[0],o[1],0,o[0],o[1],Fpx*Rt/DIST*1.1);
  dg.addColorStop(0,hexA(AC,0));dg.addColorStop(.75,hexA(AC,.04+.08*spin+.18*flash));dg.addColorStop(1,hexA(AC,.01));ctx.fillStyle=dg;ctx.fill();
  ctx.setLineDash([4,6]);ctx.strokeStyle=hexA(win?GOOD:AC,.4+.5*flash);ctx.stroke();ctx.setLineDash([]);
  // collect faces: blades, hub, motor bell, nut
  const faces=[],rot=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a),p[2]];outlines=[];
  const BB=[44,74,104],HB=[70,92,116],MB=[48,64,86];
  for(let b=0;b<NB;b++){const a=ang+b*Math.PI,P=mesh.P.map(p=>rot(p,a)),RF=mesh.REF.map(p=>rot(p,a)),SP=P.map(proj);
    mesh.F.forEach(f=>{const v=f.map(i=>P[i]),c=[0,0,0],rc=[0,0,0];f.forEach(i=>{for(let k=0;k<3;k++){c[k]+=P[i][k]/f.length;rc[k]+=RF[i][k]/f.length;}});
      let n=norm(cross(sub(v[1],v[0]),sub(v[v.length-1],v[0])));if(dot(n,sub(c,rc))<0)n=[-n[0],-n[1],-n[2]];
      faces.push({s:f.map(i=>SP[i]),c,n,base:drag&&drag.bi===b?[60,98,138]:BB,v:null});});
    const le=mesh.LE.map(p=>proj(rot(p,a))),te=mesh.TE.map(p=>proj(rot(p,a)));outlines[b]=le.concat(te.reverse());}
  const hub=[];cylinder(hub,.13,-.3,-.045,28,MB,0,true);cylinder(hub,.075,-.045,.045,22,HB,ang,true);cylinder(hub,.034,.045,.095,6,[150,170,190],ang,true);
  hub.forEach(f=>{const c=[0,0,0];f.v.forEach(p=>{for(let k=0;k<3;k++)c[k]+=p[k]/f.v.length;});faces.push({s:f.v.map(proj),c,n:f.n,base:f.base});});
  // motion: translucent ghosts of the blade planform trailing the spin
  if(spin>.05){ctx.globalCompositeOperation="lighter";const K=10;for(let k=1;k<=K;k++){const t=k/K;ctx.fillStyle=hexA(AC,.07*spin*(1-t)**1.5);
      for(let b=0;b<NB;b++){const a=ang+b*Math.PI-1.1*spin*t;path(mesh.LE.map(p=>proj(rot(p,a))).concat(mesh.TE.map(p=>proj(rot(p,a))).reverse()));ctx.fill();}}ctx.globalCompositeOperation="source-over";}
  // painter's algorithm: cull, shade, sort far to near
  const vis=[];faces.forEach(f=>{const col=shade(f.n,f.c,f.base);if(!col)return;f.col=col;f.z=dot(sub(f.c,cam.p),cam.Fw);vis.push(f);});
  vis.sort((a,b)=>b.z-a.z);ctx.lineJoin="round";ctx.lineWidth=.8;
  vis.forEach(f=>{path(f.s);const c=`rgb(${f.col[0]},${f.col[1]},${f.col[2]})`;ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=c;ctx.stroke();});
  // subtle edge lines: leading and trailing edges
  ctx.lineWidth=1;outlines.forEach(ol=>{path(ol);ctx.strokeStyle=hexA(AC,.22+.2*(1-spin));ctx.stroke();});
  if(drag&&!drag.orbit){const a=ang+drag.bi*Math.PI,t=proj([(Rt+.16)*Math.cos(a),(Rt+.16)*Math.sin(a),.05]);ctx.font="500 14px 'IBM Plex Mono',monospace";ctx.textAlign="center";ctx.fillStyle="#fff";ctx.fillText(g.D.toFixed(1)+" x "+g.P.toFixed(1)+" in",t[0],t[1]);}}
function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;idle+=dt;
  const held=drag&&!drag.orbit,grab=held||slid,target=grab?0:opt?9:5;omega+=(target-omega)*Math.min(1,dt*(grab?14:1.8));if(grab&&omega<.05)omega=0;
  if(held){const d=Math.atan2(Math.sin(drag.to-ang),Math.cos(drag.to-ang));ang+=d*Math.min(1,dt*12);drag.to+=0;}else ang+=omega*dt;
  if(slid)idle=0;if(!drag&&!slid&&idle>2.5)yaw+=dt*.06;flash=Math.max(0,flash-dt*1.2);
  if(opt){const RUN=4.4;opt.t=(opt.t||0)+dt;
    if(opt.n<opt.N){const want=Math.min(opt.N,Math.floor(opt.N*Math.min(1,opt.t/RUN)));
      const cand=want>opt.n?opt.step(want-opt.n):null;
      if(cand&&(!opt.ls||opt.t-opt.ls>.11)){opt.show=cand;opt.ls=opt.t;}
      if(opt.show)g={...opt.show};ev=evalProp(g);setNum();
      const be=evalProp(opt.best().g),bd=(be.eff/STOCK.e.eff-1)*100;
      $(".cap").textContent=`Trying shape ${opt.n.toLocaleString()} of ${opt.N.toLocaleString()}. Best so far ${bd>=0?"+":"−"}${Math.abs(bd).toFixed(1)}%`;}
    else{if(!opt.m0){opt.m0={...g};opt.mt=0;}opt.mt+=dt;const u=Math.min(1,opt.mt/.6),e=u*u*(3-2*u),b=opt.best().g;
      g={};for(const k in b)g[k]=opt.m0[k]+(b[k]-opt.m0[k])*e;ev=evalProp(g);setNum();$(".cap").textContent="Landing on the best shape";
      if(u>=1)finish();}}
  draw();raf=requestAnimationFrame(loop);}
setNum();resize();
if(!RM)raf=requestAnimationFrame(loop);else draw();
return{stop(){cancelAnimationFrame(raf);raf=0;removeEventListener("resize",resize);}};}
})();
