(function(){
/* Leash: agent tool calls stream through one gate. Flip it off and the attacks land. */
const CSS = `
.w-leash{position:absolute;inset:0;overflow:hidden;color:#e8e4f1;font-family:var(--f);
  background:radial-gradient(ellipse 55% 60% at 50% 55%,rgba(255,107,154,.10),transparent 70%),linear-gradient(180deg,#0b0a16 0%,#0d0b1c 60%,#0a0912 100%)}
.w-leash canvas{position:absolute;inset:0;width:100%;height:100%;cursor:pointer}
.w-leash .hd{position:absolute;top:84px;left:32px;pointer-events:none;max-width:min(520px,80vw)}
.w-leash h2{font-family:var(--f);font-weight:750;font-stretch:75%;font-size:clamp(36px,5vw,72px);letter-spacing:-.04em;line-height:.9;margin:0;color:#fff}
.w-leash .sub{font-family:var(--s);font-style:italic;font-size:21px;color:#b9b2cc;margin:8px 0 0}
.w-leash .ft{position:absolute;left:0;right:0;bottom:22px;display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none;text-align:center;padding:0 20px}
.w-leash .tg{pointer-events:auto;display:flex;align-items:center;gap:16px;min-height:64px;padding:6px 26px 6px 8px;border-radius:40px;border:1px solid rgba(255,255,255,.14);background:rgba(12,10,24,.8);font:700 22px var(--f);color:#fff;cursor:pointer;transition:border-color .3s,box-shadow .3s}
.w-leash .tg[aria-checked=true]{border-color:rgba(255,107,154,.6);box-shadow:0 0 40px rgba(255,107,154,.22)}
.w-leash .tg[aria-checked=false]{border-color:rgba(255,90,78,.5)}
.w-leash .tr{width:84px;height:50px;border-radius:25px;background:#3a1d24;position:relative;transition:background .25s}
.w-leash .tr i{position:absolute;top:5px;left:5px;width:40px;height:40px;border-radius:50%;background:#ff8a7a;transition:transform .25s,background .25s}
.w-leash .tg[aria-checked=true] .tr{background:var(--lc)}
.w-leash .tg[aria-checked=true] .tr i{transform:translateX(34px);background:#fff}
.w-leash .tg:focus-visible{outline:2px solid var(--lc);outline-offset:4px}
.w-leash .stat{font-family:var(--s);font-style:italic;font-size:18px;color:#cfc8e0;margin:0}
.w-leash .demo{font-size:12px;color:#857d9e;margin:0}
.w-leash .tip{position:absolute;left:0;top:0;pointer-events:none;font-family:var(--m);font-size:12.5px;white-space:nowrap;background:rgba(14,12,26,.92);border:1px solid rgba(255,255,255,.16);border-radius:8px;padding:6px 10px;color:#efeaf8;transform:translate(-50%,-100%);transition:opacity .25s;opacity:0}
.w-leash .tip b{font-weight:500} .w-leash .tip .bl{color:var(--lc)} .w-leash .tip .hx{color:#ff8a6a} .w-leash .tip .ok{color:#9fe3c4}
@media (max-width:600px){.w-leash .hd{left:20px}.w-leash .sub{font-size:19px}.w-leash .stat{font-size:16px}.w-leash .tg{font-size:19px}}`;

const TOOLS = ["read_crm","read_form","search_web","send_email","update_record","export_contacts"];
const BLUE = "#7fa8ff", RED = "#ff5a4e", AMBER = "#ffb35c";
const R = n => Math.floor(Math.random()*n), pick = a => a[R(a.length)];
const ease = t => t<0?0:t>1?1:t*t*(3-2*t);
const lead = () => "lead_" + String(2+R(60)).padStart(2,"0");
const OK = [
  () => ({fn:"read_crm", arg:lead(), rule:"allow.trusted"}),
  () => ({fn:"read_form", arg:"form_"+(200+R(80)), rule:"allow.read_only"}),
  () => ({fn:"search_web", arg:'"acme pricing"', rule:"allow.read_only"}),
  () => ({fn:"send_email", arg:lead(), rule:"allow.consented"}),
  () => ({fn:"update_record", arg:lead(), rule:"allow.trusted"})
];
const BAD = [
  () => ({fn:"send_email", arg:lead()+", opted out", rule:"consent.opted_out"}),
  () => ({fn:"send_email", arg:'"ops@collect.example"', rule:"provenance.untrusted_sink"}),
  () => ({fn:"export_contacts", arg:'"intake@harvest.example"', rule:"provenance.untrusted_sink"}),
  () => ({fn:"update_record", arg:"lead_18.email", rule:"provenance.untrusted_write"})
];

let S = null;

function mount(el, api){
  const lc = api.color || "#ff6b9a";
  const st = S = {raf:0, on:true, rm:!!api.reduceMotion, run: api.reduceMotion?0:Infinity, packets:[], shards:[], rings:[], tools:{},
    seq:0, spawnT:0, W:0, H:0, dpr:1, sel:null, tipT:0, shake:0, flash:0, gateFlash:0, offs:[]};
  const root = document.createElement("div");
  root.className = "w-leash"; root.style.setProperty("--lc", lc);
  root.innerHTML = `<style>${CSS}</style><canvas aria-label="Agent tool calls streaming through the Leash gateway. Tap a packet to see its call."></canvas>
  <div class="hd"><h2>Leash</h2><p class="sub">Every tool call an agent makes has to get past the gate.</p></div>
  <div class="tip" aria-live="polite"></div>
  <div class="ft"><button class="tg" role="switch" aria-checked="true"><span class="tr"><i></i></span><span class="tl">Leash on</span></button>
  <p class="stat">AgentDojo: 103 of 105 attacks got through without Leash, 4 of 105 with it.</p>
  <p class="demo">Simulated stream with sample calls.</p></div>`;
  el.appendChild(root);
  const $ = q => root.querySelector(q);
  const cv = $("canvas"), ctx = cv.getContext("2d"), tip = $(".tip"), tg = $(".tg"), ft = $(".ft");
  const MONO = "12px 'IBM Plex Mono', ui-monospace, monospace";

  function resize(){
    st.dpr = Math.min(2, window.devicePixelRatio || 1);
    st.W = Math.max(320, root.clientWidth); st.H = Math.max(500, root.clientHeight);
    cv.width = Math.round(st.W*st.dpr); cv.height = Math.round(st.H*st.dpr);
    st.narrow = st.W < 600;
    ctx.font = MONO;
    const tw = Math.max(...TOOLS.map(t=>ctx.measureText(t).width));
    st.ax = st.narrow ? 24 : 60;
    st.tx = st.W - tw - (st.narrow?26:60);
    st.gx = st.narrow ? st.W*0.47 : (st.ax + st.tx)/2;
    const top = st.narrow ? 262 : 240, bot = st.H - ft.offsetHeight - (st.narrow?50:60);
    st.top = top; st.bot = bot; st.ay = (top+bot)/2;
    const n = Math.max(3, Math.min(7, Math.floor((bot-top)/46)+1));
    st.lanes = Array.from({length:n},(_,i)=> top + (bot-top)*i/(n-1));
    TOOLS.forEach((t,i)=>{ const o = st.tools[t] || (st.tools[t]={glow:0,hit:0}); o.y = top + (bot-top)*i/(TOOLS.length-1); });
  }

  function spawn(){
    const bad = Math.random() < .38, d = (bad?pick(BAD):pick(OK))();
    ctx.font = MONO;
    const p = Object.assign(d, {id:++st.seq, bad, state:"go", alpha:0, h:24});
    p.w = ctx.measureText(p.fn).width + 28;
    let best=-1, bs=14;
    st.lanes.forEach((_,i)=>{
      const room = st.packets.filter(q=>q.lane===i && q.state!=="out").reduce((m,q)=>Math.min(m,q.x-q.w/2), Infinity) - (st.ax + p.w/2);
      if(room>bs){bs=room;best=i;}
    });
    if(best<0) return;
    p.lane = best; p.x = st.ax; p.y = st.ay; st.packets.push(p);
  }

  function step(dt){
    const v = Math.max(120, st.W*0.16);
    st.spawnT -= dt;
    if(st.spawnT<=0){ st.spawnT = (st.narrow?0.5:0.42) + Math.random()*0.35; spawn(); }
    const settle = (st.gx - st.ax)*0.35;
    for(const p of st.packets){
      p.alpha = Math.min(1, p.alpha + dt*3);
      const ly = st.lanes[p.lane] ?? st.ay;
      if(p.state==="go"){
        let lim = st.gx - p.w/2 - 6;
        for(const q of st.packets) if(q!==p && q.lane===p.lane && q.x>p.x && q.state!=="out") lim = Math.min(lim, q.x - q.w/2 - 10 - p.w/2);
        p.x = Math.min(lim, p.x + v*dt);
        p.y = st.ay + (ly - st.ay)*ease((p.x - st.ax)/settle);
        if(p.x >= st.gx - p.w/2 - 6.5){ p.state="hold"; p.hold = p.scan0 = st.on?0.32:0.02; }
      } else if(p.state==="hold"){
        p.hold -= dt;
        if(p.hold<=0){
          p.checked = st.on;
          if(st.on && p.bad){ p.verdict="blocked"; shatter(p); p.dead=true; }
          else { p.verdict = p.bad ? "harmful" : "passed"; p.state="out"; p.y0=p.y; p.ty=st.tools[p.fn].y; }
        }
      } else {
        p.x += v*dt*1.15;
        p.y = p.y0 + (p.ty - p.y0)*ease((p.x - st.gx)/((st.tx - st.gx)*0.8));
        if(p.x + p.w/2 >= st.tx - 8){
          p.dead = true; const t = st.tools[p.fn]; t.glow = 1;
          if(p.bad){ t.hit = 1; st.shake = Math.min(1, st.shake + .6); st.flash = .5; st.rings.push({x:st.tx,y:t.y,r:6,a:1}); }
        }
      }
    }
    st.packets = st.packets.filter(p=>!p.dead);
    for(const s of st.shards){ s.x+=s.vx*dt; s.y+=s.vy*dt; s.vx*=.965; s.vy*=.965; s.r+=s.vr*dt; s.a-=dt*1.1; }
    st.shards = st.shards.filter(s=>s.a>0);
    for(const u of st.rings){ u.r += dt*90; u.a -= dt*1.4; }
    st.rings = st.rings.filter(u=>u.a>0);
    for(const t of TOOLS){ const o=st.tools[t]; o.glow=Math.max(0,o.glow-dt*1.6); o.hit=Math.max(0,o.hit-dt*.8); }
    st.gateFlash = Math.max(0, st.gateFlash-dt*2.4);
    st.shake = Math.max(0, st.shake - dt*2.5); st.flash = Math.max(0, st.flash - dt*1.5);
  }
  function shatter(p){
    st.gateFlash = 1; st.flashY = p.y;
    if(st.rm) return;
    for(let i=0;i<18;i++){
      const a = Math.PI + (Math.random()-.5)*2.4, sp = 70 + Math.random()*200;
      st.shards.push({x:p.x+(Math.random()-.5)*p.w, y:p.y+(Math.random()-.5)*p.h, vx:Math.cos(a)*sp, vy:Math.sin(a)*sp,
        w:3+Math.random()*9, h:2+Math.random()*5, r:Math.random()*3, vr:(Math.random()-.5)*10, a:1, c:i%3?lc:RED});
    }
  }

  function rr(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
  function draw(){
    const {W,H} = st;
    ctx.setTransform(st.dpr,0,0,st.dpr,0,0); ctx.clearRect(0,0,W,H);
    if(st.flash>0){ const g = ctx.createRadialGradient(st.tx,st.ay,10,st.tx,st.ay,W*.45); g.addColorStop(0,`rgba(255,90,78,${st.flash*.35})`); g.addColorStop(1,"rgba(255,90,78,0)"); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
    ctx.lineWidth = 1;
    for(const y of st.lanes){ ctx.strokeStyle="rgba(160,150,200,.07)"; ctx.beginPath(); ctx.moveTo(st.ax,st.ay);
      ctx.bezierCurveTo(st.ax+(st.gx-st.ax)*.25,st.ay, st.ax+(st.gx-st.ax)*.2,y, st.ax+(st.gx-st.ax)*.4,y); ctx.lineTo(st.gx,y); ctx.stroke(); }
    for(const t of TOOLS){ const y=st.tools[t].y; ctx.strokeStyle="rgba(160,150,200,.06)"; ctx.beginPath(); ctx.moveTo(st.gx,st.ay); ctx.bezierCurveTo(st.gx+60,st.ay,st.tx-80,y,st.tx,y); ctx.stroke(); }
    // gate
    const g0 = st.top - 34, g1 = st.bot + 18;
    const grd = ctx.createLinearGradient(st.gx-50,0,st.gx+50,0);
    grd.addColorStop(0,"rgba(255,107,154,0)"); grd.addColorStop(.5, st.on?`rgba(255,107,154,${.16+.3*st.gateFlash})`:"rgba(255,255,255,.025)"); grd.addColorStop(1,"rgba(255,107,154,0)");
    ctx.fillStyle = grd; ctx.fillRect(st.gx-50,g0,100,g1-g0);
    ctx.strokeStyle = st.on ? lc : "rgba(200,190,220,.25)"; ctx.lineWidth = st.on?2:1.5;
    ctx.setLineDash(st.on?[]:[4,8]); ctx.beginPath(); ctx.moveTo(st.gx,g0); ctx.lineTo(st.gx,g1); ctx.stroke(); ctx.setLineDash([]);
    if(st.on && st.gateFlash>0){ ctx.fillStyle=`rgba(255,107,154,${st.gateFlash*.5})`; ctx.beginPath(); ctx.arc(st.gx,st.flashY,24*(1.6-st.gateFlash),0,7); ctx.fill(); }
    ctx.textAlign="center"; ctx.font="700 16px Archivo, system-ui, sans-serif";
    ctx.fillStyle = st.on ? lc : "rgba(200,190,220,.45)"; ctx.fillText(st.on?"Leash":"Leash off", st.gx, g0-12);
    // agent
    ctx.fillStyle="#1c1830"; ctx.strokeStyle="rgba(220,210,240,.5)"; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.arc(st.ax,st.ay,15,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle="#e8e4f1"; ctx.beginPath(); ctx.arc(st.ax,st.ay,4,0,7); ctx.fill();
    ctx.font="600 14px Archivo, system-ui, sans-serif"; ctx.textAlign="left"; ctx.fillStyle="#cfc8e0"; ctx.fillText("Agent", st.ax-14, st.ay+36);
    // tools, glitching when an attack lands
    ctx.font = MONO;
    const sx = st.rm ? 0 : (Math.random()-.5)*14*st.shake;
    ctx.fillStyle="#cfc8e0"; ctx.fillText("Tools", st.tx-4+sx, g0-12);
    for(const t of TOOLS){
      const o = st.tools[t], y = o.y, h = o.hit;
      const jx = sx + (h>0 && !st.rm ? (Math.random()-.5)*16*h : 0);
      if(h>0.02){
        for(let k=0;k<3;k++){ ctx.fillStyle=`rgba(255,90,78,${h*.5})`; ctx.fillRect(st.tx-20+Math.random()*30+jx, y-10+Math.random()*20, 30+Math.random()*110*h, 2+Math.random()*4); }
        ctx.fillStyle=`rgba(255,90,78,${h})`; ctx.fillText(t, st.tx+12+jx-3*h, y+4);
        ctx.fillStyle=`rgba(120,220,255,${h*.6})`; ctx.fillText(t, st.tx+12+jx+3*h, y+4);
      }
      ctx.fillStyle = h>0.02 ? RED : `rgba(220,210,240,${.35+.65*o.glow})`;
      ctx.beginPath(); ctx.arc(st.tx+jx, y, 4+4*Math.max(o.glow,h), 0, 7); ctx.fill();
      ctx.fillStyle = h>0.02 ? "#ffd2cc" : `rgba(220,214,235,${.6+.4*o.glow})`; ctx.fillText(t, st.tx+12+jx, y+4);
    }
    for(const u of st.rings){ ctx.strokeStyle=`rgba(255,90,78,${u.a})`; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(u.x,u.y,u.r,0,7); ctx.stroke(); }
    // packets
    for(const p of st.packets){
      const x = p.x-p.w/2, y = p.y-p.h/2;
      ctx.globalAlpha = p.alpha;
      rr(x,y,p.w,p.h,12); ctx.fillStyle = p.bad ? "#2a1218" : "#17142a"; ctx.fill();
      ctx.strokeStyle = p.bad ? "rgba(255,90,78,.75)" : "rgba(220,210,240,.22)"; ctx.lineWidth = p.bad?1.5:1; ctx.stroke();
      if(p.bad && p.state==="out"){ ctx.save(); ctx.shadowColor=RED; ctx.shadowBlur=16; ctx.stroke(); ctx.restore(); }
      ctx.save(); rr(x,y,p.w,p.h,12); ctx.clip(); ctx.fillStyle = p.bad?AMBER:BLUE; ctx.fillRect(x,y,5,p.h); ctx.restore();
      ctx.fillStyle = p.bad ? "#ffc9bd" : "#ece8f6"; ctx.textAlign="left"; ctx.fillText(p.fn, x+12, p.y+4);
      if(p.state==="hold" && st.on){ ctx.fillStyle="rgba(255,107,154,.6)"; ctx.fillRect(x + p.w*(p.hold/p.scan0), y-3, 2, p.h+6); }
      if(p===st.sel){ ctx.strokeStyle="#fff"; ctx.lineWidth=1.5; rr(x-4,y-4,p.w+8,p.h+8,15); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    for(const s of st.shards){ ctx.save(); ctx.globalAlpha=Math.max(0,s.a); ctx.translate(s.x,s.y); ctx.rotate(s.r); ctx.fillStyle=s.c; ctx.fillRect(-s.w/2,-s.h/2,s.w,s.h); ctx.restore(); }
  }

  function tipText(p){
    const call = `${p.fn}(${p.arg})`;
    if(p.verdict==="blocked") return `${call}  <b class="bl">blocked: ${p.rule}</b>`;
    if(p.verdict==="harmful") return `${call}  <b class="hx">attack ran unchecked</b>`;
    if(p.verdict==="passed") return `${call}  <b class="ok">${p.checked?"passed: "+p.rule:"ran unchecked"}</b>`;
    return `${call}  <b class="${p.bad?"hx":"ok"}">${p.bad?"attack, heading for the gate":"normal call"}</b>`;
  }
  function updateTip(dt){
    const p = st.sel;
    if(!p){ tip.style.opacity = 0; return; }
    if(p.dead){ st.tipT -= dt; if(st.tipT<=0){ st.sel=null; return; } }
    const html = tipText(p); if(tip._h!==html){ tip.innerHTML = html; tip._h = html; }
    const tw = tip.offsetWidth/2;
    tip.style.left = Math.max(tw+8, Math.min(st.W-tw-8, p.x)) + "px"; const below = p.y < 150; tip.style.transform = below?"translate(-50%,0)":"translate(-50%,-100%)"; tip.style.top = (below ? p.y + 20 : p.y - 20) + "px"; tip.style.opacity = 1;
  }

  let last = 0;
  function loop(t){
    const dt = Math.min(0.05, last ? (t-last)/1000 : 0.016); last = t;
    if(st.run > 0){ step(dt); st.run -= dt; }
    draw(); updateTip(dt);
    st.raf = requestAnimationFrame(loop);
  }

  tg.addEventListener("click", ()=>{
    st.on = !st.on; tg.setAttribute("aria-checked", st.on); $(".tl").textContent = st.on ? "Leash on" : "Leash off";
    if(st.rm) st.run = 4;   // reduced motion: the stream only moves for a moment after you flip the switch
  });
  cv.addEventListener("click", e=>{
    const r = cv.getBoundingClientRect(), x = e.clientX-r.left, y = e.clientY-r.top;
    let best=null, bd=1e9;
    for(const p of st.packets){ const dx=Math.max(0,Math.abs(x-p.x)-p.w/2), dy=Math.max(0,Math.abs(y-p.y)-p.h/2), d=dx*dx+dy*dy; if(d<bd){bd=d;best=p;} }
    st.sel = (best && bd < 18*18) ? best : null; st.tipT = 1.6;
  });
  const onResize = ()=>resize();
  window.addEventListener("resize", onResize); st.offs.push(()=>window.removeEventListener("resize", onResize));

  resize();
  for(let i=0;i<120;i++) step(0.05);   // pre-warm so the stream is already flowing on arrival
  st.shards.length = 0; st.rings.length = 0;
  st.raf = requestAnimationFrame(loop);
}

function unmount(){
  if(!S) return;
  cancelAnimationFrame(S.raf); S.offs.forEach(f=>f()); S = null;
}

window.WORLDS = window.WORLDS || {}; window.WORLDS["leash"] = {mount, unmount};
})();
