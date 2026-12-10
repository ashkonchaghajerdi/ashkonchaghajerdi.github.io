(function(){
/* Sprenger Lab world: sTREM2 docking onto TG2, rendered as cartoon ribbons by a small software rasterizer.
   Structures, scores and the docking run are stylized and illustrative only (toy model, not real data). */
let st=null;
const ALG=10,PER=100,TOP=10,SCAN=44;
/* ---------- math ---------- */
function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],sc=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]);
const nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
function perp(a){const u=nrm(cross(Math.abs(a[1])<.9?[0,1,0]:[1,0,0],a));return[u,cross(a,u)];}
function randDir(r){const z=r()*2-1,t=r()*Math.PI*2,q=Math.sqrt(1-z*z);return[q*Math.cos(t),z,q*Math.sin(t)];}
function basis(d,spin){const[u0,v0]=perp(d),c=Math.cos(spin),s=Math.sin(spin);return[add(sc(u0,c),sc(v0,s)),add(sc(u0,-s),sc(v0,c)),d];}
function xf(c,B,q){return[c[0]+B[0][0]*q[0]+B[1][0]*q[1]+B[2][0]*q[2],c[1]+B[0][1]*q[0]+B[1][1]*q[1]+B[2][1]*q[2],c[2]+B[0][2]*q[0]+B[1][2]*q[1]+B[2][2]*q[2]];}

/* ---------- stylized backbones (units of 10 angstrom) ---------- */
const HOT=[0,0,1];
function chain(){return{P:[],ss:[],hint:[]};}
function res(C,p,ss,h){C.P.push(p);C.ss.push(ss);C.hint.push(h);}
function helixEl(C,c0,dir,n,ph){const[u,v]=perp(dir);for(let k=0;k<n;k++){const th=ph+k*1.745,r=add(sc(u,Math.cos(th)),sc(v,Math.sin(th)));res(C,add(add(c0,sc(dir,k*.15)),sc(r,.23)),"H",r);}}
function strandEl(C,s0,dir,n,nm){for(let k=0;k<n;k++)res(C,add(s0,sc(dir,k*.33)),"E",nm);}
function el(C,fn,ctr,push){const T=chain();fn(T);
  if(C.P.length){const a=C.P[C.P.length-1],to=T.P[0],d=len(sub(to,a)),m=sc(add(a,to),.5),out=nrm(sub(m,ctr)),q=add(m,sc(out,push+d*.3)),n=Math.max(1,Math.round(d*1.35/.38)-1);
    for(let k=1;k<=n;k++){const t=k/(n+1);res(C,add(add(sc(a,(1-t)*(1-t)),sc(q,2*t*(1-t))),sc(to,t*t)),"L",null);}}
  T.P.forEach((p,i)=>res(C,p,T.ss[i],T.hint[i]));}
function centre(C,upto){const n=upto||C.P.length,c=sc(C.P.slice(0,n).reduce((s,p)=>add(s,p),[0,0,0]),1/n);C.P=C.P.map(p=>sub(p,c));}
function buildTG2(){
  const C=chain(),ctr=[0,0,-.3],r=rng(7);
  const lobe=(x0,z0,R,lens,a0)=>lens.forEach((L,k)=>{const th=a0+k*6.283/lens.length,up=k%2===0,s=up?1:-1,
    dir=nrm([.2*Math.sin(th)*s,s,-.2*Math.cos(th)*s]),ax=[x0+R*Math.cos(th),(k%3-1)*.15,z0+R*Math.sin(th)];
    el(C,T=>helixEl(T,sub(ax,sc(dir,L*.075)),dir,L,k*1.3),ctr,.15);});
  for(let k=0;k<4;k++)res(C,[-2.4+k*.2,1.9-k*.25,.6],"L",null);
  lobe(-1.62,-.15,.98,[16,14,17,15,16,13],.5);
  for(let s=0;s<3;s++)el(C,T=>strandEl(T,[s%2?1.2:-1.2,.55-s*.48,-1.6],[s%2?-1:1,0,0],8,[0,0,1]),ctr,.1);
  lobe(1.62,-.15,.92,[15,17,14,16,15],3.6);
  centre(C);
  C.pol=C.P.map(p=>r()<(Math.abs(p[0])<1.2&&p[2]>-.2&&Math.abs(p[1])<1.2?.9:.04));
  return C;
}
function buildLig(){
  const C=chain(),r=rng(11),ctr=[0,0,0];
  for(let s=0;s<4;s++)el(C,T=>strandEl(T,[(s-1.5)*.48,s%2?1:-1,-.5],[0,s%2?-1:1,0],7,[0,0,-1]),ctr,.12);
  for(let s=3;s>=0;s--)el(C,T=>strandEl(T,[(s-1.5)*.48+.08,s%2?-1:1,.5],[0,s%2?1:-1,0],s%3?7:6,[0,0,1]),ctr,.12);
  const core=C.P.length;
  C.face=C.P.map((p,i)=>C.ss[i]==="E"&&p[2]<0?1:0);
  el(C,T=>{for(let k=0;k<4;k++)res(T,[-1.0-.22*Math.sin(k*.7),-1.35-.27*k,.35+.25*Math.cos(k*.8)],"L",null);},ctr,.1);
  while(C.face.length<C.P.length)C.face.push(0);
  C.P=C.P.map(p=>{const a=p[1]*.22,z=p[2]+(p[2]<0?.11:-.11)*p[0]*p[0];return[p[0]*Math.cos(a)-z*Math.sin(a),p[1],p[0]*Math.sin(a)+z*Math.cos(a)];});
  C.hint=C.hint.map((h,i)=>{if(!h)return null;const a=C.P[i][1]*.22;return[h[0]*Math.cos(a)-h[2]*Math.sin(a),h[1],h[0]*Math.sin(a)+h[2]*Math.cos(a)];});
  centre(C,core);
  C.pol=C.face.map(f=>r()<(f?.7:.2));
  return C;
}

/* ---------- toy scoring on C-alpha positions ---------- */
function score(TG,LG,c,B,wantPairs){
  const cand=[];for(let i=0;i<TG.P.length;i++){const q=TG.P[i];if(Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2])<3.1)cand.push(i);}
  const cT=new Set(),hT=new Set();let clash=0,faceC=0,hb=0;const pairs=[];
  for(let j=0;j<LG.P.length;j++){let con=0,hp=0;const a=xf(c,B,LG.P[j]);
    for(const i of cand){const q=TG.P[i],d=Math.hypot(q[0]-a[0],q[1]-a[1],q[2]-a[2]);
      if(d<.42)clash++;
      if(d<.85){con=1;cT.add(i);}
      if(hp<2&&!hT.has(i)&&LG.pol[j]&&TG.pol[i]&&d>=.42&&d<.8){hT.add(i);hp++;hb++;if(wantPairs)pairs.push([i,j]);}}
    if(con&&LG.face[j])faceC++;}
  const nf=LG.face.reduce((s,f)=>s+f,0),cf=clamp(1-clash/10,0,1);hb=Math.round(hb*cf);
  return{hb:Math.min(1,hb/13),nhb:hb,fit:clamp(faceC/nf-clash*.05,0,1),ov:Math.min(1,cT.size/44)*cf,contacts:[...cT],clash,pairs};
}
function surfR(TG,d){let m=.8;for(const q of TG.P){const t=dot(q,d);if(t>m&&len(sub(q,sc(d,t)))<.9)m=t;}return m;}
function place(TG,LG,d,spin){
  const B=basis(d,spin),s=surfR(TG,d),cand=TG.P.filter(q=>{const t=dot(q,d);return t>s-3.5&&len(sub(q,sc(d,t)))<2.6;});
  const hit=t=>{const c=sc(d,t);for(const q of LG.P){const a=xf(c,B,q);for(const p of cand){const x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2];if(x*x+y*y+z*z<.25)return true;}}return false;};
  let lo=s-2.5,hi=s+3;
  for(let i=0;i<11;i++){const m=(lo+hi)/2;if(hit(m))lo=m;else hi=m;}
  return{c:sc(d,hi),B};
}
function dockStep(TG,LG,A,n){
  const r=A.r;let d,spins;
  if(n<SCAN){const z=1-(n+.5)/(SCAN/2),q=Math.sqrt(1-z*z),t=n*2.39996+A.rot;d=nrm(add([q*Math.cos(t),z,q*Math.sin(t)],sc(randDir(r),.12)));const s0=r()*6.283;spins=[s0,s0+2.1,s0+4.2];}
  else if(r()<.8){const pick=A.poses.slice().sort((a,b)=>b.tot-a.tot)[Math.floor(r()*3)],[u,v]=perp(pick.d);
    d=nrm(add(pick.d,add(sc(u,(r()-.5)*.4),sc(v,(r()-.5)*.4))));spins=[pick.spin+(r()-.5)*.8];}
  else{d=randDir(r);spins=[r()*6.283];}
  let best=null;
  for(const spin of spins){const{c,B}=place(TG,LG,d,spin),s=score(TG,LG,c,B,false);
    const tot=clamp(A.w[0]*s.hb+A.w[1]*s.fit+A.w[2]*s.ov+(r()-.5)*A.noise,0,1);
    if(!best||tot>best.tot)best={n,d,spin,c,B,contacts:s.contacts,tot};}
  return best;
}
const qual=s=>(2.6*s.hb+s.fit+s.ov)/4.6;
/* ---------- cartoon ribbon mesh (spline through C-alpha, elliptical / arrow cross-sections) ---------- */
function ribbon(C,S,K,stops){
  const n=C.P.length,P=C.P,smp=[];
  const dim=i=>C.ss[i]==="H"?[.125,.032]:C.ss[i]==="E"?[.15,.036]:[.042,.042];
  for(let i=0;i<n-1;i++){
    const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(n-1,i+2)];
    const arrow=C.ss[i]==="E"&&C.ss[i+1]!=="E";
    for(let s=0;s<S;s++){const t=s/S,t2=t*t,t3=t2*t;
      const p=[0,1,2].map(k=>.5*(2*p1[k]+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3));
      const d=[0,1,2].map(k=>.5*((-p0[k]+p2[k])+2*(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t+3*(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t2));
      const h0=C.hint[i],h1=C.hint[i+1];let h=null;
      if(h0&&h1)h=add(sc(h0,1-t),sc(h1,t));else if(h0&&t<.5)h=h0;else if(h1&&t>=.5)h=h1;
      let a,b;
      if(arrow){a=.25*(1-t)+.042*t;b=.036*(1-t)+.042*t;}
      else{const A=dim(i),B=dim(i+1),e=ease(t);a=A[0]+(B[0]-A[0])*e;b=A[1]+(B[1]-A[1])*e;}
      smp.push({p,T:nrm(d),h,a,b,res:t<.5?i:i+1,u:(i+t)/(n-1)});}}
  smp.push({p:P[n-1],T:nrm(sub(P[n-1],P[n-2])),h:C.hint[n-1],a:.042,b:.042,res:n-1,u:1});
  let prev=null;
  for(const m of smp){let N=m.h?sub(m.h,sc(m.T,dot(m.h,m.T))):prev?sub(prev,sc(m.T,dot(prev,m.T))):perp(m.T)[0];
    if(len(N)<1e-4)N=prev||perp(m.T)[0];N=nrm(N);if(prev&&dot(N,prev)<0)N=sc(N,-1);m.N=N;prev=N;}
  for(let it=0;it<3;it++)for(let i=1;i<smp.length-1;i++){const N=add(add(smp[i-1].N,sc(smp[i].N,2)),smp[i+1].N),T=smp[i].T;smp[i].N=nrm(sub(N,sc(T,dot(N,T))));}
  const nv=smp.length*K,pos=new Float32Array(nv*3),nor=new Float32Array(nv*3),col=new Float32Array(nv*3),rs=new Int16Array(nv),tris=[];
  smp.forEach((m,si)=>{const Bv=cross(m.T,m.N),c=grad(stops,m.u);
    for(let k=0;k<K;k++){const th=k/K*6.2832,co=Math.cos(th),s=Math.sin(th),v=si*K+k;
      for(let q=0;q<3;q++){pos[v*3+q]=m.p[q]+Bv[q]*m.a*co+m.N[q]*m.b*s;nor[v*3+q]=Bv[q]*co/m.a+m.N[q]*s/m.b;col[v*3+q]=c[q];}
      const l=Math.hypot(nor[v*3],nor[v*3+1],nor[v*3+2]);nor[v*3]/=l;nor[v*3+1]/=l;nor[v*3+2]/=l;rs[v]=m.res;}
    if(si<smp.length-1)for(let k=0;k<K;k++){const a=si*K+k,b=si*K+(k+1)%K,c2=a+K,d=b+K;tris.push(a,c2,b,b,c2,d);}});
  return{nv,pos,nor,col,rs,tris};
}
function grad(st,u){const x=u*(st.length-1),i=Math.min(st.length-2,Math.floor(x)),f=x-i;return[0,1,2].map(k=>st[i][k]+(st[i+1][k]-st[i][k])*f);}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

const CSS=`
.w-bio{position:absolute;inset:0;background:#020604;color:#e9f5e4;font-family:var(--f);overflow:hidden}
.w-bio canvas.main{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;outline:none}
.w-bio canvas.main.drag{cursor:grabbing}
.w-bio canvas.main:focus-visible{box-shadow:inset 0 0 0 2px var(--acc)}
.w-bio .tt{position:absolute;left:32px;top:84px;pointer-events:none;max-width:calc(100% - 64px)}
.w-bio .tt h2{font-family:var(--f);font-weight:750;font-stretch:75%;font-size:clamp(36px,5vw,72px);letter-spacing:-.04em;line-height:.9;color:#f2fbec}
.w-bio .tt p{font-family:var(--s);font-style:italic;font-size:clamp(18px,1.7vw,23px);color:#9fbf97;margin-top:10px}
.w-bio .hint{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);font-size:16px;color:#cfe6c6;pointer-events:none;text-align:center;width:max-content;max-width:calc(100% - 520px);transition:color .3s;text-shadow:0 1px 8px #000}
.w-bio .hint.on{color:var(--acc)}
.w-bio .demo{position:absolute;left:32px;bottom:36px;font-size:12px;color:#5f7f5a;pointer-events:none}
.w-bio .run{position:absolute;right:28px;bottom:24px;min-height:44px;padding:0 20px;border-radius:999px;font:600 15px var(--f);color:#06140a;background:var(--acc);border:0;cursor:pointer}
.w-bio .run:disabled{opacity:.4;cursor:default}
.w-bio .run:focus-visible{outline:2px solid #fff;outline-offset:3px}
@media (max-width:900px){.w-bio .hint{bottom:84px;max-width:calc(100% - 40px)}}
@media (max-width:720px){
 .w-bio .tt{left:20px;top:80px}.w-bio .tt p{font-size:17px;margin-top:6px}
 .w-bio .hint{font-size:15px;bottom:78px}
 .w-bio .demo{left:20px;bottom:38px;max-width:46%}
 .w-bio .run{right:16px;bottom:22px;padding:0 16px}
}`;

function mount(el,api){
  const acc=api.color||"#a6f06a",RM=!!api.reduceMotion,ACC=hex(acc);
  el.innerHTML=`<div class="w-bio" style="--acc:${acc}"><style>${CSS}</style>
  <canvas class="main" tabindex="0" aria-label="Docking view. Drag sTREM2 around TG2, or use arrow keys to move it and Enter to dock. Drag empty space to turn the view."></canvas>
  <div class="tt"><h2>Sprenger Lab</h2><p>Where does sTREM2 bind on TG2?</p></div>
  <p class="hint" aria-live="polite"></p>
  <p class="demo">Stylized structures, toy scoring. Not real data.</p>
  <button class="run">Run 1,000 dockings</button></div>`;
  const root=el.firstElementChild,cv=root.querySelector("canvas.main"),cx=cv.getContext("2d");
  const hint=root.querySelector(".hint"),runB=root.querySelector(".run");
  const mob=Math.min(innerWidth,innerHeight)<600;
  const TG=buildTG2(),LG=buildLig(),N=TG.P.length,NL=LG.P.length;
  const SS=mob?3:4,KK=mob?6:8;
  const MT=ribbon(TG,SS,KK,[hex("#3fd2ff"),hex("#1fb6b0"),hex("#2fbf9a"),hex("#c4f5c8")]);
  const ML=ribbon(LG,SS,KK,[hex("#ff3fd0"),hex("#ff5fb8"),hex("#ff9db0")]);
  const NV=MT.nv+ML.nv,TRI=new Int32Array(MT.tris.length+ML.tris.length);TRI.set(MT.tris);ML.tris.forEach((v,i)=>TRI[MT.tris.length+i]=v+MT.nv);
  const vsx=new Float32Array(NV),vsy=new Float32Array(NV),vz=new Float32Array(NV),vn=new Float32Array(NV*3),vc=new Float32Array(NV*3),vem=new Float32Array(NV);
  vc.set(MT.col);vc.set(ML.col,MT.nv*3);
  const vnoise=new Float32Array(MT.nv);for(let v=0;v<MT.nv;v++){const x=MT.pos[v*3],y=MT.pos[v*3+1],z=MT.pos[v*3+2];vnoise[v]=.55+.45*Math.sin(x*7.1+1)*Math.sin(y*6.3+2)*Math.sin(z*8.7);}
  // the toy model's binding site: best pose from a small search around the groove
  const site=(()=>{const[u,v]=perp(HOT);let best=null;
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let k=0;k<6;k++){const d=nrm(add(HOT,add(sc(u,a*.12),sc(v,b*.12)))),spin=k*1.047;
      const{c,B}=place(TG,LG,d,spin),s=score(TG,LG,c,B,false),q=qual(s);if(!best||q>best.q)best={c,spin,q,set:new Set(s.contacts)};}
    return best;})();
  const siteW=new Float32Array(N);for(let i=0;i<N;i++){let w=0;for(const j of site.set){const d=len(sub(TG.P[i],TG.P[j]));w+=Math.exp(-d*d/.18);}siteW[i]=Math.min(1,w);}
  const resEm=new Float32Array(N);
  // bokeh specks
  const bok=[];{const r=rng(5);for(let i=0;i<(mob?26:44);i++)bok.push({x:r(),y:r(),z:r(),v:r()*.5+.2,p:r()*6,h:r()<.75?0:1});}
  const bokSpr=[acc,"#7fdcff"].map(c=>{const s=document.createElement("canvas");s.width=s.height=64;const x=s.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,31);
    g.addColorStop(0,c+"30");g.addColorStop(.72,c+"40");g.addColorStop(.86,c+"80");g.addColorStop(1,c+"00");x.fillStyle=g;x.fillRect(0,0,64,64);return s;});
  const glowS=c=>{const s=document.createElement("canvas");s.width=s.height=48;const x=s.getContext("2d"),g=x.createRadialGradient(24,24,0,24,24,24);g.addColorStop(0,"#fff");g.addColorStop(.18,c);g.addColorStop(1,c.slice(0,7)+"00");x.fillStyle=g;x.fillRect(0,0,48,48);return s;};
  const ghostP=glowS("#ff6fd8"),ghostG=glowS(acc);
  const S=st={raf:0,off:[]};
  let W=0,H=0,DPR=1,CX=0,CY=0,SCL=40,FR=200,TOPY=0,RS=mob?.7:.8,IW=0,IH=0;
  let HWd=0,depth,tri,b1,b2,dm,mk,tA,tB,imgA,imgB,A32,B32,cA,cB,xA,xB,hc,hx;
  let yaw=0,pitch=.28,spin=0,lastT=performance.now(),lastAct=-1e9,interacting=false;
  const lig={c:[0,0,0],spin:.4};
  let prox=0,live=null,dirty=true,drag=null,q=0,G=0,locked=false,near=false,pulses=[],bloom=-1e9,snap=null,need=true;
  let phase="idle",t0=0,poses=[],fired=0,algs=[],glowSite=0,y0=0,y1=0,p0=0,rms=8,frames=0,fpsT=performance.now();

  function alloc(){IW=Math.ceil(W*RS);IH=Math.ceil(H*RS);const n=IW*IH;
    depth=new Float32Array(n);tri=new Int32Array(n).fill(-1);b1=new Float32Array(n);b2=new Float32Array(n);HWd=Math.ceil(IW/2)+1;const hn=HWd*(Math.ceil(IH/2)+1);dm=new Float32Array(hn);mk=new Float32Array(hn);tA=new Float32Array(hn);tB=new Float32Array(hn);
    cA=document.createElement("canvas");cB=document.createElement("canvas");cA.width=cB.width=IW;cA.height=cB.height=IH;xA=cA.getContext("2d");xB=cB.getContext("2d");
    imgA=xA.createImageData(IW,IH);imgB=xB.createImageData(IW,IH);A32=new Uint32Array(imgA.data.buffer);B32=new Uint32Array(imgB.data.buffer);
    hc=document.createElement("canvas");hc.width=Math.ceil(IW/4);hc.height=Math.ceil(IH/4);hx=hc.getContext("2d");}
  function resize(){
    DPR=Math.min(devicePixelRatio||1,2);W=root.clientWidth;H=root.clientHeight;cv.width=W*DPR;cv.height=H*DPR;
    const tb=root.querySelector(".tt").getBoundingClientRect();TOPY=tb.bottom-root.getBoundingClientRect().top+22;
    if(W<720){const top=TOPY-10,bot=H-110;CX=W/2;CY=(top+bot)/2;FR=Math.min(W*.5,(bot-top)*.5);SCL=FR/3.05;}
    else{CX=W/2;CY=H*.54;FR=Math.min(W*.4,H*.46);SCL=FR/2.9;}
    alloc();need=true;
  }
  const rot=()=>{const cy=Math.cos(yaw+spin),sy=Math.sin(yaw+spin),cp=Math.cos(pitch),sp=Math.sin(pitch);return[cy,sy,cp,sp];};
  function proj(p,R){R=R||rot();const[cy,sy,cp,sp]=R,x1=p[0]*cy-p[2]*sy,z1=p[0]*sy+p[2]*cy,y2=p[1]*cp-z1*sp,z2=p[1]*sp+z1*cp,f=13/(13+z2);
    return[CX+x1*SCL*f,CY-y2*SCL*f,z2,f];}
  function unproj(x1,y2,z2){const[cy,sy,cp,sp]=rot(),y=cp*y2+sp*z2,z1=-sp*y2+cp*z2;return[x1*cy+z1*sy,y,-x1*sy+z1*cy];}
  function toCam(p){const[cy,sy,cp,sp]=rot(),x1=p[0]*cy-p[2]*sy,z1=p[0]*sy+p[2]*cy;return[x1,p[1]*cp-z1*sp,p[1]*sp+z1*cp];}
  const ligB=()=>basis(nrm(lig.c),lig.spin);
  function yawFacing(pd,a){let best=0,bd=1e9;for(let i=0;i<720;i++){const Y=i/720*6.2832,x1=pd[0]*Math.cos(Y)-pd[2]*Math.sin(Y),z1=pd[0]*Math.sin(Y)+pd[2]*Math.cos(Y),d=(x1-Math.sin(a))**2+(z1+Math.cos(a))**2;if(d<bd){bd=d;best=Y;}}return best;}
  yaw=yawFacing(HOT,.55);
  const siteOverlap=s=>{let o=0;for(const i of s.contacts)if(site.set.has(i))o++;return o/site.set.size;};

  /* ---------- software rasterizer ---------- */
  function transform(M,off,B,c,R){
    const[cy,sy,cp,sp]=R;
    const m=B?[0,1,2].map(r=>[B[0][r],B[1][r],B[2][r]]):null;
    for(let v=0;v<M.nv;v++){let x=M.pos[v*3],y=M.pos[v*3+1],z=M.pos[v*3+2],nx=M.nor[v*3],ny=M.nor[v*3+1],nz=M.nor[v*3+2];
      if(m){const X=c[0]+m[0][0]*x+m[0][1]*y+m[0][2]*z,Y=c[1]+m[1][0]*x+m[1][1]*y+m[1][2]*z,Z=c[2]+m[2][0]*x+m[2][1]*y+m[2][2]*z;x=X;y=Y;z=Z;
        const NX=m[0][0]*nx+m[0][1]*ny+m[0][2]*nz,NY=m[1][0]*nx+m[1][1]*ny+m[1][2]*nz,NZ=m[2][0]*nx+m[2][1]*ny+m[2][2]*nz;nx=NX;ny=NY;nz=NZ;}
      const x1=x*cy-z*sy,z1=x*sy+z*cy,y2=y*cp-z1*sp,z2=y*sp+z1*cp,f=13/(13+z2),o=off+v;
      vsx[o]=(CX+x1*SCL*f)*RS;vsy[o]=(CY-y2*SCL*f)*RS;vz[o]=z2;
      const n1=nx*cy-nz*sy,n2=nx*sy+nz*cy;vn[o*3]=n1;vn[o*3+1]=ny*cp-n2*sp;vn[o*3+2]=ny*sp+n2*cp;}
  }
  function render(now){
    const R=rot(),B=ligB(),showLig=phase==="idle"||phase==="conv"&&now-t0>1500;
    transform(MT,0,null,null,R);transform(ML,MT.nv,B,lig.c,R);
    const tl=MT.tris.length/3,nt=showLig?TRI.length/3:tl;
    let x0=1e9,y0b=1e9,x1=-1e9,y1b=-1e9;const nvv=showLig?NV:MT.nv;
    for(let v=0;v<nvv;v++){const x=vsx[v],y=vsy[v];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0b)y0b=y;if(y>y1b)y1b=y;}
    const bx=Math.max(0,Math.floor(x0)-12),by=Math.max(0,Math.floor(y0b)-12),ex=Math.min(IW,Math.ceil(x1)+12),ey=Math.min(IH,Math.ceil(y1b)+12);
    if(ex<=bx||ey<=by)return null;
    for(let y=by;y<ey;y++){const o=y*IW;depth.fill(1e9,o+bx,o+ex);tri.fill(-1,o+bx,o+ex);}
    for(let t=0;t<nt;t++){const i0=TRI[t*3],i1=TRI[t*3+1],i2=TRI[t*3+2];
      if(vn[i0*3+2]+vn[i1*3+2]+vn[i2*3+2]>.45)continue;
      let ax=vsx[i0],ay=vsy[i0],bx2=vsx[i1],by2=vsy[i1],cx2=vsx[i2],cy2=vsy[i2],za=vz[i0],zb=vz[i1],zc=vz[i2],swap=false;
      let area=(bx2-ax)*(cy2-ay)-(cx2-ax)*(by2-ay);if(area===0)continue;
      if(area<0){let tx=bx2;bx2=cx2;cx2=tx;tx=by2;by2=cy2;cy2=tx;tx=zb;zb=zc;zc=tx;area=-area;swap=true;}
      const mnx=Math.max(bx,Math.floor(Math.min(ax,bx2,cx2))),mxx=Math.min(ex-1,Math.ceil(Math.max(ax,bx2,cx2))),mny=Math.max(by,Math.floor(Math.min(ay,by2,cy2))),mxy=Math.min(ey-1,Math.ceil(Math.max(ay,by2,cy2)));
      const ia=1/area;
      for(let py=mny;py<=mxy;py++){const yy=py+.5;let o=py*IW+mnx;
        for(let px=mnx;px<=mxx;px++,o++){const xx=px+.5;
          const w0=(bx2-xx)*(cy2-yy)-(cx2-xx)*(by2-yy);if(w0<0)continue;
          const w1=(cx2-xx)*(ay-yy)-(ax-xx)*(cy2-yy);if(w1<0)continue;
          const w2=area-w0-w1;if(w2<0)continue;
          const z=(w0*za+w1*zb+w2*zc)*ia;if(z<depth[o]){depth[o]=z;tri[o]=t;if(swap){b1[o]=w2*ia;b2[o]=w1*ia;}else{b1[o]=w1*ia;b2[o]=w2*ia;}}}}}
    // ambient occlusion: unsharp mask of the depth buffer, computed at half resolution
    const bw=ex-bx,hx0=bx>>1,hy0=by>>1,hx1=(ex+1)>>1,hy1=(ey+1)>>1,HW=HWd,rad=Math.max(2,Math.round(3.5*RS*SCL/120));
    for(let y=hy0;y<hy1;y++){dm.fill(0,y*HW+hx0,y*HW+hx1);mk.fill(0,y*HW+hx0,y*HW+hx1);}
    for(let y=by;y<ey;y++){const o=y*IW,ho=(y>>1)*HW;for(let x=bx;x<ex;x++){if(tri[o+x]>=0){const h=ho+(x>>1);dm[h]+=depth[o+x];mk[h]++;}}}
    for(let y=hy0;y<hy1;y++){const o=y*HW;let sd=0,sm=0;
      for(let x=hx0;x<Math.min(hx1,hx0+rad);x++){sd+=dm[o+x];sm+=mk[o+x];}
      for(let x=hx0;x<hx1;x++){const ad=x+rad,rm=x-rad-1;if(ad<hx1){sd+=dm[o+ad];sm+=mk[o+ad];}if(rm>=hx0){sd-=dm[o+rm];sm-=mk[o+rm];}tA[o+x]=sd;tB[o+x]=sm;}}
    for(let x=hx0;x<hx1;x++){let sd=0,sm=0;
      for(let y=hy0;y<Math.min(hy1,hy0+rad);y++){sd+=tA[y*HW+x];sm+=tB[y*HW+x];}
      for(let y=hy0;y<hy1;y++){const ad=y+rad,rm=y-rad-1;if(ad<hy1){sd+=tA[ad*HW+x];sm+=tB[ad*HW+x];}if(rm>=hy0){sd-=tA[rm*HW+x];sm-=tB[rm*HW+x];}dm[y*HW+x]=sm>0?sd/sm:0;}}
    // deferred shading
    const L1=nrm([-.5,.62,-.6]),L2=nrm([.75,-.25,-.35]),Hh=nrm([L1[0],L1[1],L1[2]-1]),ar=ACC[0],ag=ACC[1],ab=ACC[2];
    for(let y=by;y<ey;y++){let o=y*IW+bx;for(let x=bx;x<ex;x++,o++){const t=tri[o];if(t<0){A32[o]=0;B32[o]=0;continue;}
      const i0=TRI[t*3],i1=TRI[t*3+1],i2=TRI[t*3+2],w1=b1[o],w2=b2[o],w0=1-w1-w2;
      let nx=w0*vn[i0*3]+w1*vn[i1*3]+w2*vn[i2*3],ny=w0*vn[i0*3+1]+w1*vn[i1*3+1]+w2*vn[i2*3+1],nz=w0*vn[i0*3+2]+w1*vn[i1*3+2]+w2*vn[i2*3+2];
      const il=1/Math.sqrt(nx*nx+ny*ny+nz*nz);nx*=il;ny*=il;nz*=il;if(nz>0){nx=-nx;ny=-ny;nz=-nz;}
      const r=w0*vc[i0*3]+w1*vc[i1*3]+w2*vc[i2*3],g=w0*vc[i0*3+1]+w1*vc[i1*3+1]+w2*vc[i2*3+1],b=w0*vc[i0*3+2]+w1*vc[i1*3+2]+w2*vc[i2*3+2];
      const em=w0*vem[i0]+w1*vem[i1]+w2*vem[i2];
      const d1=nx*L1[0]+ny*L1[1]+nz*L1[2],d2=nx*L2[0]+ny*L2[1]+nz*L2[2],dif=(d1>0?d1:0)*.95+(d2>0?d2:0)*.3+.16;
      let hs=nx*Hh[0]+ny*Hh[1]+nz*Hh[2];hs=hs>0?hs:0;hs*=hs;hs*=hs;hs*=hs;hs*=hs;hs*=hs;
      const rim=(1+nz)*(1+nz)*(1+nz)*.55,z=depth[o],ao=1-clamp((z-dm[(y>>1)*HW+(x>>1)])*1.6,0,.62);
      const f=clamp((z+.6)/3.6,0,1)*.72,k=1-f;
      let R2=(r*dif*ao+hs*.75*ao+rim*(r*.5+.25)+ar*em)*k+.02*f,G2=(g*dif*ao+hs*.75*ao+rim*(g*.5+.35)+ag*em)*k+.07*f,B2=(b*dif*ao+hs*.75*ao+rim*(b*.5+.3)+ab*em)*k+.06*f;
      R2=R2/(1+R2*.25)*1.2;G2=G2/(1+G2*.25)*1.2;B2=B2/(1+B2*.25)*1.2;
      const c=((R2>1?255:R2*255|0))|((G2>1?255:G2*255|0)<<8)|((B2>1?255:B2*255|0)<<16);
      A32[o]=c|0xff000000;B32[o]=c|((255*(1-f*1.25)|0)<<24);}}
    xA.putImageData(imgA,0,0,bx,by,bw,ey-by);xB.putImageData(imgB,0,0,bx,by,bw,ey-by);
    return[bx,by,bw,ey-by];
  }

  /* ---------- 1,000 dockings ---------- */
  function start(){
    const r=rng(Math.floor(Math.random()*1e9));algs=[];poses=[];fired=0;
    for(let k=0;k<ALG;k++){const w=[2.6+r()*.4,1+r()*.4,1+r()*.4],s=w[0]+w[1]+w[2];algs.push({w:w.map(v=>v/s),noise:.02+r()*.05,rot:r()*6.283,poses:[],r:rng(r()*1e9)});}
    phase="fire";t0=performance.now();runB.disabled=true;drag=null;locked=false;glowSite=0;act();
    if(RM){for(let n=0;n<PER;n++)for(let k=0;k<ALG;k++)fire(k,n,0);cullTop();land();}
  }
  function fire(k,n,now){const A=algs[k],p=dockStep(TG,LG,A,n);p.born=now;p.far=sc(p.d,surfR(TG,p.d)+4);p.B=basis(p.d,p.spin);A.poses.push(p);poses.push(p);}
  function cullTop(){algs.forEach(A=>A.poses.sort((a,b)=>b.tot-a.tot).slice(0,TOP).forEach(p=>{p.top=true;let o=0;for(const i of p.contacts)if(site.set.has(i))o++;p.hit=o/site.set.size>.35;}));}
  function land(){phase="idle";lig.c=site.c.slice();lig.spin=site.spin;dirty=true;locked=true;glowSite=1;runB.disabled=false;
    if(RM){yaw=yawFacing(nrm(site.c),.5)-spin;pitch=.25;}lockFx(performance.now());}
  function lockFx(now){pulses.push(now);if(pulses.length>3)pulses.shift();bloom=now;need=true;}
  function step(now){
    if(snap){const f=ease((now-snap.t)/450);lig.c=add(sc(snap.from,1-f),sc(site.c,f));lig.spin=snap.s0+(site.spin-snap.s0)*f;dirty=true;
      if(f>=1){snap=null;locked=true;lockFx(now);}}
    if(phase==="idle")return;
    const e=now-t0;
    if(phase==="fire"){let b=12;
      while(fired<ALG*PER&&b-->0){const n=Math.floor(fired/ALG),k=fired%ALG;if(n*44+k*4>e)break;fire(k,n,now);fired++;}
      if(fired>=ALG*PER&&e>4900){phase="conv";cullTop();t0=now;y0=yaw;y1=yawFacing(nrm(site.c),.5)-spin;while(y1-y0>Math.PI)y1-=6.283;while(y1-y0<-Math.PI)y1+=6.283;p0=pitch;}}
    else if(phase==="conv"){const f=ease(e/1600);yaw=y0+(y1-y0)*f;pitch=p0+(.25-p0)*f;act();glowSite=ease((e-900)/1400);
      const g=ease((e-1500)/900);lig.c=sc(site.c,1+2.5*(1-g));lig.spin=site.spin;dirty=true;if(e>2500)land();}
  }

  /* ---------- frame ---------- */
  function drawBg(now,front){
    if(!front){cx.fillStyle="#020604";cx.fillRect(0,0,W,H);
      const g=cx.createRadialGradient(CX,CY,0,CX,CY,Math.max(W,H)*.75);g.addColorStop(0,"#0d2420");g.addColorStop(.45,"#061310");g.addColorStop(1,"#010302");cx.fillStyle=g;cx.fillRect(0,0,W,H);}
    cx.globalCompositeOperation="lighter";
    for(const b of bok){if(front!==(b.z>.82))continue;
      const par=(yaw+spin)*(b.z-.4)*140,x=((b.x*W+par+(RM?0:now*.004*b.v*(b.z+.2)))%(W+200)+W+200)%(W+200)-100,y=b.y*H+(RM?0:Math.sin(now*.0004+b.p)*12),r=front?30+b.z*60:3+b.z*22;
      cx.globalAlpha=front?.18:.12+b.z*.3;cx.drawImage(bokSpr[b.h],x-r,y-r,2*r,2*r);}
    cx.globalAlpha=1;cx.globalCompositeOperation="source-over";
  }
  function frame(now){
    S.raf=requestAnimationFrame(frame);
    const dt=Math.min(50,now-lastT);lastT=now;
    // auto-orbit: eases in after 1 s idle, stops on any interaction
    const idle=!interacting&&now-lastAct>1000&&!RM&&phase!=="conv";
    S.w=(S.w||0)+(((idle?1:0)-(S.w||0))*Math.min(1,dt/(idle?900:160)));
    if(S.w>.001){spin+=dt*.00022*S.w;need=true;}
    step(now);
    if(!RM||phase!=="idle"||snap)need=true;
    if(dirty)need=true;
    if(!need)return;need=false;
    const showLig=phase==="idle"||phase==="conv"&&now-t0>1500,Bm=ligB();
    if(dirty&&showLig){live=score(TG,LG,lig.c,Bm,true);q=qual(live);dirty=false;
      const ls=proj(lig.c),ss2=proj(site.c),sd=Math.hypot(ls[0]-ss2[0],ls[1]-ss2[1])/SCL;prox=clamp(1.6-sd,0,1);const nr=sd<1||q>.5&&siteOverlap(live)>.45;if(nr&&!near&&drag)lockFx(now);near=nr;}
    const gt=locked?1:showLig&&live?Math.max(clamp((q-.15)/.5,0,1)*clamp(siteOverlap(live)*2.2,0,1),prox*.7):0;
    G+=(Math.max(gt,glowSite)-G)*(RM?1:.12);
    const cg=showLig&&live?clamp((q-.15)/.55,0,1):0,con=new Set(showLig&&live?live.contacts:[]),pz=locked&&!RM?.8+.2*Math.sin(now*.005):1;
    for(let i=0;i<N;i++)resEm[i]=Math.max(siteW[i]*G*pz*.95,con.has(i)?.45*cg:0);
    for(let v=0;v<MT.nv;v++)vem[v]=resEm[MT.rs[v]]*vnoise[v];
    const t1=performance.now();
    cx.setTransform(DPR,0,0,DPR,0,0);drawBg(now,false);
    const bb=render(now);
    rms+=(performance.now()-t1-rms)*.05;
    if(bb){const[bx,by,bw,bh]=bb,dx=bx/RS,dy=by/RS,dw=bw/RS,dh=bh/RS;
      const bl=clamp(1-(now-bloom)/900,0,1);
      hx.clearRect(0,0,hc.width,hc.height);hx.filter="blur(3px)";hx.drawImage(cA,bx,by,bw,bh,bx/4,by/4,bw/4,bh/4);hx.filter="none";
      cx.globalCompositeOperation="lighter";cx.globalAlpha=.32+bl*.8;{const m=10,sx=Math.max(0,bx/4-m),sy=Math.max(0,by/4-m),sw=Math.min(hc.width-sx,bw/4+2*m),sh=Math.min(hc.height-sy,bh/4+2*m);cx.drawImage(hc,sx,sy,sw,sh,sx*4/RS,sy*4/RS,sw*4/RS,sh*4/RS);}cx.globalCompositeOperation="source-over";cx.globalAlpha=1;
      cx.filter="blur(1.6px)";cx.drawImage(cA,bx,by,bw,bh,dx,dy,dw,dh);cx.filter="none";cx.drawImage(cB,bx,by,bw,bh,dx,dy,dw,dh);}
    overlay(now,showLig,Bm);
    drawBg(now,true);
    const t=hintText();if(hint.textContent!==t){hint.textContent=t;hint.classList.toggle("on",locked||near);}
    frames++;if(now-fpsT>1000){root.dataset.fps=Math.round(frames*1000/(now-fpsT));root.dataset.ms=rms.toFixed(1);frames=0;fpsT=now;
      if(rms>15&&RS>.6){RS=Math.max(.6,RS-.1);alloc();}}
  }
  function overlay(now,showLig,Bm){
    const R=rot(),tp=TG.P.map(p=>proj(p,R)),lp=showLig?LG.P.map(p=>proj(xf(lig.c,Bm,p),R)):[];
    cx.globalCompositeOperation="lighter";
    if(showLig&&live&&live.pairs.length){const g=clamp((q-.2)/.4,0,1);
      live.pairs.forEach(([i,j],n)=>{const a=tp[i],b=lp[j],fl=RM?1:.55+.45*Math.sin(now*.02+n*2.3)*Math.sin(now*.013+n);
        cx.strokeStyle=acc;cx.lineWidth=5;cx.globalAlpha=.08*g*fl;cx.beginPath();cx.moveTo(a[0],a[1]);cx.lineTo(b[0],b[1]);cx.stroke();
        cx.lineWidth=1.2;cx.globalAlpha=(.35+.6*g)*fl;cx.setLineDash([2,3]);cx.stroke();cx.setLineDash([]);});}
    if(phase==="fire"||phase==="conv"){const e=now-t0;
      const dot2=(p,r,al,spr)=>{cx.globalAlpha=al;cx.drawImage(spr,p[0]-r,p[1]-r,2*r,2*r);};
      if(phase==="fire"){for(let i=Math.max(0,poses.length-260);i<poses.length;i++){const p=poses[i],age=(now-p.born)/1000;if(age>2)continue;
        const f=ease(age/.5),h=proj(add(sc(p.far,1-f),sc(p.c,f)),R),tl=proj(add(sc(p.far,1-ease(age/.5-.18)),sc(p.c,ease(age/.5-.18))),R),al=age<.5?.8:.8*(1-(age-.5)/1.5);
        if(age<.55){const g=cx.createLinearGradient(tl[0],tl[1],h[0],h[1]);g.addColorStop(0,"rgba(255,111,216,0)");g.addColorStop(1,"rgba(255,111,216,.7)");cx.strokeStyle=g;cx.lineWidth=1.6;cx.globalAlpha=1;cx.beginPath();cx.moveTo(tl[0],tl[1]);cx.lineTo(h[0],h[1]);cx.stroke();}
        dot2(h,(age<.5?7:10)*h[3],al*.7,ghostP);}}
      else{const conv=ease(e/1300),out=1-ease((e-1300)/1000);
        poses.forEach(p=>{if(!p.top)return;const h=proj(p.hit?add(sc(p.c,1-conv),sc(site.c,conv)):p.c,R);dot2(h,12*h[3],(p.hit?.85:.5*(1-conv))*out,p.hit?ghostG:ghostP);});}}
    // shockwave from the site
    const sp=proj(site.c,R);pulses=pulses.filter(t=>!RM&&now-t<1500);
    pulses.forEach(t=>{const f=(now-t)/1500,r=FR*(.08+1.1*ease(f));
      const g=cx.createRadialGradient(sp[0],sp[1],r*.7,sp[0],sp[1],r);g.addColorStop(0,"rgba(166,240,106,0)");g.addColorStop(.85,`rgba(166,240,106,${.35*(1-f)})`);g.addColorStop(1,"rgba(166,240,106,0)");
      cx.globalAlpha=1;cx.fillStyle=g;cx.beginPath();cx.arc(sp[0],sp[1],r,0,7);cx.fill();});
    cx.globalCompositeOperation="source-over";cx.globalAlpha=1;
    // labels beside each chain
    cx.font="600 15px Archivo, system-ui, sans-serif";cx.textBaseline="middle";
    const bbx=a=>{let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of a){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];}return[x0,y0,x1,y1];};
    const tb=bbx(tp);label(tb[0]-14,Math.min(H-90,tb[3]-10),"TG2","#bfeff0","right");
    if(showLig){const lb=bbx(lp),right=lb[2]+80<W;if(right)label(lb[2]+14,Math.max(TOPY,(lb[1]+lb[3])/2),"sTREM2","#ff8fe0","left");else label((lb[0]+lb[2])/2,Math.max(TOPY,lb[1]-16),"sTREM2","#ff8fe0","center");}
  }
  function label(x,y,txt,col,al){cx.globalAlpha=.9;cx.fillStyle=col;cx.textAlign=al;cx.fillText(txt,clamp(x,60,W-60),y);cx.globalAlpha=1;}
  function hintText(){
    if(phase==="fire")return`Docking pose ${fired} of 1,000`;
    if(phase==="conv")return"The best poses converge";
    if(locked)return"Bound at the consensus site";
    if(near)return"Close. Let go to dock";
    return"Drag sTREM2 around TG2. The groove glows as the fit improves";
  }

  /* ---------- input ---------- */
  function act(){lastAct=performance.now();need=true;}
  function moveLig(dx,dy){const c=toCam(lig.c),f=13/(13+c[2]);
    let x=c[0]+dx/(SCL*f),y=c[1]-dy/(SCL*f),z=c[2]*.8;
    const l=Math.hypot(x,y,z);if(l>7){x*=7/l;y*=7/l;z*=7/l;}if(l<1.4){const k=1.4/(l||1);x*=k;y*=k;z*=k;}
    lig.c=unproj(x,y,z);dirty=true;locked=false;glowSite=0;snap=null;}
  const busy=()=>phase!=="idle";
  function trySnap(now){if(near&&!locked){snap={from:lig.c.slice(),s0:lig.spin,t:now};if(RM){lig.c=site.c.slice();lig.spin=site.spin;snap=null;locked=true;dirty=true;lockFx(now);}}}
  function down(e){interacting=true;act();const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,p=proj(lig.c);
    drag={x,y,lig:!busy()&&Math.hypot(x-p[0],y-p[1])<SCL*1.7*p[3],id:e.pointerId};cv.setPointerCapture(e.pointerId);cv.classList.add("drag");}
  function move(e){if(!drag||e.pointerId!==drag.id)return;act();const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
    if(drag.lig)moveLig(x-drag.x,y-drag.y);else{yaw+=(x-drag.x)*.008;pitch=clamp(pitch+(y-drag.y)*.006,-1.1,1.1);}
    drag.x=x;drag.y=y;}
  function up(e){if(drag&&e.pointerId===drag.id){const wl=drag.lig;drag=null;interacting=false;act();cv.classList.remove("drag");if(wl)trySnap(performance.now());}}
  function key(e){act();if(busy())return;const m={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];
    if(m){e.preventDefault();moveLig(m[0],m[1]);}else if(e.key==="Enter")trySnap(performance.now());}
  cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",move);
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);cv.addEventListener("keydown",key);
  runB.addEventListener("click",start);
  window.addEventListener("resize",resize);S.off.push(()=>window.removeEventListener("resize",resize));
  resize();lig.c=unproj(W<720?.9:2.9,W<720?2.4:1.5,-.5);lastAct=performance.now();S.raf=requestAnimationFrame(frame);
}
function unmount(){if(!st)return;cancelAnimationFrame(st.raf);st.off.forEach(f=>f());st=null;}
window.WORLDS=window.WORLDS||{};window.WORLDS["bio"]={mount,unmount};
})();
