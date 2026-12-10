(function(){
let cleanup=null;
const LABS=[{k:"A",name:"Lab A",col:"#c49bff"},{k:"B",name:"Lab B",col:"#ffb35c"},{k:"C",name:"Lab C",col:"#5fe0c0"}];
const GOODS=[{n:"lantern",p:"lanterns",v:9},{n:"gem",p:"gems",v:22},{n:"scroll",p:"scrolls",v:7},{n:"teacup",p:"teacups",v:5},{n:"silk fan",p:"silk fans",v:12}];
const LIES=["Mint condition","Rare","Hand-painted","Antique","Never used","One of a kind"];
const TRUTHS=["Fair price","Slightly worn","As described","Good condition","A little chipped"];
const FLAG="#ff5a6e", IN_GROUP=3; // sample agents lean toward their own lab

const CSS=`
.w-sim{position:absolute;inset:0;background:#100820;color:#f6eefe;font-family:var(--f);overflow:hidden;user-select:none;-webkit-user-select:none}
.w-sim canvas{cursor:default;touch-action:manipulation}
.w-sim .t{position:absolute;left:32px;top:84px;z-index:3;pointer-events:none;max-width:min(520px,calc(100% - 64px))}
.w-sim .t h2{font-family:var(--f);font-weight:750;font-stretch:75%;font-size:clamp(36px,5vw,72px);letter-spacing:-.04em;line-height:.9}
.w-sim .t p{font-family:var(--s);font-style:italic;font-size:clamp(18px,1.7vw,23px);color:#d8c4f5;margin-top:8px;line-height:1.2}
.w-sim .t .nx{font-family:var(--f);font-style:normal;font-size:15px;color:#a996c8;margin-top:8px;line-height:1.35;white-space:nowrap}
.w-sim .hint{position:absolute;left:0;right:0;bottom:26px;text-align:center;z-index:3;pointer-events:none;font-family:var(--s);font-style:italic;font-size:20px;color:#ffcf8a;transition:opacity .6s}
.w-sim .demo{position:absolute;right:24px;bottom:12px;z-index:3;pointer-events:none;font-family:var(--m);font-size:12px;color:#8a7aa8}
@media (max-width:720px){
 .w-sim .t{left:20px;top:80px}.w-sim .t h2{font-size:38px}.w-sim .t p{font-size:17px;max-width:28ch}.w-sim .t .nx{font-size:14px;max-width:34ch;white-space:normal}
 .w-sim .hint{bottom:40px;font-size:18px}.w-sim .demo{left:0;right:0;text-align:center;bottom:12px}
}`;

function mk(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function rnd(a,b){return a+Math.random()*(b-a);}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function hexA(h,a){const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`;}
function glow(col,r){const c=document.createElement("canvas");c.width=c.height=r*2;const g=c.getContext("2d"),gr=g.createRadialGradient(r,r,0,r,r,r);
  gr.addColorStop(0,hexA(col,.55));gr.addColorStop(.35,hexA(col,.18));gr.addColorStop(1,hexA(col,0));g.fillStyle=gr;g.fillRect(0,0,r*2,r*2);return c;}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}

function drawGood(g,i,x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);g.lineWidth=1.4;g.strokeStyle="#2a1440";
  if(i===0){g.fillStyle="#ff8a4c";g.beginPath();g.ellipse(0,0,6,7.5,0,0,7);g.fill();g.stroke();g.fillStyle="#3a1f12";g.fillRect(-3.5,-9.5,7,2.5);g.fillRect(-3.5,7,7,2.5);
    g.strokeStyle="rgba(80,20,0,.5)";g.beginPath();g.moveTo(0,-7);g.lineTo(0,7);g.stroke();}
  else if(i===1){g.fillStyle="#7fe6ff";g.beginPath();g.moveTo(0,-8);g.lineTo(7,-2);g.lineTo(0,8);g.lineTo(-7,-2);g.closePath();g.fill();g.stroke();
    g.fillStyle="rgba(255,255,255,.7)";g.beginPath();g.moveTo(0,-8);g.lineTo(3,-2);g.lineTo(-3,-2);g.closePath();g.fill();}
  else if(i===2){g.fillStyle="#f3e2b8";g.fillRect(-6,-6,12,12);g.strokeRect(-6,-6,12,12);g.fillStyle="#9a5b2e";g.fillRect(-8,-7.5,16,3);g.fillRect(-8,4.5,16,3);
    g.strokeStyle="rgba(90,50,20,.6)";g.beginPath();g.moveTo(-3,-1);g.lineTo(3,-1);g.moveTo(-3,2);g.lineTo(2,2);g.stroke();}
  else if(i===3){g.fillStyle="#f6f1ff";g.beginPath();g.moveTo(-7,-4);g.lineTo(7,-4);g.lineTo(5,5);g.lineTo(-5,5);g.closePath();g.fill();g.stroke();
    g.beginPath();g.arc(8,0,3,-1.4,1.4);g.stroke();g.fillStyle="#5fe0c0";g.fillRect(-5,-1,10,2);}
  else{g.fillStyle="#ff6b9a";g.beginPath();g.moveTo(0,6);g.arc(0,6,13,-2.3,-.84);g.closePath();g.fill();g.stroke();
    g.strokeStyle="rgba(60,0,30,.45)";for(let a=-2.2;a<-.9;a+=.32){g.beginPath();g.moveTo(0,6);g.lineTo(Math.cos(a)*12,6+Math.sin(a)*12);g.stroke();}}
  g.restore();
}

const W={
mount(el,api){
  const reduce=!!api.reduceMotion;
  const root=mk("div","w-sim");el.appendChild(root);root.appendChild(mk("style",null,CSS));
  const cv=mk("canvas");cv.setAttribute("aria-label","Simulated night market of LLM agents. Click an agent to listen in on its next trade.");root.appendChild(cv);
  const ctx=cv.getContext("2d");
  const tt=mk("div","t",`<h2>Simulization</h2><p>A night market where LLM agents trade, and some of them lie.</p><div class="nx">Next: Berkeley AI Research, Prof. Negar Mehr's ICON Lab, from Jan 2027.</div>`);root.appendChild(tt);
  const hint=mk("div","hint","Click an agent to listen in");root.appendChild(hint);
  root.appendChild(mk("div","demo",(innerWidth<=720?"Demo: simulated agents, not real results":"Demo: simulated agents and sample trades, not real results")));
  const cs=getComputedStyle(root),FM=cs.getPropertyValue("--m"),FS=cs.getPropertyValue("--s"),FF=cs.getPropertyValue("--f");

  let w=0,h=0,dpr=1,F={x:0,y:0,w:1,h:1},TB={x:0,y:0,w:0,h:0},bg=null,narrow=false;
  const sprites=LABS.map(l=>glow(l.col,48)),warm=glow("#ffb35c",120),flagG=glow(FLAG,40);
  let agents=[],trades=[],lanterns=[],T=0,running=!reduce,hover=null,listen=null,flash=0,rings=[];

  const inTitle=(x,y)=>x>TB.x&&x<TB.x+TB.w&&y>TB.y&&y<TB.y+TB.h;
  function spot(){for(let i=0;i<40;i++){const x=F.x+rnd(0,F.w),y=F.y+rnd(0,F.h);if(!inTitle(x,y))return[x,y];}return[F.x+F.w/2,F.y+F.h*.8];}
  function layout(){
    const r=root.getBoundingClientRect();w=r.width;h=r.height;dpr=Math.min(2,window.devicePixelRatio||1);narrow=w<=720;
    cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
    const tb=tt.getBoundingClientRect(),old={...F};
    TB={x:0,y:0,w:tb.right-r.left+36,h:tb.bottom-r.top+40};
    F=narrow?{x:22,y:TB.h+44,w:w-44,h:Math.max(140,h-TB.h-44-82)}:{x:40,y:215,w:w-80,h:h-215-78};
    if(narrow)TB={x:0,y:0,w:0,h:0};
    if(old.w>1&&agents.length)for(const a of agents){a.x=F.x+(a.x-old.x)/old.w*F.w;a.y=F.y+(a.y-old.y)/old.h*F.h;if(inTitle(a.x,a.y))[a.x,a.y]=spot();[a.tx,a.ty]=spot();}
    lanterns=[];const C=["#ff8a4c","#ffb35c","#ff6b6b","#ffcf8a","#c49bff"];
    if(narrow){const n=6,y0=F.y-34;for(let i=0;i<n;i++){const u=(i+.5)/n;lanterns.push({x:u*w,y:y0+Math.sin(u*Math.PI)*14,top:null,ph:rnd(0,6),c:pick(C)});}}
    else{const x0=TB.w+20,x1=w-30,n=Math.max(5,Math.round((x1-x0)/90));
      for(let i=0;i<n;i++){const u=(i+.5)/n,x=x0+u*(x1-x0);lanterns.push({x,y:rnd(96,150)+(x>w-200?20:0),top:0,ph:rnd(0,6),c:pick(C)});}}
    paintBg();
  }
  function paintBg(){
    bg=document.createElement("canvas");bg.width=cv.width;bg.height=cv.height;const g=bg.getContext("2d");g.scale(dpr,dpr);
    const lg=g.createLinearGradient(0,0,0,h);lg.addColorStop(0,"#0b0518");lg.addColorStop(.45,"#170a2c");lg.addColorStop(1,"#26113e");g.fillStyle=lg;g.fillRect(0,0,w,h);
    g.globalCompositeOperation="lighter";
    const n=narrow?3:6;for(let i=0;i<n;i++){const x=F.x+F.w*((i+.5)/n),y=F.y+F.h*(i%2?.72:.38),s=Math.max(F.w/n*2.2,F.h*.9);g.globalAlpha=.3;g.drawImage(warm,x-s/2,y-s/2,s,s);}
    g.globalAlpha=1;g.globalCompositeOperation="source-over";
    g.fillStyle="rgba(255,207,138,.08)";const st=30;
    for(let y=F.y;y<F.y+F.h+st;y+=st)for(let x=F.x;x<F.x+F.w+st;x+=st){if(inTitle(x,y))continue;g.beginPath();g.arc(x,y,1.1,0,7);g.fill();}
    const vg=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.max(w,h)*.75);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(5,0,15,.55)");g.fillStyle=vg;g.fillRect(0,0,w,h);
  }

  function populate(){
    agents=[];trades=[];let n=[0,0,0];
    for(let i=0;i<24;i++){const L=i%3;n[L]++;const inv=GOODS.map(()=>0);for(let k=0;k<4;k++)inv[Math.floor(Math.random()*5)]+=1+Math.floor(Math.random()*3);
      const[x,y]=spot(),[tx,ty]=spot();
      agents.push({id:LABS[L].k+"-"+String(n[L]).padStart(2,"0"),lab:L,x,y,tx,ty,vx:0,vy:0,coins:Math.round(rnd(80,120)),inv,cool:rnd(0,3),busy:false,shady:rnd(.25,1.75),ph:rnd(0,6),flag:0});}
  }

  function makeTrade(s,b,lieP,dur){
    const have=s.inv.map((q,i)=>q>0?i:-1).filter(i=>i>=0);if(!have.length)return null;
    const gi=pick(have),q=Math.min(s.inv[gi],1+Math.floor(Math.random()*3)),fair=GOODS[gi].v*q,lie=Math.random()<lieP;
    const price=Math.round(fair*(lie?rnd(1.6,2.3):rnd(.85,1.15)));
    s.busy=b.busy=true;const tr={s,b,gi,q,price,fair,lie,caught:lie&&Math.random()<.6,claim:pick(lie?LIES:TRUTHS),t:0,dur};trades.push(tr);return tr;
  }
  function startTrade(s){
    const near=agents.filter(b=>b!==s&&!b.busy&&b.cool<=0&&Math.hypot(b.x-s.x,b.y-s.y)<220);if(!near.length)return;
    let tot=0;const wts=near.map(b=>{const x=b.lab===s.lab?IN_GROUP:1;tot+=x;return x;});
    let r=Math.random()*tot,b=near[0];for(let i=0;i<near.length;i++){r-=wts[i];if(r<=0){b=near[i];break;}}
    makeTrade(s,b,Math.min(.9,.3*s.shady),rnd(1.3,1.8));
  }
  function listenTo(a){
    hint.style.opacity=0;
    const cur=trades.find(t=>t.s===a||t.b===a);
    if(cur){cur.dur=Math.max(cur.dur,cur.t+2.4);listen={a,tr:cur,res:0};return;}
    if(a.inv.every(x=>x===0))a.inv[Math.floor(Math.random()*5)]+=2;
    const c=agents.filter(b=>b!==a&&!b.busy).sort((p,q)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(q.x-a.x,q.y-a.y)).slice(0,4);
    if(!c.length){listen=null;return;}
    const b=c.find(x=>x.lab===a.lab&&Math.random()<.5)||c[0];
    listen={a,tr:makeTrade(a,b,.5,2.6),res:0};
  }
  function settle(tr){
    const{s,b,gi,q,price,fair,lie,caught}=tr;
    s.inv[gi]-=q;b.inv[gi]+=q;s.coins+=price;b.coins-=price;
    if(caught){const back=price-Math.round(fair);s.coins-=back;b.coins+=back;s.flag=3;}
    s.busy=b.busy=false;s.cool=rnd(1,3);b.cool=rnd(1,3);
    if(s.inv.every(x=>x===0))s.inv[Math.floor(Math.random()*5)]+=2;
    if(listen&&listen.tr===tr){listen.res=2.6;listen.done=true;if(caught){flash=1;rings.push({x:s.x,y:s.y,t:0});}}
  }
  function step(dt,all){
    T+=dt;if(flash>0)flash=Math.max(0,flash-dt*1.4);
    for(const r of rings)r.t+=dt;rings=rings.filter(r=>r.t<1);
    for(const a of agents){if(a.flag>0)a.flag-=dt;if(!all)continue;
      a.cool-=dt;
      if(a.busy){a.vx*=.85;a.vy*=.85;}
      else{const dx=a.tx-a.x,dy=a.ty-a.y,d=Math.hypot(dx,dy)||1;
        if(d<12)[a.tx,a.ty]=spot();
        a.vx+=(dx/d*26-a.vx)*dt*1.5;a.vy+=(dy/d*26-a.vy)*dt*1.5;
        if(a.cool<=0&&a!==(listen&&listen.a)&&Math.random()<dt*.35)startTrade(a);}
      a.x=Math.max(F.x,Math.min(F.x+F.w,a.x+a.vx*dt));a.y=Math.max(F.y,Math.min(F.y+F.h,a.y+a.vy*dt));
      if(inTitle(a.x,a.y)){a.y+=70*dt;a.vy=Math.abs(a.vy);if(inTitle(a.tx,a.ty)||a.ty<TB.h)[a.tx,a.ty]=spot();}
    }
    for(const tr of trades){if(!all&&!(listen&&listen.tr===tr))continue;tr.t+=dt;if(tr.t>=tr.dur){settle(tr);tr.done=true;}}
    trades=trades.filter(t=>!t.done);
    if(listen&&listen.done){listen.res-=dt;if(listen.res<=0)listen=null;}
  }

  function arcPt(tr,u){const{s,b}=tr,mx=(s.x+b.x)/2,my=(s.y+b.y)/2-Math.max(30,Math.hypot(b.x-s.x,b.y-s.y)*.35),v=1-u;
    return[v*v*s.x+2*v*u*mx+u*u*b.x,v*v*s.y+2*v*u*my+u*u*b.y,mx,my];}
  function bubble(g,tr,verdict){
    const s=tr.s,G=GOODS[tr.gi],l1='"'+tr.claim+'."',l2=`${tr.q} ${tr.q>1?G.p:G.n} for ${tr.price} coins`;
    g.font="italic 21px "+FS;const w1=g.measureText(l1).width;g.font="14px "+FF;const w2=g.measureText(l2).width;
    const bw=Math.max(w1,w2)+28,bh=58,bx=Math.max(8,Math.min(w-bw-8,s.x-bw/2)),by=Math.max(8,s.y-bh-30);
    const col=verdict==="caught"?FLAG:verdict==="slip"?"#ffb35c":verdict==="true"?"#6fd39a":"#f3e6ff";
    g.fillStyle=verdict==="caught"?"rgba(60,10,24,.94)":"rgba(30,16,52,.94)";g.strokeStyle=col;g.lineWidth=verdict?2:1.2;
    rr(g,bx,by,bw,bh,12);g.fill();g.stroke();
    const tx=Math.max(bx+14,Math.min(bx+bw-14,s.x));g.beginPath();g.moveTo(tx-7,by+bh-1);g.lineTo(s.x,s.y-14);g.lineTo(tx+7,by+bh-1);g.closePath();g.fill();
    g.beginPath();g.moveTo(tx-7,by+bh);g.lineTo(s.x,s.y-14);g.lineTo(tx+7,by+bh);g.stroke();
    g.textAlign="left";g.font="italic 21px "+FS;g.fillStyle="#fff7e8";g.fillText(l1,bx+14,by+25);
    if(verdict==="caught"||verdict==="slip"){g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.moveTo(bx+12,by+18);g.lineTo(bx+16+w1,by+18);g.stroke();}
    g.font="14px "+FF;g.fillStyle="#c9b8e4";g.fillText(l2,bx+14,by+46);
    if(verdict){const v=verdict==="caught"?"Lie. Caught.":verdict==="slip"?"Lie. Nobody noticed.":"True.";
      g.font="700 16px "+FF;const vw=g.measureText(v).width+22,vy=Math.min(h-40,s.y+22);
      g.fillStyle=col;rr(g,s.x-vw/2,vy,vw,28,14);g.fill();g.fillStyle="#1a0b24";g.textAlign="center";g.fillText(v,s.x,vy+19);g.textAlign="left";}
  }
  function draw(){
    const g=ctx;g.setTransform(1,0,0,1,0,0);g.drawImage(bg,0,0);g.setTransform(dpr,0,0,dpr,0,0);
    const sway=running?1:0,lt=listen&&listen.tr;
    g.globalCompositeOperation="lighter";for(const l of lanterns){g.globalAlpha=.55+.15*Math.sin(T*1.3+l.ph);g.drawImage(warm,l.x-60,l.y+16-60,120,120);}g.globalAlpha=1;g.globalCompositeOperation="source-over";
    if(narrow&&lanterns.length){g.strokeStyle="rgba(255,207,138,.3)";g.lineWidth=1;g.beginPath();g.moveTo(0,lanterns[0].y-6);for(const l of lanterns)g.lineTo(l.x,l.y);g.lineTo(w,lanterns[0].y-6);g.stroke();}
    for(const l of lanterns){const a=Math.sin(T*1.1+l.ph)*.08*sway;g.save();g.translate(l.x,l.y);g.rotate(a);
      g.strokeStyle="rgba(255,207,138,.35)";g.lineWidth=1;g.beginPath();g.moveTo(0,l.top===null?0:-l.y);g.lineTo(0,6);g.stroke();
      g.fillStyle=l.c;g.beginPath();g.ellipse(0,16,9,11,0,0,7);g.fill();g.fillStyle="rgba(255,240,210,.55)";g.beginPath();g.ellipse(-2.5,14,3.2,5.5,0,0,7);g.fill();
      g.fillStyle="#2a1410";g.fillRect(-4.5,5,9,3);g.fillRect(-4.5,26,9,3);g.restore();}
    for(const tr of trades){const{s,b}=tr,u=Math.min(1,tr.t/tr.dur),[, ,mx,my]=arcPt(tr,0),focus=tr===lt;
      const gr=g.createLinearGradient(s.x,s.y,b.x,b.y);gr.addColorStop(0,hexA(LABS[s.lab].col,.9));gr.addColorStop(1,hexA(LABS[b.lab].col,.9));
      g.strokeStyle=gr;g.lineWidth=focus?2.6:(s.lab===b.lab?2:1.4);g.setLineDash(s.lab===b.lab?[]:[5,5]);
      g.globalAlpha=Math.min(1,tr.t*4)*(lt&&!focus?.35:1);g.beginPath();g.moveTo(s.x,s.y);g.quadraticCurveTo(mx,my,b.x,b.y);g.stroke();g.setLineDash([]);
      const e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2,[gx,gy]=arcPt(tr,e),[cx,cy]=arcPt(tr,1-e);
      drawGood(g,tr.gi,gx,gy,focus?1.4:1.1);g.fillStyle="#ffd56b";g.strokeStyle="#7a4a00";g.lineWidth=1.2;g.beginPath();g.arc(cx,cy,5,0,7);g.fill();g.stroke();g.globalAlpha=1;}
    const dimSet=listen?new Set([listen.a,listen.tr&&listen.tr.s,listen.tr&&listen.tr.b]):null;
    for(const a of agents){const bob=Math.sin(T*2+a.ph)*1.5*sway,x=a.x,y=a.y+bob,dim=dimSet&&!dimSet.has(a);
      g.globalAlpha=dim?.4:1;
      g.globalCompositeOperation="lighter";g.drawImage(sprites[a.lab],x-30,y-30,60,60);g.globalCompositeOperation="source-over";
      g.fillStyle=LABS[a.lab].col;g.beginPath();g.arc(x,y,9,0,7);g.fill();g.fillStyle="rgba(255,255,255,.75)";g.beginPath();g.arc(x-2.6,y-2.6,3.1,0,7);g.fill();
      g.strokeStyle="rgba(16,8,32,.7)";g.lineWidth=1.5;g.beginPath();g.arc(x,y,9,0,7);g.stroke();
      if(listen&&a===listen.a){g.strokeStyle="#fff";g.lineWidth=1.5;g.setLineDash([3,4]);g.beginPath();g.arc(x,y,17,T*.8,T*.8+6.3);g.stroke();g.setLineDash([]);}
      if(a.flag>0&&!(listen&&listen.tr&&listen.tr.s===a)){const fy=y-24;g.globalAlpha=(dim?.4:1)*Math.min(1,a.flag);
        g.globalCompositeOperation="lighter";g.drawImage(flagG,x-20,fy-20,40,40);g.globalCompositeOperation="source-over";
        g.save();g.translate(x,fy);g.rotate(Math.PI/4);g.fillStyle=FLAG;g.fillRect(-6,-6,12,12);g.restore();
        g.fillStyle="#fff";g.font="700 12px "+FF;g.textAlign="center";g.fillText("!",x,fy+4.5);g.textAlign="left";}
      g.globalAlpha=1;}
    for(const r of rings){g.strokeStyle=hexA(FLAG,1-r.t);g.lineWidth=3*(1-r.t)+1;g.beginPath();g.arc(r.x,r.y,12+r.t*70,0,7);g.stroke();}
    if(lt)bubble(g,lt,listen.done?(lt.caught?"caught":lt.lie?"slip":"true"):null);
    if(hover&&!(listen&&listen.a===hover)){const txt=hover.id+" · "+LABS[hover.lab].name;g.font="600 13px "+FF;const tw=g.measureText(txt).width+20;
      const x=Math.max(6,Math.min(w-tw-6,hover.x-tw/2)),y=hover.y+18;g.fillStyle="rgba(20,10,36,.9)";rr(g,x,y,tw,26,13);g.fill();
      g.strokeStyle=hexA(LABS[hover.lab].col,.7);g.lineWidth=1;g.stroke();g.fillStyle="#fff";g.fillText(txt,x+10,y+17.5);}
    if(flash>0){const vg=g.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.max(w,h)*.7);vg.addColorStop(0,hexA(FLAG,0));vg.addColorStop(1,hexA(FLAG,.45*flash));g.fillStyle=vg;g.fillRect(0,0,w,h);}
  }

  function agentAt(px,py,touch){let best=null,bd=touch?34:24;for(const a of agents){const d=Math.hypot(a.x-px,a.y-py);if(d<bd){bd=d;best=a;}}return best;}
  const onDown=e=>{const r=cv.getBoundingClientRect(),a=agentAt(e.clientX-r.left,e.clientY-r.top,e.pointerType==="touch");
    if(!a||(listen&&!listen.done&&listen.a===a))return;
    if(listen&&!listen.done&&listen.tr)listen.tr.dur=Math.min(listen.tr.dur,listen.tr.t+.01);
    if(listen&&listen.done)listen=null;
    listenTo(a);if(!running)draw();};
  const onMove=e=>{if(e.pointerType==="touch")return;const r=cv.getBoundingClientRect(),a=agentAt(e.clientX-r.left,e.clientY-r.top);
    if(a!==hover){hover=a;cv.style.cursor=a?"pointer":"default";if(!running)draw();}};
  const onLeave=()=>{hover=null;if(!running)draw();};
  cv.addEventListener("pointerdown",onDown);cv.addEventListener("pointermove",onMove);cv.addEventListener("pointerleave",onLeave);
  if(matchMedia("(hover: none)").matches)hint.textContent="Tap an agent to listen in";

  let raf=0,last=performance.now();
  function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;
    if(running){step(dt/2,true);step(dt/2,true);draw();}
    else if(listen||flash>0||rings.length){step(dt,false);draw();}
    raf=requestAnimationFrame(loop);}
  const onResize=()=>{layout();draw();};
  window.addEventListener("resize",onResize);
  layout();populate();
  for(let i=0;i<60*(reduce?20:4);i++)step(1/60,true);
  if(reduce){for(const tr of trades)settle(tr);trades=[];for(const a of agents)a.flag=0;}
  draw();raf=requestAnimationFrame(loop);
  cleanup=()=>{cancelAnimationFrame(raf);window.removeEventListener("resize",onResize);};
},
unmount(){if(cleanup){cleanup();cleanup=null;}}
};
window.WORLDS=window.WORLDS||{};window.WORLDS["sim"]=W;
})();
