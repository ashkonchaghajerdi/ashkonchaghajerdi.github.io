(function(){
/* CalSwipes world: swipe dining-hall dishes onto your tray until dinner hits your protein goal. */
const MENU=[ // sample dinner menu: [name, station, kcal, protein, carbs, fat, vegetarian]
 ["Grilled chicken breast","Grill",280,48,0,8,0],["Cheeseburger","Grill",620,32,42,34,0],["Veggie burger","Grill",420,21,48,16,1],
 ["Sweet potato fries","Grill",340,4,46,16,1],["Teriyaki salmon","Global",360,34,14,18,0],["Tofu stir-fry","Global",310,18,26,14,1],
 ["Jasmine rice","Global",210,4,45,1,1],["Chicken tikka masala","Global",450,32,18,26,0],["Penne marinara","Pasta",380,12,68,6,1],
 ["Pesto chicken pasta","Pasta",560,34,58,22,0],["Caesar salad","Salad bar",230,8,12,17,0],["Quinoa bowl","Salad bar",290,11,42,9,1],
 ["Hard-boiled eggs","Salad bar",140,12,1,10,1],["Black bean soup","Soup",240,13,38,4,1],["Greek yogurt parfait","Sweets",220,16,30,4,1],
 ["Chocolate chip cookie","Sweets",210,2,28,10,1]
].map((r,i)=>({id:i,name:r[0],st:r[1],cal:r[2],p:r[3],c:r[4],f:r[5],veg:!!r[6]}));
const ORDER=[1,11,4,15,5,8,0,10,13,7,3,14,2,6,9,12], GOAL=60;

function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647;}
function plate(m){ // stylized plate: blob sizes follow the dish's macros
  const r=rng(m.id*97+13),blobs=[],green=m.st==="Salad bar"||m.name.includes("stir");
  const pc=m.name.includes("salmon")?"#f08a5d":m.veg?"#d2a868":"#b8673f";
  if(m.p>6)blobs.push([pc,10+Math.sqrt(m.p)*2.6]);
  if(m.c>6)blobs.push([m.st==="Sweets"?"#c98f5a":"#f3d68c",8+Math.sqrt(m.c)*2.4]);
  if(green)blobs.push(["#6dbb6f",15]);
  if(m.f>12)blobs.push(["#e3a33c",7+Math.sqrt(m.f)]);
  if(!blobs.length)blobs.push(["#f3d68c",20]);
  const a0=r()*6.28;
  const b=blobs.map((bl,i)=>{const a=a0+i*6.28/blobs.length,d=blobs.length>1?15:0,x=Math.cos(a)*d,y=Math.sin(a)*d;
    return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${bl[1].toFixed(1)}" ry="${(bl[1]*.8).toFixed(1)}" transform="rotate(${(r()*180)|0} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${bl[0]}"/><ellipse cx="${(x-bl[1]*.3).toFixed(1)}" cy="${(y-bl[1]*.3).toFixed(1)}" rx="${(bl[1]*.3).toFixed(1)}" ry="${(bl[1]*.16).toFixed(1)}" fill="#fff" opacity=".35"/>`;}).join("");
  return `<svg viewBox="-60 -60 120 120" aria-hidden="true"><circle r="57" fill="#000" opacity=".18" cy="4"/><circle r="56" fill="#f7fbf9"/><circle r="43" fill="none" stroke="#dbe8e1" stroke-width="1.5"/>${b}</svg>`;
}

const CSS=`
.w-swipe{position:absolute;inset:0;overflow:hidden;color:#e9fff6;font-family:var(--f);user-select:none;-webkit-user-select:none;
 background:radial-gradient(ellipse 40% 55% at 50% 52%,rgba(126,240,196,.2),transparent 70%),radial-gradient(ellipse 60% 50% at 10% 100%,rgba(40,120,95,.25),transparent 70%),radial-gradient(rgba(126,240,196,.07) 1px,transparent 1.4px) 0 0/24px 24px,#04130e}
.w-swipe *{box-sizing:border-box}
.w-swipe button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.w-swipe :focus-visible{outline:2px solid #7ef0c4;outline-offset:3px;border-radius:12px}
.w-swipe .sw-t{position:absolute;left:32px;top:84px;z-index:2;pointer-events:none}
.w-swipe h2{font-weight:750;font-stretch:75%;font-size:clamp(36px,5vw,72px);letter-spacing:-.04em;line-height:.9;margin:0;color:#fff}
.w-swipe .sw-t p{font-family:var(--s);font-style:italic;font-size:22px;color:#9fd8c2;margin:8px 0 0;max-width:24ch}
.w-swipe .sw-pw{position:absolute;left:50%;top:50%}
.w-swipe .sw-phone{position:absolute;left:0;top:0;width:388px;height:768px;transform-origin:0 0;border-radius:60px;padding:14px;
 background:linear-gradient(145deg,#4a5a55,#151c1a 30%,#0b100f 70%,#3a4743);box-shadow:0 0 0 1.5px #5c6d67 inset,0 40px 90px rgba(0,0,0,.6),0 0 140px rgba(126,240,196,.14)}
.w-swipe .sw-phone::before,.w-swipe .sw-phone::after{content:"";position:absolute;width:4px;border-radius:2px;background:#2c3734}
.w-swipe .sw-phone::before{left:-3px;top:150px;height:60px;box-shadow:0 80px 0 #2c3734}.w-swipe .sw-phone::after{right:-3px;top:190px;height:96px}
.w-swipe .sw-screen{position:relative;width:360px;height:740px;border-radius:46px;overflow:hidden;background:#0a1512}
.w-swipe .sw-island{position:absolute;top:11px;left:50%;width:112px;height:32px;margin-left:-56px;border-radius:20px;background:#000;z-index:9}
.w-swipe .sw-status{height:50px;display:flex;justify-content:space-between;align-items:center;padding:6px 30px 0 34px;font-size:15px;font-weight:650}
.w-swipe .sw-status i{display:inline-block;width:25px;height:12px;border:1.5px solid #cfe;border-radius:4px;position:relative}
.w-swipe .sw-status i::after{content:"";position:absolute;inset:1.5px 5px 1.5px 1.5px;background:#cfe;border-radius:1.5px}
.w-swipe .sw-head{display:flex;align-items:center;gap:10px;padding:6px 20px 0}
.w-swipe .sw-logo{width:30px;height:30px;border-radius:9px;background:#7ef0c4;position:relative;overflow:hidden}
.w-swipe .sw-logo::after{content:"";position:absolute;left:-4px;right:-4px;top:12px;height:6px;background:#04130e;transform:rotate(-24deg)}
.w-swipe .sw-head strong{font-size:20px;font-weight:750;letter-spacing:-.02em}
.w-swipe .sw-head span{margin-left:auto;font-size:12px;padding:6px 10px;border-radius:999px;background:rgba(126,240,196,.12);color:#9fe9cb}
.w-swipe .sw-goal{display:flex;align-items:center;gap:16px;padding:16px 24px 0}
.w-swipe .sw-ring{width:92px;height:92px;flex:none;position:relative}
.w-swipe .sw-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.w-swipe .sw-ring circle{fill:none;stroke-width:9}.w-swipe .sw-ring .tr{stroke:#1b2f28}.w-swipe .sw-ring .fg{stroke:#7ef0c4;stroke-linecap:round;transition:stroke-dashoffset .6s cubic-bezier(.3,1.4,.5,1)}
.w-swipe .sw-ring b{position:absolute;inset:0;display:grid;place-items:center;font-size:28px;font-weight:750;font-variant-numeric:tabular-nums}
.w-swipe .sw-goal div:last-child{font-size:15px;color:#a8cfc0;line-height:1.45}.w-swipe .sw-goal div:last-child strong{display:block;color:#fff;font-size:19px}
.w-swipe .sw-deck{position:absolute;z-index:1;left:22px;right:22px;top:232px;height:370px}
.w-swipe .sw-c{position:absolute;inset:0;border-radius:28px;background:#f3fff9;color:#0a1a14;overflow:hidden;box-shadow:0 18px 40px rgba(0,0,0,.45);touch-action:none;will-change:transform}
.w-swipe .sw-c.st{transition:transform .35s cubic-bezier(.2,1.2,.4,1)}.w-swipe .sw-c.top{cursor:grab}.w-swipe .sw-c.drag{cursor:grabbing;transition:none}
.w-swipe .sw-c .pl{height:232px;display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,#d9f7ea,#bfead8)}
.w-swipe .sw-c .pl svg{width:200px;height:200px}
.w-swipe .sw-c .in{padding:14px 20px}.w-swipe .sw-c em{font-style:normal;font-size:14px;color:#3d7a62}
.w-swipe .sw-c h4{font-size:26px;font-weight:750;letter-spacing:-.02em;line-height:1.05;margin:3px 0 6px}
.w-swipe .sw-c .mc{font-size:15px;color:#3c5a4f}.w-swipe .sw-c .mc b{color:#0a1a14}
.w-swipe .sw-stamp{position:absolute;top:22px;padding:4px 14px;border:3px solid;border-radius:12px;font-size:26px;font-weight:800;opacity:0;pointer-events:none}
.w-swipe .sw-stamp.add{left:20px;color:#14a874;transform:rotate(-14deg)}.w-swipe .sw-stamp.skip{right:20px;color:#e2557a;transform:rotate(14deg)}
.w-swipe .sw-btns{position:absolute;left:0;right:0;top:620px;display:flex;justify-content:center;gap:36px}
.w-swipe .sw-btns button{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#13241e;box-shadow:inset 0 0 0 1.5px rgba(126,240,196,.25);transition:transform .15s}
.w-swipe .sw-btns button:active{transform:scale(.9)}.w-swipe .sw-btns svg{width:26px;height:26px;fill:none;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.w-swipe .sw-tray{position:absolute;left:0;right:0;bottom:22px;height:36px;display:flex;justify-content:center;gap:4px}
.w-swipe .sw-tray span{width:34px;height:34px;animation:sw-pop .45s cubic-bezier(.2,1.6,.4,1) both}.w-swipe .sw-tray svg{width:100%;height:100%}
.w-swipe .sw-hint{position:absolute;left:0;right:0;top:212px;text-align:center;font-size:13px;color:#6f9f8e}
.w-swipe .sw-done{position:absolute;inset:0;z-index:8;background:rgba(6,22,17,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:30px;text-align:center;opacity:0;visibility:hidden;transition:opacity .4s,visibility .4s}
.w-swipe .sw-done.on{opacity:1;visibility:visible}
.w-swipe .sw-done h3{font-size:44px;font-weight:750;font-stretch:75%;letter-spacing:-.03em;margin:0 0 6px;color:#7ef0c4}
.w-swipe .sw-done p{font-size:16px;color:#a8cfc0;margin:0 0 18px}
.w-swipe .sw-done .tr2{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-bottom:22px;max-width:290px}
.w-swipe .sw-done .tr2 div{width:84px;font-size:12px;color:#cfeee2;line-height:1.25}.w-swipe .sw-done .tr2 svg{width:64px;height:64px;display:block;margin:0 auto 4px}
.w-swipe .sw-done.on .tr2 div{animation:sw-pop .5s cubic-bezier(.2,1.6,.4,1) both}
.w-swipe .sw-done button{min-height:48px;padding:12px 26px;border-radius:999px;background:#7ef0c4;color:#04130e;font-weight:700;font-size:16px}
.w-swipe canvas.sw-cf{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:9}
.w-swipe .sw-home{position:absolute;bottom:8px;left:50%;width:120px;height:5px;margin-left:-60px;border-radius:3px;background:#cfe;opacity:.5}
@keyframes sw-pop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:none}}
.w-swipe.rm *{animation:none!important;transition:none!important}
@media (max-width:700px){.w-swipe .sw-t{left:20px}.w-swipe .sw-t p{font-size:18px;max-width:none}}`;

let root=null,raf=0,timers=new Set(),off=[],cfRaf=0;
const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);};

const W={mount(el,api){
  const RM=!!api.reduceMotion;
  root=document.createElement("div");root.className="w-swipe"+(RM?" rm":"");
  root.innerHTML=`<style>${CSS}</style>
  <div class="sw-t"><h2>CalSwipes</h2><p>Swipe your way to dinner.</p></div>
  <div class="sw-pw"><div class="sw-phone"><div class="sw-screen">
   <div class="sw-island"></div><div class="sw-status"><span>9:41</span><i aria-hidden="true"></i></div>
   <div class="sw-head"><div class="sw-logo" aria-hidden="true"></div><strong>CalSwipes</strong><span>Sample menu</span></div>
   <div class="sw-goal"><div class="sw-ring"><svg viewBox="0 0 100 100"><circle class="tr" cx="50" cy="50" r="44"/><circle class="fg" cx="50" cy="50" r="44" stroke-dasharray="276.5" stroke-dashoffset="276.5"/></svg><b>0</b></div>
    <div><strong>of ${GOAL} g protein</strong><span class="sw-kc">0 kcal on your tray</span></div></div>
   <div class="sw-hint">Swipe right to add, left to skip</div>
   <div class="sw-deck" aria-live="polite"></div>
   <div class="sw-btns"><button class="no" aria-label="Skip dish (left arrow)"><svg viewBox="0 0 24 24" stroke="#e2557a"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <button class="yes" aria-label="Add dish to tray (right arrow)"><svg viewBox="0 0 24 24" stroke="#7ef0c4"><path d="M5 12.5l4.5 4.5L19 7"/></svg></button></div>
   <div class="sw-tray" aria-label="Your tray"></div><div class="sw-home"></div>
   <div class="sw-done" role="dialog" aria-label="Meal complete"><h3></h3><p></p><div class="tr2"></div><button>Swipe again</button></div>
   <canvas class="sw-cf"></canvas>
  </div></div></div>`;
  el.appendChild(root);
  const $=s=>root.querySelector(s),deck=$(".sw-deck"),done=$(".sw-done"),fg=$(".sw-ring .fg"),cf=$(".sw-cf");
  let pos=0,tray=[],busy=false,scale=1,top=null;

  const depth=k=>`translate(0,${k*16}px) scale(${1-k*.06})`;
  function card(m){const c=document.createElement("div");c.className="sw-c st";
    c.innerHTML=`<div class="pl">${plate(m)}</div><div class="in"><em>${m.st}</em><h4>${m.name}</h4><div class="mc"><b>${m.p} g</b> protein &nbsp; <b>${m.cal}</b> kcal</div></div><span class="sw-stamp add">Add</span><span class="sw-stamp skip">Skip</span>`;
    c.setAttribute("aria-label",`${m.name}, ${m.st}, ${m.p} grams protein, ${m.cal} kcal`);return c;}
  function stack(){
    deck.querySelectorAll(".sw-c.st").forEach(c=>c.remove());top=null;
    for(let k=2;k>=0;k--){const m=MENU[ORDER[pos+k]];if(!m)continue;const c=card(m);c.style.zIndex=10-k;
      c.style.transform=depth(k+1);deck.appendChild(c);c.offsetWidth;c.style.transform=depth(k);if(k===0){c.classList.add("top");grab(c);top=c;}}
    if(!top&&!done.classList.contains("on"))later(()=>finish(false),300);
  }
  function setX(c,x,y){c.style.transform=`translate(${x}px,${y}px) rotate(${x*.07}deg)`;
    c.querySelector(".add").style.opacity=Math.max(0,Math.min(1,x/90));c.querySelector(".skip").style.opacity=Math.max(0,Math.min(1,-x/90));}
  function grab(c){
    let sx=0,sy=0,x=0,y=0,lx=0,lt=0,vx=0,id=null;
    c.onpointerdown=e=>{if(busy)return;id=e.pointerId;c.setPointerCapture(id);c.classList.add("drag");sx=e.clientX;sy=e.clientY;lx=e.clientX;lt=e.timeStamp;vx=0;};
    c.onpointermove=e=>{if(e.pointerId!==id)return;x=(e.clientX-sx)/scale;y=(e.clientY-sy)/scale*.4;
      const dt=Math.max(1,e.timeStamp-lt);vx=.7*vx+.3*((e.clientX-lx)/scale/dt);lx=e.clientX;lt=e.timeStamp;setX(c,x,y);};
    const up=e=>{if(e.pointerId!==id)return;id=null;c.classList.remove("drag");
      if(Math.abs(x)>100||Math.abs(vx)>.55&&Math.abs(x)>20)decide(Math.sign(x||vx),x,y,vx);
      else spring(c,x,y);x=y=0;};
    c.onpointerup=up;c.onpointercancel=up;
  }
  function spring(c,x,y){ // damped spring back to center
    if(RM){setX(c,0,0);c.style.transform=depth(0);return;}
    let v=0,vy=0;const step=()=>{v=(v-x*.18)*.72;vy=(vy-y*.18)*.72;x+=v;y+=vy;setX(c,x,y);
      if(Math.abs(x)+Math.abs(y)+Math.abs(v)>.3)raf=requestAnimationFrame(step);else{raf=0;c.style.transform=depth(0);}};
    cancelAnimationFrame(raf);raf=requestAnimationFrame(step);
  }
  function decide(dir,x=0,y=0,vx=0){
    if(busy||!top||done.classList.contains("on"))return;
    const c=top,m=MENU[ORDER[pos]];c.classList.remove("st","top");c.onpointerdown=null;c.style.pointerEvents="none";pos++;
    if(dir>0)add(m);
    if(RM){c.remove();}else{let v=dir*Math.max(Math.abs(vx)*16,22),yy=y,vy=-2+Math.random()*4;
      const fly=()=>{if(!root)return;x+=v;yy+=vy;setX(c,x,yy);if(Math.abs(x)<560)requestAnimationFrame(fly);else c.remove();};
      if(!x)setX(c,dir*4,0);requestAnimationFrame(fly);}
    stack();
  }
  function add(m){
    tray.push(m);const p=tray.reduce((s,d)=>s+d.p,0),kc=tray.reduce((s,d)=>s+d.cal,0);
    $(".sw-ring b").textContent=p;fg.style.strokeDashoffset=276.5*(1-Math.min(1,p/GOAL));
    $(".sw-kc").textContent=`${kc} kcal on your tray`;
    const s=document.createElement("span");s.innerHTML=plate(m);$(".sw-tray").appendChild(s);
    if(p>=GOAL){busy=true;later(()=>finish(true),RM?0:520);}
  }
  function finish(ok){
    const p=tray.reduce((s,d)=>s+d.p,0),kc=tray.reduce((s,d)=>s+d.cal,0);busy=true;
    done.querySelector("h3").textContent=ok?"Dinner's set.":"That's the whole menu.";
    done.querySelector("p").textContent=ok?`${p} g protein, ${kc} kcal across ${tray.length} dish${tray.length>1?"es":""}.`:`You got to ${p} of ${GOAL} g protein. Try adding more.`;
    done.querySelector(".tr2").innerHTML=tray.map((m,i)=>`<div style="animation-delay:${.15+i*.1}s">${plate(m)}${m.name}</div>`).join("");
    done.classList.add("on");done.querySelector("button").focus({preventScroll:true});if(ok&&!RM)confetti();
  }
  function reset(){done.classList.remove("on");pos=0;tray=[];busy=false;$(".sw-tray").innerHTML="";$(".sw-ring b").textContent=0;
    fg.style.strokeDashoffset=276.5;$(".sw-kc").textContent="0 kcal on your tray";deck.innerHTML="";stack();}
  function confetti(){
    const d=2,w=cf.width=360*d,h=cf.height=740*d,g=cf.getContext("2d"),cols=["#7ef0c4","#f3fff9","#f3d68c","#b9f5dd"];
    const ps=Array.from({length:90},()=>({x:w/2,y:h*.3,vx:(Math.random()-.5)*26,vy:-Math.random()*26-6,r:Math.random()*6,s:4+Math.random()*7,c:cols[Math.random()*4|0]}));
    let t=0;const step=()=>{g.clearRect(0,0,w,h);t++;ps.forEach(p=>{p.vy+=.9;p.vx*=.985;p.x+=p.vx;p.y+=p.vy;p.r+=.15;
      g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.fillRect(-p.s,-p.s/2,p.s*2,p.s);g.restore();});
      if(t<110)cfRaf=requestAnimationFrame(step);else{g.clearRect(0,0,w,h);cfRaf=0;}};
    cfRaf=requestAnimationFrame(step);
  }
  $(".sw-btns .no").onclick=()=>decide(-1);$(".sw-btns .yes").onclick=()=>decide(1);
  done.querySelector("button").onclick=reset;
  const onKey=e=>{if(e.key==="ArrowLeft"){decide(-1);e.preventDefault();}else if(e.key==="ArrowRight"){decide(1);e.preventDefault();}};
  const pw=$(".sw-pw"),phone=$(".sw-phone"),tt=$(".sw-t");
  const onResize=()=>{const W=innerWidth,H=innerHeight,mob=W<=700;
    const topY=mob?tt.offsetTop+tt.offsetHeight+16:28;
    scale=Math.max(.45,Math.min(1.12,(H-topY-(mob?14:28))/768,(W-(mob?24:64))/388));
    phone.style.transform=`scale(${scale})`;const pwW=388*scale,pwH=768*scale;
    pw.style.left=(W-pwW)/2+"px";pw.style.top=(mob?topY:(H-pwH)/2)+"px";};
  addEventListener("resize",onResize);addEventListener("keydown",onKey);off=[["resize",onResize],["keydown",onKey]];
  pw.style.transform="none";onResize();stack();
},
unmount(){
  cancelAnimationFrame(raf);cancelAnimationFrame(cfRaf);raf=cfRaf=0;timers.forEach(clearTimeout);timers.clear();
  off.forEach(([t,f])=>removeEventListener(t,f));off=[];if(root)root.remove();root=null;
}};
window.WORLDS=window.WORLDS||{};window.WORLDS["swipe"]=W;
})();
