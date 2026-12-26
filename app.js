"use strict";
/* OrbitRoom — 3D room planner. Software-3D isometric boxes on canvas,
   synced with a draggable top-down floor plan. No WebGL, no uploads. */

const CATALOG = {
  sofa:     {label:"Sofa",      icon:"🛋", w:6,   d:2.6, h:2.6, color:"#7a8b5a", price:32000},
  bed:      {label:"Bed",       icon:"🛏", w:5,   d:6.5, h:1.8, color:"#c9b18c", price:28000},
  desk:     {label:"Desk",      icon:"🖥", w:4,   d:2,   h:2.5, color:"#6b4a2f", price:12000},
  chair:    {label:"Chair",     icon:"🪑", w:1.6, d:1.6, h:2.8, color:"#c96f4a", price:4500},
  table:    {label:"Table",     icon:"🍽", w:4,   d:2.6, h:2.5, color:"#8a6844", price:15000},
  wardrobe: {label:"Wardrobe",  icon:"🚪", w:4,   d:2,   h:6.5, color:"#5d4630", price:24000},
  shelf:    {label:"Bookshelf", icon:"📚", w:3,   d:1.2, h:5.5, color:"#77563a", price:9000},
  tv:       {label:"TV unit",   icon:"📺", w:5,   d:1.4, h:1.6, color:"#3c4148", price:18000},
  rug:      {label:"Rug",       icon:"🧶", w:6,   d:4,   h:0.12,color:"#b4552d", price:6000, flat:true},
  plant:    {label:"Plant",     icon:"🪴", w:1.4, d:1.4, h:3.2, color:"#4e7a3a", price:1200},
  lamp:     {label:"Lamp",      icon:"💡", w:1.2, d:1.2, h:5,   color:"#e3b34c", price:3500},
  coffee:   {label:"Coffee tbl",icon:"☕", w:3.4, d:1.8, h:1.4, color:"#9a7b55", price:8000},
};
const WALLS = [
  {name:"Sage", c:"#b9c4a3"}, {name:"Clay", c:"#d9a184"}, {name:"Cream", c:"#ece3cc"},
  {name:"Sky", c:"#a8bfc9"}, {name:"Blush", c:"#e2c2bb"}, {name:"Olive deep", c:"#7d8f66"},
];
const FLOORS = {
  oak:    {a:"#c9a26b", b:"#bb9257", line:"#a67c44"},
  walnut: {a:"#7a5a3d", b:"#6b4c31", line:"#573c24"},
  tile:   {a:"#e8e4d6", b:"#ddd6c2", line:"#b9b096"},
};

let uid = 1;
const state = {
  roomW:14, roomD:11, wall:"#b9c4a3", floor:"oak", sun:30,
  items:[], selected:null,
  yaw:0.72, pitch:0.62, zoom:1, spinning:false,
};
const $ = s => document.querySelector(s);
const clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
const dims = it => it.rot ? {w:it.d, d:it.w} : {w:it.w, d:it.d};

function addItem(type,x,y,rot){
  const c = CATALOG[type];
  const it = {id:uid++, type, x:x??1, y:y??1, w:c.w, d:c.d, h:c.h, rot:rot?1:0};
  clampItem(it); state.items.push(it); return it;
}
function clampItem(it){
  const {w,d} = dims(it);
  it.x = clamp(it.x, 0, Math.max(0, state.roomW - w));
  it.y = clamp(it.y, 0, Math.max(0, state.roomD - d));
}
const PRESETS = {
  living:{w:14,d:11,items:[["rug",4,4.4],["sofa",4,7.6],["coffee",5.3,5.6],["tv",4.5,0.4],["plant",11.8,0.6],["lamp",2.2,7.8],["shelf",12.4,4,1],["chair",10.6,7.4]]},
  bedroom:{w:12,d:11,items:[["bed",3.5,3.4],["wardrobe",0.3,0.3],["desk",7.8,0.4],["chair",9.2,2.8],["rug",3.2,6.8],["plant",10.4,9.2],["lamp",1.6,4.2]]},
  study:{w:12,d:10,items:[["desk",1,0.5],["chair",2.2,3],["shelf",8.6,0.3],["shelf",10.6,3.6,1],["sofa",5.8,7],["coffee",6.6,5.0],["plant",0.5,8.2],["lamp",5.3,0.4]]},
  studio:{w:16,d:12,items:[["bed",0.4,0.4],["wardrobe",10.8,0.3],["sofa",9.6,7.8],["rug",9.4,4.6],["coffee",10.8,6],["tv",10.2,3.2],["table",3.4,8.6],["chair",4.6,7],["desk",0.4,7.8,1],["plant",6,0.4]]},
};
function loadPreset(name){
  const p = PRESETS[name]; if(!p) return;
  state.roomW=p.w; state.roomD=p.d; state.items=[]; state.selected=null;
  p.items.forEach(([t,x,y,r])=>addItem(t,x,y,r));
  $("#roomW").value=p.w; $("#roomD").value=p.d;
  refresh();
}

/* ---------- analysis ---------- */
function overlaps(){
  const bad = new Set(); let pairs=0;
  const solid = state.items.filter(i=>!CATALOG[i.type].flat);
  for(let a=0;a<solid.length;a++) for(let b=a+1;b<solid.length;b++){
    const A=solid[a],B=solid[b], da=dims(A), db=dims(B);
    if(A.x < B.x+db.w-0.05 && B.x < A.x+da.w-0.05 && A.y < B.y+db.d-0.05 && B.y < A.y+da.d-0.05){
      bad.add(A.id); bad.add(B.id); pairs++;
    }
  }
  return {bad,pairs};
}
function analyse(){
  const area = state.roomW*state.roomD;
  const used = state.items.filter(i=>!CATALOG[i.type].flat)
    .reduce((s,i)=>{const d=dims(i);return s+d.w*d.d;},0);
  const usedPct = area? Math.round(used/area*100):0;
  const {bad,pairs} = overlaps();
  const budget = state.items.reduce((s,i)=>s+CATALOG[i.type].price,0);
  let score = 100;
  score -= pairs*16;
  if(usedPct>55) score -= (usedPct-55)*1.4;
  if(usedPct<12 && state.items.length) score -= (12-usedPct)*1.2;
  // wall alignment bonus: pieces hugging a wall read as intentional
  const hugging = state.items.filter(i=>{
    const d=dims(i);
    return i.x<0.35||i.y<0.35||state.roomW-(i.x+d.w)<0.35||state.roomD-(i.y+d.d)<0.35;
  }).length;
  if(state.items.length) score += Math.min(6, hugging);
  if(!state.items.length) score = 0;
  score = clamp(Math.round(score),0,100);
  return {area,usedPct,bad,pairs,budget,score,hugging};
}
function verdict(a){
  const tips=[];
  if(!state.items.length) return {t:"Khali kamra, khula canvas.",x:"Left se furniture add karo ya ek preset chuno — phir plan pe drag karke apna layout banao.",tips:["Preset se shuru karna sabse tez hai, phir apne hisaab se hilao."]};
  if(a.pairs) tips.push(`${a.pairs} jagah furniture takra raha hai — plan mein laal pieces ko alag karo, score turant badhega.`);
  if(a.usedPct>55) tips.push(`Floor ka ${a.usedPct}% bhara hai — chalne ki jagah kam padegi. Ek-do bade pieces hatao ya kamra bada karo.`);
  else if(a.usedPct<15) tips.push(`Sirf ${a.usedPct}% floor use ho raha hai — kamra khali lagega. Ek rug ya bookshelf se kone bharo.`);
  else tips.push(`Floor ka ${a.usedPct}% use ho raha hai — ye sweet spot hai, chalne ki jagah bhi hai aur kamra bhara bhi lagta hai.`);
  if(a.hugging>=3) tips.push(`${a.hugging} pieces deewar se lage hain — isiliye beech mein khuli jagah banti hai. Designer trick, sahi pakde ho.`);
  else tips.push("Bade pieces ko deewar se chipkao — beech ki jagah khul jayegi aur kamra bada lagega.");
  if(!state.items.some(i=>i.type==="plant")) tips.push("Ek plant add karo — kone mein haryali poore kamre ko zinda kar deti hai.");
  if(!state.items.some(i=>i.type==="lamp")) tips.push("Ek floor lamp shaam ki roshni ke liye — sirf ceiling light se kamra flat lagta hai.");
  const t = a.score>=85?"Designer-level layout! 🏆":a.score>=70?"Bahut badhiya sajawat.":a.score>=50?"Achha hai, thoda aur polish.":"Abhi thoda bikhra hua hai.";
  const x = `Score ${a.score}/100 · ${state.items.length} pieces · andaaz budget ₹${a.budget.toLocaleString("en-IN")} (sample prices). `+
    (a.pairs? "Pehle takraav theek karo, phir sajawat apne aap nikhar jayegi." : "Koi takraav nahi — har piece ko apni jagah mili hai.");
  return {t,x,tips:tips.slice(0,3)};
}

/* ---------- colour helpers ---------- */
function shade(hex,f){
  const n=parseInt(hex.slice(1),16);
  const r=clamp(Math.round(((n>>16)&255)*f),0,255),
        g=clamp(Math.round(((n>>8)&255)*f),0,255),
        b=clamp(Math.round((n&255)*f),0,255);
  return `rgb(${r},${g},${b})`;
}

/* ---------- 3D view ---------- */
const c3 = $("#view3d"), plan = $("#plan");
function fitCanvas(cv){
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio||1);
  const w = Math.max(50,Math.round(r.width*dpr)), h = Math.max(50,Math.round(r.height*dpr));
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  return {w,h,dpr};
}
function project(x,y,z,ctxW,ctxH){
  const cx=state.roomW/2, cy=state.roomD/2;
  const dx=x-cx, dy=y-cy;
  const cosY=Math.cos(state.yaw), sinY=Math.sin(state.yaw);
  const rx=dx*cosY-dy*sinY, ry=dx*sinY+dy*cosY;
  const scale = Math.min(ctxW,ctxH)/Math.max(state.roomW,state.roomD)*1.55*state.zoom;
  const px = ctxW/2 + rx*scale;
  const py = ctxH*0.62 + ry*Math.sin(state.pitch)*scale - z*Math.cos(state.pitch)*scale*1.15;
  return {x:px,y:py,depth:ry};
}
function poly(ctx,pts,fill,stroke){
  ctx.beginPath();
  pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
  ctx.closePath(); ctx.fillStyle=fill; ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
}
function box(ctx,x,y,w,d,h,color,bad,selected,W,H){
  const sunF = 0.82 + state.sun/100*0.35;
  const c000=project(x,y,0,W,H), c100=project(x+w,y,0,W,H),
        c110=project(x+w,y+d,0,W,H), c010=project(x,y+d,0,W,H);
  const t000=project(x,y,h,W,H), t100=project(x+w,y,h,W,H),
        t110=project(x+w,y+d,h,W,H), t010=project(x,y+d,h,W,H);
  const edge = bad? "#b3372a" : selected? "#c96f4a" : "rgba(35,48,31,.35)";
  // shadow
  const sh = state.sun/100*1.6-0.8;
  poly(ctx,[project(x+sh,y+0.5,0,W,H),project(x+w+sh,y+0.5,0,W,H),
            project(x+w+sh,y+d+0.5,0,W,H),project(x+sh,y+d+0.5,0,W,H)],
       "rgba(35,48,31,.16)");
  poly(ctx,[c010,c110,t110,t010], shade(color,0.72*sunF), edge);   // front
  poly(ctx,[c100,c110,t110,t100], shade(color,0.88*sunF), edge);   // side
  poly(ctx,[t000,t100,t110,t010], shade(color,1.12*sunF), edge);   // top
  return {t000,t100,t110,t010};
}
function draw3D(){
  const {w:W,h:H} = fitCanvas(c3), ctx=c3.getContext("2d");
  ctx.clearRect(0,0,W,H);
  const RW=state.roomW, RD=state.roomD, wallH=8;
  const a=analyse();
  // walls (back-left x=0 plane drawn as y-wall, back y=0)
  const wcol=state.wall, sunF=0.82+state.sun/100*0.35;
  poly(ctx,[project(0,0,0,W,H),project(RW,0,0,W,H),project(RW,0,wallH,W,H),project(0,0,wallH,W,H)],
       shade(wcol,0.94*sunF),"rgba(35,48,31,.3)");
  poly(ctx,[project(0,0,0,W,H),project(0,RD,0,W,H),project(0,RD,wallH,W,H),project(0,0,wallH,W,H)],
       shade(wcol,0.8*sunF),"rgba(35,48,31,.3)");
  // window on back wall with sun glow
  const wx=RW*0.58, ww=RW*0.3;
  const win=[project(wx,0.02,3,W,H),project(wx+ww,0.02,3,W,H),project(wx+ww,0.02,6.6,W,H),project(wx,0.02,6.6,W,H)];
  poly(ctx,win, state.sun>70? "#f7d98b":"#cfe3ea","rgba(35,48,31,.45)");
  const mid=project(wx+ww/2,0.02,3,W,H), midT=project(wx+ww/2,0.02,6.6,W,H);
  ctx.beginPath();ctx.moveTo(mid.x,mid.y);ctx.lineTo(midT.x,midT.y);
  ctx.strokeStyle="rgba(35,48,31,.45)";ctx.stroke();
  // floor planks / tiles
  const F=FLOORS[state.floor];
  const step = state.floor==="tile"?2:1;
  for(let x=0;x<RW;x+=step) for(let y=0;y<RD;y+=step){
    const wdt=Math.min(step,RW-x), dep=Math.min(step,RD-y);
    poly(ctx,[project(x,y,0,W,H),project(x+wdt,y,0,W,H),project(x+wdt,y+dep,0,W,H),project(x,y+dep,0,W,H)],
         shade(((x+y)/step)%2?F.a:F.b, sunF), F.line);
  }
  // furniture painter-sorted by depth
  const sorted=[...state.items].sort((p,q)=>{
    const dp=dims(p),dq=dims(q);
    return project(p.x+dp.w/2,p.y+dp.d/2,0,W,H).depth - project(q.x+dq.w/2,q.y+dq.d/2,0,W,H).depth;
  });
  for(const it of sorted){
    const {w,d}=dims(it), c=CATALOG[it.type];
    const top=box(ctx,it.x,it.y,w,d,it.h,c.color,a.bad.has(it.id),it.id===state.selected,W,H);
    // little details
    if(it.type==="sofa"||it.type==="bed"){
      box(ctx,it.x,it.y,w,Math.min(0.7,d),it.h+0.9,shade(c.color,0.85)===""?c.color:c.color,false,false,W,H);
    }
    if(it.type==="plant"){
      const ctr=project(it.x+w/2,it.y+d/2,it.h+0.9,W,H);
      ctx.beginPath();ctx.arc(ctr.x,ctr.y,Math.min(W,H)*0.045,0,7);
      ctx.fillStyle="#4e7a3a";ctx.fill();
      ctx.beginPath();ctx.arc(ctr.x-Math.min(W,H)*0.03,ctr.y+4,Math.min(W,H)*0.032,0,7);
      ctx.fillStyle="#63924c";ctx.fill();
    }
    if(it.type==="lamp"){
      const ctr=project(it.x+w/2,it.y+d/2,it.h,W,H);
      const glow=ctx.createRadialGradient(ctr.x,ctr.y,2,ctr.x,ctr.y,Math.min(W,H)*0.16);
      glow.addColorStop(0,"rgba(255,214,120,.75)");glow.addColorStop(1,"rgba(255,214,120,0)");
      ctx.fillStyle=glow;ctx.beginPath();ctx.arc(ctr.x,ctr.y,Math.min(W,H)*0.16,0,7);ctx.fill();
    }
    if(it.type==="tv"){
      const s1=project(it.x+0.3,it.y+d/2,it.h,W,H), s2=project(it.x+w-0.3,it.y+d/2,it.h,W,H),
            s3=project(it.x+w-0.3,it.y+d/2,it.h+2.6,W,H), s4=project(it.x+0.3,it.y+d/2,it.h+2.6,W,H);
      poly(ctx,[s1,s2,s3,s4],"#14181d","rgba(255,255,255,.25)");
    }
    void top;
  }
}

/* ---------- floor plan ---------- */
let planGeom=null;
function drawPlan(){
  const {w:W,h:H}=fitCanvas(plan), ctx=plan.getContext("2d");
  ctx.clearRect(0,0,W,H);
  const pad=Math.min(W,H)*0.09;
  const scale=Math.min((W-pad*2)/state.roomW,(H-pad*2)/state.roomD);
  const ox=(W-state.roomW*scale)/2, oy=(H-state.roomD*scale)/2;
  planGeom={ox,oy,scale};
  const a=analyse();
  // room
  ctx.fillStyle="#efe9d6";ctx.fillRect(ox,oy,state.roomW*scale,state.roomD*scale);
  ctx.strokeStyle="#23301f";ctx.lineWidth=3;ctx.strokeRect(ox,oy,state.roomW*scale,state.roomD*scale);
  // 1ft grid
  ctx.strokeStyle="rgba(122,139,90,.28)";ctx.lineWidth=1;
  for(let x=1;x<state.roomW;x++){ctx.beginPath();ctx.moveTo(ox+x*scale,oy);ctx.lineTo(ox+x*scale,oy+state.roomD*scale);ctx.stroke();}
  for(let y=1;y<state.roomD;y++){ctx.beginPath();ctx.moveTo(ox,oy+y*scale);ctx.lineTo(ox+state.roomW*scale,oy+y*scale);ctx.stroke();}
  // door swing + window marks
  ctx.strokeStyle="#c96f4a";ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(ox+state.roomW*0.58*scale,oy);ctx.lineTo(ox+state.roomW*0.88*scale,oy);ctx.stroke();
  ctx.fillStyle="#4a5a42";ctx.font=`${Math.max(10,scale*0.32)}px "Space Mono",monospace`;
  ctx.fillText("WINDOW",ox+state.roomW*0.6*scale,oy-6);
  ctx.strokeStyle="#55663d";ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(ox+1.2*scale,oy+state.roomD*scale,2.4*scale,-Math.PI/2,0);ctx.stroke();
  ctx.fillText("DOOR",ox+0.4*scale,oy+state.roomD*scale+16);
  // items (flat first)
  const ordered=[...state.items].sort((p,q)=>(CATALOG[p.type].flat?0:1)-(CATALOG[q.type].flat?0:1));
  for(const it of ordered){
    const {w,d}=dims(it), c=CATALOG[it.type];
    const x=ox+it.x*scale,y=oy+it.y*scale,ww=w*scale,hh=d*scale;
    ctx.fillStyle=c.color;ctx.globalAlpha=CATALOG[it.type].flat?0.55:0.92;
    roundRect(ctx,x+1.5,y+1.5,ww-3,hh-3,Math.min(9,ww/4));ctx.fill();
    ctx.globalAlpha=1;
    ctx.lineWidth=it.id===state.selected?3.5:1.5;
    ctx.strokeStyle=a.bad.has(it.id)?"#b3372a":it.id===state.selected?"#c96f4a":"rgba(35,48,31,.55)";
    roundRect(ctx,x+1.5,y+1.5,ww-3,hh-3,Math.min(9,ww/4));ctx.stroke();
    if(ww>44&&hh>24){
      ctx.fillStyle="#fff";ctx.textAlign="center";
      ctx.font=`700 ${clamp(scale*0.34,10,15)}px "DM Sans",sans-serif`;
      ctx.fillText(c.label,x+ww/2,y+hh/2+4);
      ctx.textAlign="left";
    }
  }
  if(!state.items.length){
    ctx.fillStyle="#4a5a42";ctx.textAlign="center";
    ctx.font=`600 ${clamp(scale*0.5,14,20)}px "DM Sans",sans-serif`;
    ctx.fillText("Khali kamra — left se furniture add karo",W/2,H/2);
    ctx.textAlign="left";
  }
}
function roundRect(ctx,x,y,w,h,r){
  r=Math.min(r,w/2,h/2);ctx.beginPath();
  ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}

/* ---------- UI refresh ---------- */
function fmtINR(n){return "₹"+n.toLocaleString("en-IN");}
function refresh(){
  const a=analyse(), v=verdict(a);
  $("#statArea").textContent=a.area;
  $("#statUsed").textContent=a.usedPct;
  $("#statScore").textContent=a.score;
  $("#statBudget").textContent=fmtINR(a.budget);
  $("#wVal").textContent=state.roomW+" ft";
  $("#dVal").textContent=state.roomD+" ft";
  $("#planScale").textContent=`${state.roomW} × ${state.roomD} ft · ${state.items.length} pieces`;
  $("#warnBadge").hidden = a.pairs===0;
  $("#verdictTitle").textContent=v.t;
  $("#verdictText").textContent=v.x;
  $("#tips").innerHTML=v.tips.map(t=>`<li>${t}</li>`).join("");
  const sel=state.items.find(i=>i.id===state.selected);
  $("#rotateBtn").disabled=$("#dupBtn").disabled=$("#delBtn").disabled=!sel;
  $("#selectedInfo").innerHTML= sel
    ? `<b>${CATALOG[sel.type].icon} ${CATALOG[sel.type].label}</b> selected — ${dims(sel).w}×${dims(sel).d} ft · andaaz ${fmtINR(CATALOG[sel.type].price)}. Plan pe drag karo ya rotate karo.`
    : "Koi piece select karo — phir rotate, duplicate ya hata sakte ho.";
  draw3D(); drawPlan();
}
let toastTimer=null;
function toast(msg){
  const t=$("#toast");t.textContent=msg;t.hidden=false;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,2600);
}

/* ---------- interactions: plan drag ---------- */
function planPos(e){
  const r=plan.getBoundingClientRect();
  const dpr=plan.width/r.width;
  return {x:(e.clientX-r.left)*dpr, y:(e.clientY-r.top)*dpr};
}
let drag=null;
plan.addEventListener("pointerdown",e=>{
  if(!planGeom) return;
  const p=planPos(e), {ox,oy,scale}=planGeom;
  const fx=(p.x-ox)/scale, fy=(p.y-oy)/scale;
  const hit=[...state.items].reverse().find(it=>{
    const d=dims(it);
    return fx>=it.x&&fx<=it.x+d.w&&fy>=it.y&&fy<=it.y+d.d;
  });
  if(hit){
    state.selected=hit.id;
    drag={id:hit.id,dx:fx-hit.x,dy:fy-hit.y};
    plan.setPointerCapture(e.pointerId);
  } else state.selected=null;
  refresh();
});
plan.addEventListener("pointermove",e=>{
  if(!drag||!planGeom) return;
  const p=planPos(e), {ox,oy,scale}=planGeom;
  const it=state.items.find(i=>i.id===drag.id); if(!it) return;
  it.x=Math.round(((p.x-ox)/scale-drag.dx)*2)/2;   // snap to 6 inches
  it.y=Math.round(((p.y-oy)/scale-drag.dy)*2)/2;
  clampItem(it); refresh();
});
plan.addEventListener("pointerup",()=>{drag=null;});
plan.addEventListener("pointercancel",()=>{drag=null;});

/* ---------- interactions: 3D orbit ---------- */
let orbit=null, pinchDist=0;
c3.addEventListener("pointerdown",e=>{
  orbit={x:e.clientX,y:e.clientY};
  c3.setPointerCapture(e.pointerId);
});
c3.addEventListener("pointermove",e=>{
  if(!orbit) return;
  state.yaw=clamp(state.yaw+(e.clientX-orbit.x)*0.008,-0.4,1.9);
  state.pitch=clamp(state.pitch+(e.clientY-orbit.y)*0.005,0.18,1.35);
  orbit={x:e.clientX,y:e.clientY};
  draw3D();
});
c3.addEventListener("pointerup",()=>orbit=null);
c3.addEventListener("pointercancel",()=>orbit=null);
c3.addEventListener("wheel",e=>{
  e.preventDefault();
  state.zoom=clamp(state.zoom*(e.deltaY<0?1.09:0.92),0.55,2.2);
  draw3D();
},{passive:false});
c3.addEventListener("touchmove",e=>{
  if(e.touches.length===2){
    const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,
                       e.touches[0].clientY-e.touches[1].clientY);
    if(pinchDist) state.zoom=clamp(state.zoom*d/pinchDist,0.55,2.2);
    pinchDist=d; draw3D();
  }
},{passive:true});
c3.addEventListener("touchend",()=>pinchDist=0);
c3.addEventListener("keydown",e=>{
  if(e.key==="ArrowLeft"){state.yaw=clamp(state.yaw-0.12,-0.4,1.9);draw3D();e.preventDefault();}
  if(e.key==="ArrowRight"){state.yaw=clamp(state.yaw+0.12,-0.4,1.9);draw3D();e.preventDefault();}
});
document.addEventListener("keydown",e=>{
  if(e.target.matches("input,textarea,select")) return;
  const sel=state.items.find(i=>i.id===state.selected);
  if((e.key==="r"||e.key==="R")&&sel){rotateSel();}
  if((e.key==="Delete"||e.key==="Backspace")&&sel){removeSel();}
});
function rotateSel(){
  const it=state.items.find(i=>i.id===state.selected); if(!it) return;
  it.rot=it.rot?0:1; clampItem(it); refresh();
}
function removeSel(){
  const it=state.items.find(i=>i.id===state.selected); if(!it) return;
  state.items=state.items.filter(i=>i.id!==it.id); state.selected=null;
  toast(`${CATALOG[it.type].label} hata diya.`); refresh();
}
$("#rotateBtn").addEventListener("click",rotateSel);
$("#delBtn").addEventListener("click",removeSel);
$("#dupBtn").addEventListener("click",()=>{
  const it=state.items.find(i=>i.id===state.selected); if(!it) return;
  const copy=addItem(it.type,it.x+1,it.y+1,it.rot);
  state.selected=copy.id; toast(`${CATALOG[it.type].label} ki copy ban gayi.`); refresh();
});

/* ---------- controls ---------- */
const palette=$("#palette");
Object.entries(CATALOG).forEach(([type,c])=>{
  const b=document.createElement("button");b.type="button";
  b.innerHTML=`<span class="dot" style="background:${c.color}"></span><span>${c.icon} ${c.label}<small>${c.w}×${c.d} ft · ${fmtINR(c.price)}</small></span>`;
  b.addEventListener("click",()=>{
    // find a free-ish spot: scan grid for first non-overlapping position
    let placed=null;
    outer: for(let y=0;y<=state.roomD-c.d;y+=0.5) for(let x=0;x<=state.roomW-c.w;x+=0.5){
      const clash=state.items.some(it=>{const d=dims(it);
        return !CATALOG[it.type].flat && x<it.x+d.w&&it.x<x+c.w&&y<it.y+d.d&&it.y<y+c.d;});
      if(!clash){placed={x,y};break outer;}
    }
    const it=addItem(type,placed?placed.x:0.5,placed?placed.y:0.5);
    state.selected=it.id;
    toast(placed?`${c.label} add ho gaya — plan pe drag karke jagah set karo.`:`${c.label} add hua, par jagah tight hai — overlap check karo.`);
    refresh();
  });
  palette.appendChild(b);
});
const sw=$("#wallSwatches");
WALLS.forEach(w=>{
  const b=document.createElement("button");b.type="button";b.title=w.name;
  b.setAttribute("aria-label","Wall colour "+w.name);
  b.style.background=w.c;
  b.setAttribute("aria-pressed",String(state.wall===w.c));
  b.addEventListener("click",()=>{
    state.wall=w.c;
    sw.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
    refresh();
  });
  sw.appendChild(b);
});
document.querySelectorAll("[data-preset]").forEach(b=>
  b.addEventListener("click",()=>{loadPreset(b.dataset.preset);toast("Preset lag gaya — ab apne hisaab se hilao.");}));
document.querySelectorAll("[data-floor]").forEach(b=>
  b.addEventListener("click",()=>{
    state.floor=b.dataset.floor;
    document.querySelectorAll("[data-floor]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
    refresh();
  }));
document.querySelectorAll("[data-view]").forEach(b=>
  b.addEventListener("click",()=>{
    document.querySelectorAll("[data-view]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
    const v=b.dataset.view;
    if(v==="corner"){state.yaw=0.72;state.pitch=0.62;}
    if(v==="front"){state.yaw=0.02;state.pitch=0.42;}
    if(v==="top"){state.yaw=0.72;state.pitch=1.32;}
    draw3D();
  }));
$("#roomW").addEventListener("input",e=>{state.roomW=+e.target.value;state.items.forEach(clampItem);refresh();});
$("#roomD").addEventListener("input",e=>{state.roomD=+e.target.value;state.items.forEach(clampItem);refresh();});
$("#sun").addEventListener("input",e=>{
  state.sun=+e.target.value;
  $("#sunVal").textContent=state.sun<33?"Morning":state.sun<70?"Afternoon":"Golden hour";
  draw3D();
});
let spinRAF=null;
$("#spinBtn").addEventListener("click",()=>{
  state.spinning=!state.spinning;
  $("#spinBtn").setAttribute("aria-pressed",String(state.spinning));
  if(state.spinning){
    const step=()=>{ if(!state.spinning) return;
      state.yaw+=0.006; if(state.yaw>1.9) state.yaw=-0.4;
      draw3D(); spinRAF=requestAnimationFrame(step); };
    step();
  } else if(spinRAF) cancelAnimationFrame(spinRAF);
});
$("#pngBtn").addEventListener("click",()=>{
  draw3D();
  const a=document.createElement("a");
  a.download="orbitroom-layout.png"; a.href=c3.toDataURL("image/png"); a.click();
  toast("3D snapshot download ho gaya 📸");
});

/* ---------- save / share ---------- */
const LS_KEY="orbitroom-layouts-v1";
function snapshot(){
  return {roomW:state.roomW,roomD:state.roomD,wall:state.wall,floor:state.floor,
    items:state.items.map(i=>({type:i.type,x:i.x,y:i.y,rot:i.rot}))};
}
function restore(s){
  state.roomW=s.roomW;state.roomD=s.roomD;state.wall=s.wall;state.floor=s.floor||"oak";
  state.items=[];state.selected=null;
  (s.items||[]).forEach(i=>{if(CATALOG[i.type])addItem(i.type,i.x,i.y,i.rot);});
  $("#roomW").value=s.roomW;$("#roomD").value=s.roomD;
  document.querySelectorAll("[data-floor]").forEach(x=>
    x.setAttribute("aria-pressed",String(x.dataset.floor===state.floor)));
  sw.querySelectorAll("button").forEach((x,i)=>
    x.setAttribute("aria-pressed",String(WALLS[i].c===state.wall)));
  refresh();
}
function savedLayouts(){
  try{return JSON.parse(localStorage.getItem(LS_KEY))||[];}catch{return[];}
}
function renderSaved(){
  const list=savedLayouts(), box=$("#savedList");
  if(!list.length){
    box.innerHTML=`<p class="empty">Abhi kuch save nahi hai. Layout pasand aaye toh “Save layout” dabao — yahin milega, isi browser mein.</p>`;
    return;
  }
  box.innerHTML="";
  list.forEach((s,idx)=>{
    const row=document.createElement("div");row.className="saved-item";
    row.innerHTML=`<b>${s.name}</b><span>${s.data.roomW}×${s.data.roomD} ft · ${s.data.items.length} pcs</span>`;
    const load=document.createElement("button");load.type="button";load.textContent="Load";
    load.addEventListener("click",()=>{restore(s.data);toast(`“${s.name}” load ho gaya.`);});
    const del=document.createElement("button");del.type="button";del.textContent="✕";
    del.setAttribute("aria-label","Delete "+s.name);
    del.addEventListener("click",()=>{
      const l=savedLayouts();l.splice(idx,1);
      localStorage.setItem(LS_KEY,JSON.stringify(l));renderSaved();
    });
    row.append(load,del);box.appendChild(row);
  });
}
$("#saveBtn").addEventListener("click",()=>{
  const list=savedLayouts();
  const name=`Layout ${list.length+1} · score ${analyse().score}`;
  list.unshift({name,data:snapshot()});
  localStorage.setItem(LS_KEY,JSON.stringify(list.slice(0,12)));
  renderSaved(); toast(`Save ho gaya: ${name} 💾`);
});
$("#shareTop").addEventListener("click",async()=>{
  const encoded=btoa(unescape(encodeURIComponent(JSON.stringify(snapshot()))));
  const url=location.origin+location.pathname+"#layout="+encoded;
  try{ await navigator.clipboard.writeText(url); toast("Share link copy ho gaya — jise bhejoge use yahi layout dikhega 🔗"); }
  catch{ location.hash="layout="+encoded; toast("Link address bar mein hai — copy karke bhej do 🔗"); }
});

/* ---------- boot ---------- */
function boot(){
  if(location.hash.startsWith("#layout=")){
    try{
      const s=JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(8)))));
      restore(s); toast("Shared layout load ho gaya 🏠");
    }catch{ loadPreset("living"); }
  } else loadPreset("living");
  renderSaved();
  refresh();
}
let resizeT=null;
window.addEventListener("resize",()=>{clearTimeout(resizeT);resizeT=setTimeout(refresh,120);});
boot();
