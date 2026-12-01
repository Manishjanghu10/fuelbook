'use strict';
/* ================= helpers ================= */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r0=n=>Math.round(n), r1=n=>Math.round(n*10)/10, r2=n=>Math.round(n*100)/100;
const fmt=v=>v>=10?r0(v):r1(v);
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseD=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const shift=(s,n)=>{const d=parseD(s);d.setDate(d.getDate()+n);return dstr(d)};
const todayS=()=>dstr(new Date());
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const litres=ml=>(ml/1000).toFixed(2).replace(/\.?0+$/,'')||'0';
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const shortDay=d=>parseD(d).toLocaleDateString('en-IN',{weekday:'short'});
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2200)}

/* ================= food data ================= */
const FOODS=RAW.trim().split('\n').map((l,i)=>{const a=l.split('|');return{id:'f'+i,name:a[0],k:+a[1],p:+a[2],c:+a[3],f:+a[4],cat:a[5],srv:+a[6]||100,unit:a[7]||'serving'}});
const MICRO={};
MICRO_RAW.trim().split('\n').forEach(l=>{const a=l.split('|');MICRO[a[0]]={fib:+a[1],sug:+a[2],na:+a[3],fe:+a[4],ca:+a[5],b12:+a[6]}});
FOODS.forEach(f=>{f.alias=ALIAS[f.name]||'';f.m=MICRO[f.name]||null});
const BYNAME=Object.fromEntries(FOODS.map(f=>[f.name,f]));
const COMMONSET=new Set(COMMON);
const THALIS=THALI.map(t=>({id:'t'+t.name,name:t.name,builtin:true,items:t.items.filter(([n])=>BYNAME[n]).map(([n,g])=>{const f=BYNAME[n];return{name:f.name,k:f.k,p:f.p,c:f.c,f:f.f,cat:f.cat,g}})}));
const MEALS=['Breakfast','Lunch','Snacks','Dinner'];
const ACT=[['Sedentary (desk job, little exercise)',1.2],['Light (exercise 1–3 days/week)',1.375],['Moderate (exercise 3–5 days/week)',1.55],['Very active (exercise 6–7 days/week)',1.725]];
const GOALS=[['Lose 0.5 kg per week',-550],['Lose 0.25 kg per week',-275],['Maintain my weight',0],['Gain 0.25 kg per week',275],['Gain 0.5 kg per week',550]];
const MK=['fib','fe','ca','b12','sug','na'];
const ML={fib:['Fibre','g'],fe:['Iron','mg'],ca:['Calcium','mg'],b12:['Vitamin B12','µg'],sug:['Sugar (total)','g'],na:['Sodium','mg']};

/* ================= state ================= */
const KEY='desi-calorie-tracker-v1';   // guest data keeps the first version's key, so existing data loads
const ACCKEY='fuelbook-accounts',SESSKEY='fuelbook-session';
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const lsDel=k=>{try{localStorage.removeItem(k)}catch(e){}};
const ssGet=k=>{try{return sessionStorage.getItem(k)}catch(e){return null}};
const ssSet=(k,v)=>{try{sessionStorage.setItem(k,v)}catch(e){}};
const ssDel=k=>{try{sessionStorage.removeItem(k)}catch(e){}};
let accounts=[];try{accounts=JSON.parse(lsGet(ACCKEY)||'[]')||[]}catch(e){accounts=[]}
const saveAccounts=()=>lsSet(ACCKEY,JSON.stringify(accounts));
let ACC=accounts.find(a=>a.id===(ssGet(SESSKEY)||lsGet(SESSKEY)))||null;   // null = guest
const dataKey=()=>ACC?KEY+':'+ACC.id:KEY;
const fresh=()=>({profile:{sex:'m',age:'',height:'',weight:'',act:1.375,adj:0,custom:''},
  prefs:{show:{veg:true,egg:true,nonveg:true},diabetic:false,carbLimit:60,lastExport:0,backupNag:0,rem:{on:false,breakfast:'09:00',lunch:'13:30',snacks:'17:00',dinner:'20:30',water:true}},
  log:{},plan:{},custom:[],meals:[],weights:{},water:{}});
function normalize(d){
  const b=fresh(),s=Object.assign(b,d||{});
  s.profile=Object.assign(fresh().profile,(d&&d.profile)||{});
  const dp=(d&&d.prefs)||{};
  s.prefs=Object.assign(fresh().prefs,dp);
  s.prefs.rem=Object.assign(fresh().prefs.rem,dp.rem||{});
  if(dp.show)s.prefs.show=Object.assign({veg:true,egg:true,nonveg:true},dp.show);
  else{const m=dp.diet||'any';                       // migrate the older single "I eat" choice to the new switches
    s.prefs.show={veg:true,egg:m==='any'||m==='egg',nonveg:m==='any'}}      // an old "jain" choice becomes plain vegetarian
  delete s.prefs.diet;delete s.prefs.jain;
  for(const k of ['log','plan','weights','water'])if(!s[k]||typeof s[k]!=='object')s[k]={};
  for(const k of ['custom','meals'])if(!Array.isArray(s[k]))s[k]=[];
  return s;
}
let S;
function loadData(){try{S=normalize(JSON.parse(lsGet(dataKey())||'null'))}catch(e){S=fresh()}}
loadData();
const save=()=>lsSet(dataKey(),JSON.stringify(S));
let day=todayS(),tab='today',addMeal='Breakfast',sel=null,catF='all',mode='find',SUG=[],RECENTS=[],PARSED=[];
let planCtx=null;                                   // set while the add dialog is filling the meal planner instead of today's log
const inPlan=()=>!!planCtx&&$('#dlg').open;         // planner mode only counts while the add dialog is open
const tdate=()=>inPlan()?planCtx.date:day;
const tlog=()=>inPlan()?S.plan:S.log;

/* ================= diet filters ================= */
const NONVEG_RE=/chicken|mutton|fish|prawn|keema|kebab|beef|pork|meat/i;
const EGG_RE=/^egg|\begg\b|omelette/i;
function foodType(f){
  if(f.cat==='nonveg')return EGG_RE.test(f.name)?'egg':'nonveg';
  if(f.cat==='mine'||f.cat==='quick'){if(NONVEG_RE.test(f.name))return 'nonveg';if(EGG_RE.test(f.name))return 'egg'}
  return 'veg';
}
/* Search, logging, thalis and the planner hide whatever is switched off (Egg / Non-veg).
   The "Veg" switch only matters for suggestions and auto-plans: switch it off to be recommended non-veg foods only. */
function dietOk(f){
  const s=S.prefs.show,t=foodType(f);
  if(t==='nonveg'&&!s.nonveg)return false;
  if(t==='egg'&&!s.egg)return false;
  return true;
}
function dietLabel(){
  const s=S.prefs.show;
  if(!s.veg)return 'Non-veg focus';
  if(!s.nonveg&&!s.egg)return 'Vegetarian';
  if(!s.nonveg)return 'Eggetarian';
  if(!s.egg)return 'Veg + non-veg, no eggs';
  return 'Everything';
}
const dietIsAll=()=>dietLabel()==='Everything';
/* Apply one switch change, keeping the combination valid. Returns a message when something was adjusted. */
function setFoodPref(key,on){
  const p=S.prefs,s=p.show;let msg='';
  s[key]=on;
  if(!s.veg&&!s.nonveg){s[key==='veg'?'nonveg':'veg']=true;msg='Keep at least one of Veg or Non-veg switched on'}
  return msg;
}
const allFoods=()=>S.custom.map(f=>({...f,cat:'mine'})).concat(FOODS);
const visibleFoods=()=>allFoods().filter(dietOk);

/* ================= totals ================= */
const dayEntries=d=>S.log[d]||[];
const sum=es=>es.reduce((t,e)=>{const m=e.g/100;t.k+=e.k*m;t.p+=e.p*m;t.c+=e.c*m;t.f+=e.f*m;return t},{k:0,p:0,c:0,f:0});
function sumMicro(es){
  const t={fib:0,fe:0,ca:0,b12:0,sug:0,na:0};let tot=0,cov=0;
  for(const e of es){const kk=e.k*e.g/100;tot+=kk;const m=e.m||MICRO[e.name];
    if(m){cov+=kk;for(const k of MK)t[k]+=(m[k]||0)*e.g/100}}
  t.cov=tot?cov/tot:1;return t;
}
function calcTargets(){
  const p=S.profile,w=+p.weight,h=+p.height,a=+p.age;
  let bmr=null,tdee=null,auto=null,floored=false;
  if(w>0&&h>0&&a>0){
    bmr=10*w+6.25*h-5*a+(p.sex==='m'?5:-161);
    tdee=bmr*(+p.act);
    const floor=p.sex==='m'?1500:1200;
    auto=tdee+(+p.adj);
    if(auto<floor){auto=floor;floored=true}
    auto=Math.round(auto/10)*10;
  }
  const kcal=+p.custom>0?+p.custom:auto;
  if(!kcal)return null;
  const prot=w>0?w*(+p.adj<0?1.6:+p.adj>0?1.8:1.4):kcal*0.2/4;
  const fat=kcal*0.25/9, carb=Math.max(0,(kcal-prot*4-fat*9)/4);
  return{kcal:r0(kcal),p:r0(prot),c:r0(carb),f:r0(fat),bmr,tdee,auto,floored,custom:+p.custom>0};
}
function microTargets(){
  const fem=S.profile.sex==='f',T=calcTargets();
  return{fib:fem?25:30,fe:fem?29:19,ca:1000,b12:2.2,sug:r0((T?T.kcal:2000)*0.1/4),na:2000};
}
const waterList=d=>S.water[d]||[];
const waterTotal=d=>waterList(d).reduce((a,b)=>a+b,0);
function waterTarget(){const w=+S.profile.weight;return w>0?Math.round(w*35/50)*50:2500}
const guessMeal=()=>{if(day!==todayS())return 'Snacks';const h=new Date().getHours();return h<11?'Breakfast':h<15?'Lunch':h<19?'Snacks':'Dinner'};

/* ================= adding ================= */
function addEntry(f,g,meal,d=tdate()){
  if(!(g>0)||!f)return false;
  const e={id:newId(),name:f.name,k:f.k,p:f.p,c:f.c,f:f.f,cat:f.cat,g:r1(+g),meal};
  if(f.m&&!MICRO[f.name])e.m=f.m;
  const L=tlog();(L[d]=L[d]||[]).push(e);save();return true;
}
function addItems(items,meal,d=tdate()){
  const La=tlog(),L=(La[d]=La[d]||[]);
  for(const it of items)L.push({...it,id:newId(),meal});
  save();
}
function entryFood(e){
  return allFoods().find(x=>x.name===e.name)||{id:'e'+e.id,name:e.name,k:e.k,p:e.p,c:e.c,f:e.f,cat:e.cat||'mine',srv:e.g,unit:'serving',m:e.m};
}

/* ================= TODAY ================= */
/* Three concentric rings (calories, protein, water). Arcs start empty and are filled by animateRings() after render. */
const RING_COLORS={cal:['#ffb15c','#e0431f'],pro:['#7cc0ff','#3b82c4'],wat:['#63e3d4','#3aa0e0'],ok:['#7be0a8','#2e8b57'],bad:['#ff9a8a','#c8382e']};
function gradDefs(uid){return `<defs>${Object.entries(RING_COLORS).map(([k,[a,b]])=>`<linearGradient id="g-${uid}-${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}</defs>`}
function arc(cx,cy,R,sw,ratio,grad){
  const C=2*Math.PI*R;
  return `<circle cx="${cx}" cy="${cy}" r="${R}" class="track" style="stroke-width:${sw}"/><circle cx="${cx}" cy="${cy}" r="${R}" class="arc" style="stroke-width:${sw};stroke:url(#${grad});stroke-dasharray:${C};stroke-dashoffset:${C}" data-off="${C*(1-Math.max(0,Math.min(1,ratio)))}" transform="rotate(-90 ${cx} ${cy})"/>`;
}
function rings3(cal,calT,pro,proT,wat,watT){
  const ratio=calT?cal/calT:0,calGrad=ratio>1.05?'bad':ratio>=0.9?'ok':'cal',left=calT?calT-cal:0;
  const big=calT?Math.abs(r0(left)):r0(cal),lab=calT?(left<0?'KCAL OVER':'KCAL LEFT'):'KCAL EATEN';
  return `<svg viewBox="0 0 160 160" class="rings3" role="img" aria-label="Calories, protein and water progress">${gradDefs('h')}
  ${arc(80,80,70,12,ratio,'g-h-'+calGrad)}${arc(80,80,53,12,proT?pro/proT:0,'g-h-pro')}${arc(80,80,36,12,watT?wat/watT:0,'g-h-wat')}
  <text x="80" y="80" text-anchor="middle" class="big" style="font-size:${String(big).length>3?24:28}px">${big}</text><text x="80" y="96" text-anchor="middle" class="sm" style="font-size:8px">${lab}</text></svg>`;
}
function animateRings(){requestAnimationFrame(()=>requestAnimationFrame(()=>$$('.arc[data-off]').forEach(a=>{a.style.strokeDashoffset=a.dataset.off;a.removeAttribute('data-off')})))}
function streakCount(){let n=0,d=todayS();if(!dayEntries(d).length)d=shift(d,-1);while(dayEntries(d).length){n++;d=shift(d,-1)}return n}
const firstName=()=>((ACC?ACC.name:S.profile.name)||'').trim().split(/\s+/)[0]||'';
function coachLine(tot,T,es,isToday,dd){
  const h=new Date().getHours(),nm=firstName(),greet=h<12?'Good morning':h<17?'Good afternoon':'Good evening';
  const title=isToday?`${greet}${nm?', '+esc(nm):''} 👋`:dd.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long'});
  let line;
  if(!T)line="Let's get your daily goals set up.";
  else if(!es.length)line=isToday?'Nothing logged yet – add your first meal and watch your rings fill.':'Nothing was logged on this day.';
  else{
    const left=T.kcal-tot.k,pLeft=T.p-tot.p;
    if(left<-T.kcal*0.05)line=`You're ${r0(-left)} kcal over – no stress, one day doesn't undo your week.`;
    else if(left<=T.kcal*0.1)line=pLeft>10?`Almost there! ${r0(pLeft)} g more protein would round off the day.`:'Right on target – nicely done today! 🎯';
    else if(pLeft>25&&tot.k>T.kcal*0.4)line=`${r0(left)} kcal left – and ${r0(pLeft)} g short on protein. Try paneer, dal, eggs or curd.`;
    else line=`${r0(left)} kcal left today. You're doing great.`;
  }
  return `<div class="coach"><b>${title}</b><span>${line}</span></div>`;
}
let achSeen=null;
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const box=$('#confetti'),cols=['#ff9a3d','#e0431f','#ffd24a','#3aa0e0','#2e8b57','#c85ad8'];
  for(let i=0;i<40;i++){const s=document.createElement('i');s.style.cssText=`left:${50+(Math.random()*50-25)}%;background:${cols[i%cols.length]};--dx:${(Math.random()*2-1)*170}px;--r:${r0(Math.random()*720-360)}deg;animation-delay:${(Math.random()*0.15).toFixed(2)}s`;box.appendChild(s)}
  setTimeout(()=>{box.innerHTML=''},2400);
}
/* Celebrate the moment today's water goal, protein goal or "all four meals" is newly reached (not on page load). */
function checkAchievements(tot,T,es){
  if(day!==todayS()||!T)return;
  const now={protein:tot.p>=T.p*0.98,water:waterTotal(day)>=waterTarget(),meals:MEALS.every(m=>es.some(e=>e.meal===m))};
  if(achSeen&&achSeen.date===day){
    const won=[];
    if(now.water&&!achSeen.water)won.push('💧 Water goal reached!');
    if(now.protein&&!achSeen.protein)won.push('💪 Protein goal hit!');
    if(now.meals&&!achSeen.meals)won.push('🍽️ All four meals logged!');
    if(won.length){confetti();toast(won.join('  '))}
  }
  achSeen={date:day,...now};
}
function weekAvg(){const t=todayS(),a=[];for(let i=0;i<7;i++){const es=dayEntries(shift(t,-i));if(es.length)a.push(sum(es).k)}return a.length>=3?avg(a):null}
function nutrientCard(es){
  if(!es.length)return '';
  const mi=sumMicro(es),mt=microTargets(),cov=r0(mi.cov*100);
  const row=k=>{const[l,u]=ML[k],lim=k==='sug'||k==='na',v=mi[k],t=mt[k],pct=Math.min(100,v/t*100),over=lim&&v>t;
    return `<div class="mac"><div class="mh"><span>${l}</span><span class="${over?'bad':''}">${fmt(v)} / ${lim?'max ':''}${t} ${u}</span></div><div class="bar"><i style="width:${pct}%;background:${over?'var(--bad)':lim?'var(--warn)':'var(--ok)'}"></i></div></div>`};
  return `<details class="card"><summary>🥗 Nutrients <small>fibre · iron · calcium · B12 · sugar · sodium</small></summary>
  ${MK.map(row).join('')}
  <div class="foot" style="margin:8px 0 0">Covers ${cov}% of today's calories (only foods with nutrient data count). Values are approximate. Daily reference values follow ICMR-NIN 2020 / WHO guidance for adults. Sugar includes natural sugar from fruit and milk. Very few foods provide vitamin D – ask your doctor about a test rather than relying on food logs.${!S.prefs.show.nonveg?' Vegetarian diets are often low in B12 – milk, curd and paneer help; ask your doctor about supplements.':''}</div></details>`;
}
function waterCard(){
  const tot=waterTotal(day),T=waterTarget(),n=waterList(day).length,glasses=Math.max(4,Math.min(16,Math.ceil(T/250)));
  let gl='';for(let i=0;i<glasses;i++){const f=Math.max(0,Math.min(1,(tot-i*250)/250));gl+=`<button class="glass" data-act="water" data-ml="250" aria-label="Add a glass of water (250 ml)"><i style="height:${f*100}%"></i></button>`}
  return `<div class="card"><div class="wtop"><b>💧 Water</b><span><b>${litres(tot)}</b> <small>/ ${litres(T)} L${tot>=T?' · goal reached 🎉':''}</small></span></div>
  <div class="glasses">${gl}</div>
  <div class="pills"><button class="pill" data-act="water" data-ml="500">+ Bottle 500 ml</button><button class="pill" data-act="wcustom">+ Other</button>${n?'<button class="pill" data-act="wundo">↶ Undo</button>':''}</div>
  <div class="foot" style="margin:8px 0 0">Tap a glass to add 250 ml. Goal ≈ 35 ml per kg body weight${+S.profile.weight>0?'':' (2.5 L until you enter your weight)'} – more in summer or when you exercise.</div></div>`;
}
function backupBanner(){
  const logged=Object.keys(S.log).filter(d=>S.log[d].length).length,p=S.prefs,wk=7*864e5,now=Date.now();
  if(logged<3||now-(p.lastExport||0)<wk||now-(p.backupNag||0)<864e5)return '';
  return `<div class="strip"><span>💾 ${p.lastExport?'Last backup was '+Math.floor((now-p.lastExport)/864e5)+' days ago.':'No backup yet.'} Your log lives only on this device.</span><button data-act="export">Back up</button><button data-act="nagoff" aria-label="Dismiss">✕</button></div>`;
}
function suggestions(tot,T,es){
  if(!T)return{msg:'Set your target in your profile (top-right menu) to get suggestions on what to eat next.',items:[]};
  const rem=T.kcal-tot.k,pg=T.p-tot.p,have=new Set(es.map(e=>e.cat));
  const vegOff=!S.prefs.show.veg;                         // "Veg" switched off -> recommend non-veg foods only
  const pool=visibleFoods().filter(f=>!['raw','sweet','fat','other','snack','mine'].includes(f.cat)&&(!vegOff||foodType(f)!=='veg')).map(f=>({f,k:f.k*f.srv/100,p:f.p*f.srv/100}));
  const items=[],used=new Set(),cc={};
  const take=(arr,why,n,cap)=>{for(const x of arr){if(n<=0||items.length>=6)break;if(used.has(x.f.id))continue;if(cap&&(cc[x.f.cat]||0)>=cap)continue;used.add(x.f.id);cc[x.f.cat]=(cc[x.f.cat]||0)+1;items.push({f:x.f,g:x.f.srv,k:r0(x.k),p:r0(x.p),why});n--}};
  if(rem<=40){
    const msg=rem<-100?`You're ${r0(-rem)} kcal over today's target. If you're still hungry, choose very light options:`:`You've reached today's target. If you still feel hungry, keep it light:`;
    take(pool.filter(x=>x.k<=60&&['veg','drink','fruit'].includes(x.f.cat)).sort((a,b)=>a.k-b.k),'Very light',4);
    return{msg,items};
  }
  const msg=`You have about ${r0(rem)} kcal${pg>5?` and ${r0(pg)} g protein`:''} left.${dietIsAll()?'':` Suggestions follow your food filter: ${dietLabel()}.`}`;
  const fit=pool.filter(x=>x.k<=rem);
  if(pg>10)take(fit.filter(x=>x.p>=5&&x.p/x.k>=0.06).sort((a,b)=>b.p/b.k-a.p/a.k),'Protein boost',3,2);
  if(es.length&&tot.k>T.kcal*0.35){
    const mi=sumMicro(es),mt=microTargets();
    const low=['fe','ca','fib','b12'].map(k=>({k,r:mi[k]/mt[k]})).filter(x=>x.r<0.5).sort((a,b)=>a.r-b.r)[0];
    if(low){const k=low.k;take(fit.filter(x=>x.f.m&&x.f.m[k]*x.f.srv/100>=mt[k]*0.12).sort((a,b)=>b.f.m[k]*b.f.srv-a.f.m[k]*a.f.srv),'Good source of '+ML[k][0].toLowerCase(),2)}
  }
  if(!have.has('fruit'))take(fit.filter(x=>x.f.cat==='fruit'&&x.k>=40).sort((a,b)=>b.p-a.p),'No fruit yet today',1);
  if(!have.has('veg'))take(fit.filter(x=>x.f.cat==='veg'&&x.k<=120).sort((a,b)=>a.k-b.k),'Add fibre / veggies',1);
  if(!have.has('dairy'))take(fit.filter(x=>/curd|dahi|chaas|buttermilk|raita/i.test(x.f.name)),'Probiotic / calcium',1);
  if(!items.length)take(fit.sort((a,b)=>b.p-a.p),'Fits your remaining calories',3,2);
  return{msg,items};
}
function renderToday(){
  const es=dayEntries(day),tot=sum(es),T=calcTargets(),isToday=day===todayS(),dd=parseD(day),y=shift(day,-1);
  const wt=waterTotal(day),WT=waterTarget(),ICON={Breakfast:'🌅',Lunch:'🍛',Snacks:'🍎',Dinner:'🌙'},SHARE={Breakfast:.25,Lunch:.35,Snacks:.10,Dinner:.30};
  let h=`<div class="datebar"><button data-act="prev" aria-label="Previous day">‹</button><div><b>${isToday?'Today':dd.toLocaleDateString('en-IN',{weekday:'long'})}</b><small>${dd.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</small></div>${isToday?'':'<button class="link" data-act="today">Today</button>'}<button data-act="next" aria-label="Next day" ${isToday?'disabled':''}>›</button></div>`;
  h+=coachLine(tot,T,es,isToday,dd);
  if(!T)h+=`<div class="card note">Enter your weight, height and age in <a href="#" data-act="goto" data-s="profile">your profile</a> to get your personal daily calorie goal – or <a href="#" data-act="wiz">take the 1-minute setup</a>.</div>`;
  const mbar=(n,v,t,c)=>`<div><div class="mh"><span>${n}</span><span><b>${r0(v)}</b>${T?'<small> / '+t+'g</small>':'<small>g</small>'}</span></div><div class="bar"><i class="${c}" style="width:${T&&t?Math.min(100,v/t*100):0}%"></i></div></div>`;
  h+=`<div class="card hero2"><div class="toprow">${rings3(tot.k,T?T.kcal:0,tot.p,T?T.p:0,wt,WT)}<div class="legend">
    <div class="lg"><i style="background:linear-gradient(135deg,var(--cal1),var(--cal2))"></i><div><small>Calories</small><b>${r0(tot.k)}<em>${T?' / '+T.kcal:''} kcal</em></b></div></div>
    <div class="lg"><i style="background:linear-gradient(135deg,var(--pro1),var(--pro2))"></i><div><small>Protein</small><b>${r0(tot.p)}<em>${T?' / '+T.p:''} g</em></b></div></div>
    <div class="lg"><i style="background:linear-gradient(135deg,var(--wat1),var(--wat2))"></i><div><small>Water</small><b>${litres(wt)}<em> / ${litres(WT)} L</em></b></div></div></div></div>
    <div class="mstrip">${mbar('Protein',tot.p,T&&T.p,'p')}${mbar('Carbs',tot.c,T&&T.c,'c')}${mbar('Fat',tot.f,T&&T.f,'f')}</div></div>`;
  h+=backupBanner();
  const diab=S.prefs.diabetic,lim=+S.prefs.carbLimit||60;
  for(const m of MEALS){
    const me=es.filter(e=>e.meal===m),mt=sum(me),ym=dayEntries(y).filter(e=>e.meal===m);
    const aim=T?r0(T.kcal*SHARE[m]):0,carb=diab&&me.length?` · <span class="${mt.c>lim?'bad':''}">${r0(mt.c)} g carbs</span>`:'';
    h+=`<div class="card meal ${m}"><div class="mhead2"><span class="micon" aria-hidden="true">${ICON[m]}</span><div class="mt"><b>${m}</b><small>${me.length?r0(mt.k)+' kcal':'Not logged yet'}${aim?' · aim ~'+aim:''}${carb}</small></div><button class="addbtn" data-act="add" data-m="${m}" aria-label="Add to ${m}">＋</button></div>`;
    if(aim)h+=`<div class="mbar"><i style="width:${Math.min(100,mt.k/aim*100)}%"></i></div>`;
    const pills=[];
    if(ym.length&&!me.length)pills.push(`<button class="pill" data-act="copyy" data-m="${m}">↻ Same as yesterday · ${r0(sum(ym).k)} kcal</button>`);
    if(me.length>=2)pills.push(`<button class="pill" data-act="savemeal" data-m="${m}">☆ Save as meal</button>`);
    if(pills.length)h+=`<div class="pills">${pills.join('')}</div>`;
    h+=me.length?me.map(e=>{const x=e.g/100;return `<div class="row"><div class="rn"><b>${esc(e.name)}</b><small>${e.q?'quick add':r0(e.g)+' g'} · P ${r0(e.p*x)} · C ${r0(e.c*x)} · F ${r0(e.f*x)}</small></div><div class="rk">${r0(e.k*x)}<small>kcal</small></div><button data-act="edit" data-id="${e.id}" aria-label="Edit">✎</button><button data-act="del" data-id="${e.id}" aria-label="Remove">✕</button></div>`}).join(''):`<button class="empty cta" data-act="add" data-m="${m}">＋ Tap to add ${m.toLowerCase()}</button>`;
    if(diab&&mt.c>lim)h+=`<div class="empty bad">Above your ${lim} g carb limit. Try a smaller rice or roti portion and add dal, paneer, egg or salad.</div>`;
    h+=`</div>`;
  }
  h+=waterCard();
  const sg=suggestions(tot,T,es);SUG=sg.items;
  h+=`<div class="card"><h2>💡 What to eat next</h2><div class="mut" style="font-size:14px">${esc(sg.msg)}</div>`;
  h+=sg.items.map((s,i)=>`<div class="sug"><div><b>${esc(s.f.name)}</b><small>${s.f.srv} g (${esc(s.f.unit)}) · ${s.k} kcal · ${s.p} g protein – ${esc(s.why)}</small></div><button data-act="sug" data-i="${i}">+ Add</button></div>`).join('');
  h+=`</div>`+nutrientCard(es);
  $('#tab-today').innerHTML=h;
  checkAchievements(tot,T,es);
}

/* ================= PROGRESS ================= */
function weightSeries(){let t=null;return Object.entries(S.weights).sort((a,b)=>a[0].localeCompare(b[0])).map(([d,w])=>{w=+w;t=t===null?w:t+0.25*(w-t);return{d,w,t}})}
function trendChart(){
  const s=weightSeries().slice(-60);
  if(s.length<2)return '<div class="empty">Save at least two weigh-ins to see your trend line.</div>';
  const W=320,H=140,pl=30,pr=8,pt=10,pb=20,vals=s.flatMap(x=>[x.w,x.t]);
  const lo=Math.floor(Math.min(...vals)-0.5),hi=Math.ceil(Math.max(...vals)+0.5);
  const t0=parseD(s[0].d).getTime(),t1=parseD(s[s.length-1].d).getTime();
  const X=d=>pl+(t1===t0?0.5:(parseD(d).getTime()-t0)/(t1-t0))*(W-pl-pr),Y=v=>pt+(hi-v)/(hi-lo||1)*(H-pt-pb);
  const mid=(lo+hi)/2;
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight trend">
  ${[hi,mid,lo].map(v=>`<line class="gl" x1="${pl}" x2="${W-pr}" y1="${Y(v)}" y2="${Y(v)}"/><text class="ax" x="${pl-4}" y="${Y(v)+3}" text-anchor="end">${r1(v)}</text>`).join('')}
  ${s.map(x=>`<circle class="pt" cx="${X(x.d)}" cy="${Y(x.w)}" r="3"/>`).join('')}
  <polyline class="ln" points="${s.map(x=>X(x.d)+','+Y(x.t)).join(' ')}"/>
  <text class="ax" x="${pl}" y="${H-5}">${parseD(s[0].d).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</text>
  <text class="ax" x="${W-pr}" y="${H-5}" text-anchor="end">${parseD(s[s.length-1].d).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</text></svg>
  <div class="mut" style="font-size:12px">Dots = weigh-ins, line = smoothed trend (daily weight jumps with water and salt, so watch the line, not the dots).</div>`;
}
function adaptive(){
  const from=shift(todayS(),-35),ws=Object.entries(S.weights).filter(([d])=>d>=from).sort((a,b)=>a[0].localeCompare(b[0]));
  if(ws.length<3)return{need:`Needs at least 3 weigh-ins over 2+ weeks (you have ${ws.length} in the last 5 weeks).`};
  const d0=parseD(ws[0][0]),span=(parseD(ws[ws.length-1][0])-d0)/864e5;
  if(span<14)return{need:`Needs weigh-ins spread over at least 14 days (currently ${r0(span)} days).`};
  const xs=ws.map(([d])=>(parseD(d)-d0)/864e5),ys=ws.map(([,w])=>+w),mx=avg(xs),my=avg(ys);
  let num=0,den=0;xs.forEach((x,i)=>{num+=(x-mx)*(ys[i]-my);den+=(x-mx)**2});const slope=den?num/den:0;
  const days=[];for(let i=0;i<=span;i++){const d=dstr(new Date(d0.getTime()+i*864e5));if(dayEntries(d).length)days.push(sum(dayEntries(d)).k)}
  if(days.length<Math.max(10,span*0.6))return{need:`Needs food logged on most days in that period (${days.length} of ${r0(span)+1} days logged).`};
  const intake=avg(days),est=intake-slope*7700;
  return{est:r0(est),intake:r0(intake),slope,span:r0(span),n:days.length};
}
function weeklyCard(){
  const t=todayS(),T=calcTargets(),days=[];
  for(let i=6;i>=0;i--){const d=shift(t,-i),es=dayEntries(d);days.push({d,es,tot:sum(es)})}
  const lg=days.filter(x=>x.es.length);
  if(!lg.length)return `<div class="card"><h2>📅 This week</h2><div class="empty">Log a few meals to see your weekly summary.</div></div>`;
  const aK=avg(lg.map(x=>x.tot.k)),aP=avg(lg.map(x=>x.tot.p));
  const onT=T?lg.filter(x=>Math.abs(x.tot.k-T.kcal)<=T.kcal*0.1).length:0;
  const wg=days.filter(x=>waterTotal(x.d)>=waterTarget()).length;
  const foods={};lg.forEach(x=>x.es.forEach(e=>{foods[e.name]=(foods[e.name]||0)+e.k*e.g/100}));
  const top=Object.entries(foods).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const ws=weightSeries(),wNow=ws.length?ws[ws.length-1]:null,wOld=ws.filter(x=>x.d<=shift(t,-7)).pop();
  let wl='';if(wNow&&wOld){const d=r1(wNow.t-wOld.t);wl=`<span>Weight trend vs a week ago</span><b class="${d<0?'ok':d>0?'warn':''}">${d>0?'+':''}${d} kg</b>`}
  const pg=T?lg.filter(x=>x.tot.p>=T.p*0.9).length:0;
  return `<div class="card"><h2>📅 This week</h2>
  <div class="minis">${miniRing(lg.length,7,'cal',`${lg.length}/7`,'Days logged')}${miniRing(onT,Math.max(1,lg.length),'ok',String(onT),'On calorie target')}${miniRing(pg,Math.max(1,lg.length),'pro',String(pg),'Protein goal days')}${miniRing(wg,7,'wat',String(wg),'Water goal days')}</div>
  <div class="kv" style="margin-top:14px">
  <span>Average calories (logged days)</span><b>${r0(aK)}${T?` <small>/ ${T.kcal}</small>`:''}</b>
  <span>Average protein</span><b>${r0(aP)} g${T?` <small>/ ${T.p}</small>`:''}</b>${wl}</div>
  <div class="mut" style="font-size:13px;margin-top:8px">Biggest calorie sources: ${top.map(([n,k])=>`${esc(n)} (${r0(k)} kcal)`).join(', ')}.</div></div>`;
}
let uidn=0;
function miniRing(v,t,k,big,label){
  const u='m'+(uidn++);
  return `<div class="mini"><svg viewBox="0 0 64 64" role="img" aria-label="${esc(label)}: ${esc(big)}">${gradDefs(u)}${arc(32,32,25,8,t?v/t:0,`g-${u}-${k}`)}<text x="32" y="38" text-anchor="middle">${esc(big)}</text></svg><small>${esc(label)}</small></div>`;
}
/* Average macro split of the last 7 logged days as a donut, next to the goal split. */
function donutCard(){
  const T=calcTargets(),lg=[];
  for(let i=0;i<7;i++){const es=dayEntries(shift(todayS(),-i));if(es.length)lg.push(sum(es))}
  if(!lg.length)return '';
  const g=[avg(lg.map(x=>x.p)),avg(lg.map(x=>x.c)),avg(lg.map(x=>x.f))],kc=[g[0]*4,g[1]*4,g[2]*9],tot=kc.reduce((a,b)=>a+b,0)||1,pc=kc.map(x=>x/tot);
  const goal=T?[T.p*4/T.kcal,T.c*4/T.kcal,T.f*9/T.kcal]:null,cols=['#3b82c4','#e0a100','#c8582e'],names=['Protein','Carbs','Fat'];
  const R=42,C=2*Math.PI*R;let off=0,segs='';
  pc.forEach((p,i)=>{const len=C*p,dash=Math.max(0,len-3);segs+=`<circle class="dseg" cx="60" cy="60" r="${R}" stroke="${cols[i]}" stroke-dasharray="${dash} ${C-dash}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)" stroke-linecap="round"/>`;off+=len});
  return `<div class="card"><h2>🥗 Where your calories come from</h2><div class="donutwrap">
  <svg class="donut" viewBox="0 0 120 120" role="img" aria-label="Average macro split"><circle cx="60" cy="60" r="${R}" class="track" style="stroke-width:15"/>${segs}<text x="60" y="60" text-anchor="middle" class="big">${r0(avg(lg.map(x=>x.k)))}</text><text x="60" y="73" text-anchor="middle" class="sm">AVG KCAL</text></svg>
  <div class="dlegend">${pc.map((p,i)=>`<div><i style="background:${cols[i]}"></i><span>${names[i]}<small>${r0(g[i])} g a day${goal?' · goal '+r0(goal[i]*100)+'%':''}</small></span><b>${r0(p*100)}%</b></div>`).join('')}</div></div></div>`;
}
function badgesCard(){
  const t=todayS(),T=calcTargets(),d7=Array.from({length:7},(_,i)=>shift(t,-i)),streak=streakCount();
  const water=d7.filter(d=>waterTotal(d)>=waterTarget()).length;
  const prot=T?d7.filter(d=>dayEntries(d).length&&sum(dayEntries(d)).p>=T.p*0.9).length:0;
  const onT=T?d7.filter(d=>dayEntries(d).length&&Math.abs(sum(dayEntries(d)).k-T.kcal)<=T.kcal*0.1).length:0;
  const list=[['🔥','3-day streak',streak,3],['⚡','Week warrior',streak,7],['💧','Hydration hero',water,5],['💪','Protein pro',prot,4],['🎯','On target',onT,4],
    ['⚖️','Weigh-in habit',Object.keys(S.weights).length,3],['📅','Planner',Object.values(S.plan).some(a=>a.length)?1:0,1],['🍲','Recipe maker',S.custom.some(f=>f.recipe)?1:0,1]];
  const got=list.filter(b=>b[2]>=b[3]).length;
  return `<div class="card"><div class="wtop"><h2 style="margin:0">🏅 Achievements</h2><small>${got}/${list.length} earned</small></div><div class="badges" style="margin-top:12px">${list.map(([i,n,v,g])=>`<div class="badge ${v>=g?'':'locked'}"><span class="bi">${i}</span><small>${n}${v>=g?'':`<br>${Math.min(v,g)}/${g}`}</small></div>`).join('')}</div></div>`;
}
function renderHistory(){
  const T=calcTargets(),today=todayS(),days=[];
  for(let i=6;i>=0;i--){const d=shift(today,-i);days.push({d,k:sum(dayEntries(d)).k,n:dayEntries(d).length})}
  const max=Math.max(T?T.kcal*1.25:0,...days.map(x=>x.k),100);
  let h=weeklyCard();
  h+=`<div class="card"><h2>🔥 Calories – last 7 days</h2><div class="chart">`;
  if(T)h+=`<div class="tl" style="bottom:${T.kcal/max*100*0.88+5.5}%"><span class="tlab">target ${T.kcal}</span></div>`;
  h+=days.map(x=>{const col=!T?'var(--acc)':x.k>T.kcal*1.05?'var(--bad)':x.k>T.kcal*0.9?'var(--warn)':'var(--ok)';return `<div class="col"><span>${x.n?r0(x.k):''}</span><i style="height:${x.k/max*88}%;background:${col}"></i><span>${shortDay(x.d)}</span></div>`}).join('');
  h+=`</div></div>`+donutCard()+badgesCard();
  const WT=waterTarget();
  h+=`<div class="card"><h2>💧 Water – last 7 days</h2><div class="chart" style="height:110px">${days.map(x=>{const t=waterTotal(x.d);return `<div class="col"><span>${t?(t/1000).toFixed(1):''}</span><i style="height:${Math.min(100,t/(WT*1.2)*88)}%;background:${t>=WT?'var(--water)':'var(--waterlt)'}"></i><span>${shortDay(x.d)}</span></div>`}).join('')}</div><div class="mut" style="font-size:13px">Litres per day. Dark blue = goal reached (${litres(WT)} L).</div></div>`;
  const ws=Object.entries(S.weights).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,6);
  h+=`<div class="card"><h2>⚖️ Weight</h2><div class="g2"><label>Today's weight (kg)<input id="wIn" type="number" inputmode="decimal" step="0.1" min="20" placeholder="${esc(S.profile.weight||'e.g. 72.5')}"></label><label>&nbsp;<button class="pri" data-act="logw" style="width:100%">Save weight</button></label></div>${trendChart()}`;
  if(ws.length)h+=`<div class="kv" style="margin-top:10px">${ws.map(([d,w])=>`<span>${parseD(d).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</span><b>${w} kg</b>`).join('')}</div>`;
  h+=`</div>`;
  const a=adaptive();
  h+=`<div class="card"><h2>🎯 Smart target check</h2>`;
  if(a.need)h+=`<div class="mut" style="font-size:14px">Once you have enough data, Fuelbook estimates your <b>real</b> maintenance calories from what you ate and how your weight actually changed, then suggests a target. ${esc(a.need)}</div>`;
  else{
    const adj=+S.profile.adj,floor=S.profile.sex==='m'?1500:1200,sugg=Math.max(floor,Math.round((a.est+adj)/10)*10);
    h+=`<div class="kv"><span>Average intake (${a.n} logged days)</span><b>${a.intake} kcal</b><span>Weight change</span><b>${a.slope*7>0?'+':''}${r2(a.slope*7)} kg/week</b><span>Estimated real maintenance</span><b>${a.est} kcal</b>${T&&T.tdee?`<span>Formula estimate</span><b>${r0(T.tdee)} kcal</b>`:''}<span>Suggested target for your goal</span><b class="big2" style="font-size:18px">${sugg} kcal</b></div>
    <div class="btns" style="margin-top:8px"><button class="btn" data-act="applyt" data-v="${sugg}">Use ${sugg} kcal as my target</button></div>
    <div class="foot" style="margin:8px 0 0">Most people under-log (oil, tastes, snacks), so the real number may be a bit higher. Uses ${a.span} days of data.</div>`;
  }
  h+=`</div>`;
  $('#tab-history').innerHTML=h;
}

/* ================= PROFILE / SETTINGS ================= */
function renderProfile(){
  const p=S.profile,pr=S.prefs,rm=pr.rem;
  const tm=(id,l,v)=>`<label>${l}<input id="${id}" type="time" value="${esc(v)}"></label>`;
  const cAcct=ACC?`<div class="card"><h2>Account</h2><label>Name<input id="acc-name" value="${esc(ACC.name)}" maxlength="40"></label><label>Email (optional)<input id="acc-email" type="email" value="${esc(ACC.email||'')}"></label><div class="dz"><button data-act="aopen">Switch account</button><button class="red" data-act="logout">Log out</button></div></div>`
    :`<div class="card note"><b>You're using Fuelbook as a guest</b><div class="mut" style="font-size:13px;margin:4px 0 8px">Sign in or create an account to keep separate logs for different people on this device, and to lock yours with a password.</div><div class="dz"><button data-act="aopen">Sign in / Create account</button></div></div>`;
  const cAbout=`<div class="card"><h2>About you</h2>
  ${ACC?'':`<label>Your name (used in the greeting)<input id="pf-name" value="${esc(p.name||'')}" maxlength="30" autocomplete="given-name"></label>`}
  <div class="g2"><label>Sex<select id="pf-sex"><option value="m" ${p.sex==='m'?'selected':''}>Male</option><option value="f" ${p.sex==='f'?'selected':''}>Female</option></select></label>
  <label>Age (years)<input id="pf-age" type="number" inputmode="numeric" min="10" max="100" value="${esc(p.age)}"></label></div>
  <div class="g2"><label>Height (cm)<input id="pf-height" type="number" inputmode="decimal" min="100" max="230" value="${esc(p.height)}"></label>
  <label>Weight (kg)<input id="pf-weight" type="number" inputmode="decimal" step="0.1" min="25" max="300" value="${esc(p.weight)}"></label></div>
  <label>Activity level<select id="pf-act">${ACT.map(a=>`<option value="${a[1]}" ${+p.act===a[1]?'selected':''}>${a[0]}</option>`).join('')}</select></label>
  <label>Goal<select id="pf-adj">${GOALS.map(g=>`<option value="${g[1]}" ${+p.adj===g[1]?'selected':''}>${g[0]}</option>`).join('')}</select></label>
  <label>Set my own daily calorie target (optional – overrides the calculation)<input id="pf-custom" type="number" inputmode="numeric" min="800" max="6000" value="${esc(p.custom)}" placeholder="leave blank to use the calculated target"></label></div>
`;
  const cSum=`<div class="card" id="summary"></div>`;
  const sw=(id,dot,title,sub,on)=>`<label class="sw"><span>${dot} <b>${title}</b><small>${sub}</small></span><input id="${id}" type="checkbox" role="switch" ${on?'checked':''}></label>`;
  const cDiet=`<div class="card"><h2>🍽️ What do you eat?</h2>
  <div class="mut" style="font-size:13px;margin-bottom:4px">Switch food types on or off. Fuelbook only shows and suggests what you allow. Right now: <b>${esc(dietLabel())}</b>.</div>
  ${sw('pr-veg','🟢','Veg','Dal, roti, rice, sabzi, paneer, fruit – switch off to get non-veg suggestions only',pr.show.veg)}
  ${sw('pr-egg','🟡','Eggs','Boiled egg, omelette, bhurji, egg curry',pr.show.egg)}
  ${sw('pr-nonveg','🔴','Non-veg','Chicken, fish, mutton, prawns',pr.show.nonveg)}
  <div class="foot" style="margin:6px 0 0">Eggs and Non-veg switched off are hidden from search, meals, meal plans and suggestions. Veg switched off only changes suggestions and auto-plans, so you can still log rice and roti.</div></div>`;
  const cPrefs=`${cDiet}<div class="card"><h2>Diabetes view</h2>
  <label class="chk"><input id="pr-diab" type="checkbox" ${pr.diabetic?'checked':''}> Diabetes-friendly view (show carbs per meal)</label>
  <label>Carb limit per meal (g)<input id="pr-carb" type="number" inputmode="numeric" min="15" max="200" value="${esc(pr.carbLimit)}"></label>
  <div class="foot" style="margin:0">The carb limit is only a display aid – agree your own number with your doctor or diabetes educator.</div></div>
`;
  const cRem=`<div class="card"><h2>Reminders</h2>
  <label class="chk"><input id="pr-rem" type="checkbox" ${rm.on?'checked':''}> Remind me to log meals</label>
  <div class="g4">${tm('pr-r-breakfast','Breakfast',rm.breakfast)}${tm('pr-r-lunch','Lunch',rm.lunch)}${tm('pr-r-snacks','Snacks',rm.snacks)}${tm('pr-r-dinner','Dinner',rm.dinner)}</div>
  <label class="chk"><input id="pr-rw" type="checkbox" ${rm.water?'checked':''}> Water reminders every 2 hours (10 am – 8 pm) until your goal is met</label>
  <div class="dz"><button data-act="notifperm">${('Notification' in window)&&Notification.permission==='granted'?'✓ Notifications allowed':'Allow notifications'}</button>${installEvt?'<button data-act="install">📲 Install Fuelbook app</button>':''}</div>
  <div class="foot" style="margin:6px 0 0">Reminders only fire while Fuelbook is open (a tab or the installed app). A meal reminder is skipped if you've already logged that meal.</div></div>
`;
  const cData=`<div class="card"><h2>Your data</h2><div class="mut" style="font-size:13px;margin-bottom:8px">Everything is stored only in this browser. Back up regularly – keep the file in Google Drive or OneDrive, and import it on another device to continue there. Importing can merge with what's already here.</div><div class="dz"><button data-act="export">Back up now</button><button data-act="import">Import / merge backup</button><button class="red" data-act="reset">Erase all data</button>${ACC?'<button class="red" data-act="delacc">Delete this account</button>':''}</div>
  <div class="foot" style="margin:6px 0 0">${S.prefs.lastExport?'Last backup: '+new Date(S.prefs.lastExport).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'No backup yet.'}</div></div>
`;
  const cFoot=`<div class="foot">Targets use the Mifflin-St Jeor equation × activity factor, then ±550 / ±275 kcal/day for ≈0.5 / 0.25 kg per week. Protein: 1.4 g/kg (maintain), 1.6 (lose) or 1.8 (gain); fat 25% of calories; carbs make up the rest. Food values are approximate averages that have not been individually verified against the Indian food composition tables (IFCT), and they change with how much oil, ghee and sugar you cook with. This is general guidance, not medical advice – please see a doctor or dietitian if you have diabetes, thyroid problems, kidney disease, are pregnant, or have any medical condition.</div>`;
  const titles={profile:'👤 My profile & target',prefs:'🍽️ Food preferences',reminders:'🔔 Reminders',data:'💾 Backup & data'};
  const sec=titles[profSec]?profSec:'profile';
  const th=getTheme();
  const cTheme=`<div class="card"><h2>🎨 Appearance</h2><div class="seg" role="radiogroup" aria-label="Theme" style="margin-bottom:6px">${Object.entries(THEMES).map(([v,l])=>`<button data-act="theme" data-v="${v}" role="radio" aria-checked="${th===v}" class="${th===v?'on':''}">${l}</button>`).join('')}</div><div class="foot" style="margin:0">Auto follows your phone or computer setting. This choice is saved on this device.</div></div>`;
  const body=sec==='profile'?cAcct+cAbout+cSum+cDiet+cTheme+cFoot:sec==='prefs'?cPrefs:sec==='reminders'?cRem:cData;
  $('#tab-profile').innerHTML=`<div class="datebar"><button data-act="back" aria-label="Back to Today">‹</button><div><b>${titles[sec]}</b></div><span style="width:40px"></span></div>`+body;
  updateSummary();
}
function updateSummary(){
  const T=calcTargets(),p=S.profile,el=$('#summary');if(!el)return;
  if(!T){el.innerHTML='<h2>Your daily target</h2><div class="mut">Fill in age, height and weight to calculate your target.</div>';return}
  const h=(+p.height)/100,w=+p.weight;let bmi='';
  if(h>0&&w>0){const b=w/(h*h);bmi=`<span>BMI</span><b>${r1(b)}</b><span>Healthy weight range for Indians (BMI 18.5–22.9)</span><b>${r1(18.5*h*h)}–${r1(22.9*h*h)} kg</b>`}
  el.innerHTML=`<h2>Your daily target</h2><div class="big2">${T.kcal} kcal / day</div>
  ${T.custom?'<div class="mut" style="font-size:13px">Using your own target.</div>':''}
  ${T.floored&&!T.custom?'<div class="warn" style="font-size:13px">Your goal would go below a safe minimum, so the target is held at the minimum. Consider a slower goal.</div>':''}
  <div class="kv" style="margin-top:8px">${T.bmr?`<span>Basal metabolic rate (calories at rest)</span><b>${r0(T.bmr)}</b><span>Maintenance calories (with activity)</span><b>${r0(T.tdee)}</b>`:''}<span>Protein</span><b>${T.p} g</b><span>Carbs</span><b>${T.c} g</b><span>Fat</span><b>${T.f} g</b><span>Water</span><b>${litres(waterTarget())} L</b>${bmi}</div>`;
}

/* ================= ADD DIALOG ================= */
function setMode(m){mode=m;$$('#dlg .seg button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));for(const p of['find','type','meals','quick'])$('#pane-'+p).hidden=p!==m;
  if(m==='meals')renderMealsPane();if(m==='type')setTimeout(()=>$('#tt').focus(),50);if(m==='find')setTimeout(()=>$('#q').focus(),50)}
function openAdd(meal,date){addMeal=meal;planCtx=date?{date}:null;sel=null;PARSED=[];$('#q').value='';$('#tt').value='';$('#tprev').innerHTML='';$('#dlgtitle').textContent=date?`Plan ${meal} · ${dayLabel(date)}`:'Add to '+meal;renderChips();renderResults();renderSel();setMode('find');$('#dlg').showModal()}
function renderChips(){
  const vf=visibleFoods(),present=new Set(vf.map(f=>f.cat));
  $('#chips').innerHTML=Object.entries(CATS).filter(([k])=>k==='all'||present.has(k)).map(([k,v])=>`<button data-act="cat" data-c="${k}" class="${catF===k?'on':''}">${v}</button>`).join('');
  $('#dietnote').innerHTML=!dietIsAll()?`<div class="foot" style="margin:0 0 6px">Food filter: <b>${esc(dietLabel())}</b> (change in the profile menu → Food preferences).</div>`:'';
}
function recentsData(){
  const map=new Map();
  for(const d of Object.keys(S.log).sort().reverse())for(const e of [...S.log[d]].reverse()){if(e.q)continue;const r=map.get(e.name);if(r)r.n++;else map.set(e.name,{e,n:1})}
  const arr=[...map.values()],recent=arr.slice(0,6),rs=new Set(recent.map(x=>x.e.name));
  const freq=arr.filter(x=>x.n>=2&&!rs.has(x.e.name)).sort((a,b)=>b.n-a.n).slice(0,6);
  return recent.concat(freq);
}
function renderRecents(){
  const show=!$('#q').value.trim()&&catF==='all';
  if(!show){$('#recents').innerHTML='';RECENTS=[];return}
  RECENTS=recentsData();
  $('#recents').innerHTML=RECENTS.length?`<div class="sech">Recent & frequent – tap + to add again</div><div class="results" style="max-height:none;margin-bottom:8px">${RECENTS.map((r,i)=>`<div class="res2"><button class="res" data-act="rpick" data-i="${i}"><span>${esc(r.e.name)}</span><small>${r.e.g} g · ${r0(r.e.k*r.e.g/100)} kcal${r.n>1?' · ×'+r.n:''}</small></button><button class="plus" data-act="radd" data-i="${i}" aria-label="Add again">+</button></div>`).join('')}</div><div class="sech">All foods</div>`:'';
}
function renderResults(){
  renderRecents();
  const q=$('#q').value.trim(),pool=visibleFoods().filter(f=>catF==='all'||f.cat===catF);
  const list=q?rankFoods(q,pool,80,true):pool;
  $('#results').innerHTML=list.length?list.slice(0,80).map(f=>`<button class="res ${sel&&sel.id===f.id?'on':''}" data-act="pick" data-id="${esc(f.id)}"><span>${esc(f.name)}</span><small>${r0(f.k/2)} kcal / 50 g</small></button>`).join('')+(list.length>80?'<div class="empty" style="padding:8px">Keep typing to narrow down…</div>':''):'<div class="empty" style="padding:10px">No match – try another spelling, or add it as your own food below.</div>';
}
function renderSel(g0){
  const box=$('#sel');
  if(!sel){box.style.display='none';box.innerHTML='';return}
  const g=g0||sel.srv;
  box.style.display='block';
  box.innerHTML=`<b>${esc(sel.name)}</b><div class="mut" style="font-size:13px">Per 50 g: <b>${r0(sel.k/2)} kcal</b> · Per 100 g: <b>${r0(sel.k)} kcal</b> · P ${r1(sel.p)} / C ${r1(sel.c)} / F ${r1(sel.f)} g per 100 g</div>
  <div class="qty"><label>Quantity (grams)<input id="g" type="number" inputmode="decimal" min="1" step="any" value="${r1(g)}"></label><span>=</span><label>${esc(sel.unit)} (≈${sel.srv} g each)<input id="sv" type="number" inputmode="decimal" min="0" step="0.25" value="${r2(g/sel.srv)}"></label></div>
  <div class="live" id="live"></div><div id="selhint" class="foot" style="margin:-4px 0 8px"></div>
  <div class="btns"><select id="mealsel">${MEALS.map(m=>`<option ${m===addMeal?'selected':''}>${m}</option>`).join('')}</select><button class="pri" data-act="addgo">Add</button><button class="btn" data-act="addmore">Add + next</button></div>
  ${sel.cat==='mine'?`<div class="btns" style="margin-top:6px">${sel.recipe?'<button class="linkbtn" data-act="redit">✎ Edit recipe</button>':''}<button class="linkbtn" data-act="delcustom" style="color:var(--bad)">Delete this food</button></div>`:''}`;
  updLive();
}
function dryHint(f,g){return (/\(dry|\(raw|raw\)/i.test(f.name)||f.cat==='raw')&&g>=100?'⚠ This is the dry / raw weight. If you weighed it after cooking, pick the cooked version instead.':''}
function updLive(){const el=$('#live');if(!sel||!el)return;const g=+$('#g').value||0,m=g/100;el.textContent=`${r0(sel.k*m)} kcal · P ${r1(sel.p*m)} g · C ${r1(sel.c*m)} g · F ${r1(sel.f*m)} g`;$('#selhint').textContent=dryHint(sel,g)}
function renderMealsPane(){
  const row=(m,src,i)=>{const t=sum(m.items);return `<div class="mrow"><div><b>${esc(m.name)}</b><small>${r0(t.k)} kcal · P ${r0(t.p)} g · ${esc(m.items.map(x=>x.name.replace(/ \(.*\)/,'')).join(', '))}</small></div><button class="btn" data-act="mealadd" data-src="${src}" data-i="${i}">Add</button>${src==='u'?`<button class="linkbtn" data-act="mealdel" data-i="${i}" aria-label="Delete" style="color:var(--mut)">✕</button>`:''}</div>`};
  $('#pane-meals').innerHTML=`<div class="sech">My saved meals</div>${S.meals.length?S.meals.map((m,i)=>row(m,'u',i)).join(''):'<div class="empty">None yet. Log a meal, then tap “☆ Save as meal” on the Today screen.</div>'}
  <div class="sech" style="margin-top:12px">Ready-made thalis & plates</div>${THALIS.map((m,i)=>[m,i]).filter(([m])=>m.items.every(dietOk)).map(([m,i])=>row(m,'b',i)).join('')}
  <div class="foot" style="margin:8px 0 0">After adding, you can adjust any item's grams with ✎.</div>`;
}

/* ================= SEARCH RANKING & TEXT PARSER ================= */
const normS=s=>s.toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const stem=w=>w.length>3&&w.endsWith('es')&&/(ch|sh|ss|x)es$/.test(w)?w.slice(0,-2):w.length>3&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w;
const STOP=new Set(['of','some','the','a','an','with','and','my','i','had','ate','little','bit']);
function rankFoods(q,pool,n=6,loose=false){
  const qt=normS(q).split(' ').filter(w=>w&&!STOP.has(w)).map(stem);if(!qt.length)return [];
  const res=[];
  for(const f of pool){
    const nt=normS(f.name).split(' ').map(stem),at=normS(f.alias||'').split(' ').filter(Boolean).map(stem),all=nt.concat(at);
    let hit=0,ok=true;
    for(const t of qt){if(nt.includes(t))hit+=2;else if(at.includes(t))hit+=1.6;else if(t.length>=2&&all.some(w=>w.startsWith(t)))hit+=1;else if(loose&&t.length>=3&&normS(f.name+' '+f.alias).includes(t))hit+=0.5;else{ok=false;break}}
    if(!ok)continue;
    let sc=hit/(qt.length*2)+0.6*qt.length/(nt.length+qt.length);
    if(normS(f.name).startsWith(qt.join(' ')))sc+=0.3;
    if(COMMONSET.has(f.name))sc+=0.35;
    if(f.cat==='mine')sc+=0.5;
    if(f.cat==='raw')sc-=0.3;
    res.push({f,sc});
  }
  return res.sort((a,b)=>b.sc-a.sc).slice(0,n).map(x=>x.f);
}
const NUMW={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,half:0.5,quarter:0.25,dozen:12};
const UNIT_RE='kg|g|gm|gms|gram|grams|ml|l|ltr|litre|litres|liter|liters|tsp|teaspoons?|tbsp|tablespoons?|spoons?|katoris?|bowls?|cups?|glass(?:es)?|plates?|pieces?|pcs?|slices?|servings?|handfuls?|scoops?';
function parseSeg(seg){
  let s=seg.toLowerCase().replace(/[()]/g,' ').replace(/\s+/g,' ').trim().replace(/^(i (had|ate)|had|ate|add|log|and)\s+/,'');
  if(!s)return null;
  s=s.replace(/½/g,'0.5').replace(/¼/g,'0.25').replace(/¾/g,'0.75').replace(/(\d+)\s*\/\s*(\d+)/,(m,a,b)=>String(+a/+b));
  let qty=null,unit=null,name=s,m=s.match(new RegExp('^(\\d+(?:\\.\\d+)?)\\s*('+UNIT_RE+')?\\b\\s*(?:of\\s+)?(.*)$'));
  if(m&&m[3]){qty=+m[1];unit=m[2]||null;name=m[3]}
  else{m=s.match(new RegExp('^(a|an|one|two|three|four|five|six|seven|eight|nine|ten|half|quarter|dozen)\\s+(?:('+UNIT_RE+')\\s+)?(?:of\\s+)?(.*)$'));
    if(m&&m[3]){qty=NUMW[m[1]];unit=m[2]||null;name=m[3]}}
  if(!unit){const t=name.match(new RegExp('^(.*?)\\s+(\\d+(?:\\.\\d+)?)\\s*('+UNIT_RE+')$'));if(t){name=t[1];qty=+t[2];unit=t[3]}}
  return{raw:seg.trim(),qty,unit,name:name.trim()};
}
function toGrams(f,qty,unit){
  const q=qty==null?1:qty,u=(unit||'').toLowerCase();
  if(/^(g|gm|gms|gram|grams|ml)$/.test(u))return q;
  if(u==='kg'||/^(l|ltr|litre|litres|liter|liters)$/.test(u))return q*1000;
  if(/^(tsp|teaspoons?)$/.test(u))return q*5;
  if(/^(tbsp|tablespoons?|spoons?)$/.test(u))return q*15;
  return q*f.srv;
}
function parseText(){
  const txt=$('#tt').value.trim();if(!txt){toast('Type what you ate first');return}
  const pool=visibleFoods();
  const match=p=>{let c=rankFoods(p.name,pool,6);if(!c.length)c=rankFoods(p.name,pool,6,true);return{...p,cands:c,idx:0,g:c.length?r1(toGrams(c[0],p.qty,p.unit)):0}};
  PARSED=txt.split(/,|;|\n|\+|\band\b|\bwith\b|\bplus\b|\baur\b/i).map(parseSeg).filter(x=>x&&x.name).flatMap(p=>{
    const m=match(p);if(m.cands.length)return [m];
    const words=p.name.split(' ').filter(w=>w&&!STOP.has(w));          // e.g. "rajma chawal" -> rajma + chawal
    if(words.length<2)return [m];
    const parts=words.map(w=>match({raw:p.raw,qty:p.qty,unit:p.unit,name:w}));
    return parts.every(x=>x.cands.length)?parts:[m];
  });
  renderParsed();
}
function renderParsed(){
  if(!PARSED.length){$('#tprev').innerHTML='';return}
  const tot=PARSED.reduce((a,p)=>p.cands.length?a+p.cands[p.idx].k*p.g/100:a,0);
  $('#tprev').innerHTML=`<div class="sech" style="margin-top:10px">Check and adjust, then add</div>`+PARSED.map((p,i)=>{
    if(!p.cands.length)return `<div class="prow"><div class="bad" style="grid-column:1/4;font-size:14px">No match for “${esc(p.name)}” – remove it, or add it via Find / Quick kcal.</div><button data-act="tdel" data-i="${i}" aria-label="Remove">✕</button></div>`;
    const f=p.cands[p.idx],h=dryHint(f,p.g);
    return `<div class="prow"><select class="psel" data-i="${i}">${p.cands.map((c,j)=>`<option value="${j}" ${j===p.idx?'selected':''}>${esc(c.name)}</option>`).join('')}</select><input class="pg" data-i="${i}" type="number" inputmode="decimal" min="1" value="${p.g}" aria-label="grams"><div class="pk" id="pk${i}">${r0(f.k*p.g/100)}</div><button data-act="tdel" data-i="${i}" aria-label="Remove">✕</button><div class="hint mut">“${esc(p.raw)}” → grams${h?' · <span class="warn">'+esc(h)+'</span>':''}</div></div>`}).join('')+
  `<div class="btns" style="margin-top:10px"><b style="flex:1">Total ≈ <span id="ptot">${r0(tot)}</span> kcal</b><select id="tmeal">${MEALS.map(m=>`<option ${m===addMeal?'selected':''}>${m}</option>`).join('')}</select><button class="pri" data-act="tadd">Add all</button></div>`;
}
let recog=null;
function startMic(){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){toast('Voice input isn\'t supported in this browser – try Chrome or Edge');return}
  if(recog){recog.stop();return}
  recog=new SR();recog.lang='en-IN';recog.interimResults=false;recog.maxAlternatives=1;
  $('#micbtn').classList.add('on');$('#micbtn').textContent='■ Stop';
  recog.onresult=ev=>{const t=ev.results[0][0].transcript;$('#tt').value=($('#tt').value.trim()?$('#tt').value.trim()+', ':'')+t;parseText()};
  recog.onerror=ev=>toast(ev.error==='not-allowed'?'Microphone permission was blocked':'Could not hear that – try again');
  recog.onend=()=>{recog=null;$('#micbtn').classList.remove('on');$('#micbtn').textContent='🎤 Speak'};
  try{recog.start();toast('Listening… say e.g. "two roti and one katori dal"')}catch(e){recog=null}
}

/* ================= RECIPE BUILDER ================= */
let R=null;
function openRecipe(food){
  R=food&&food.recipe?{id:food.id,name:food.name,ings:JSON.parse(JSON.stringify(food.recipe.ings)),fat:food.recipe.fat||'',tsp:food.recipe.tsp||0,cooked:food.recipe.cooked||'',serv:food.recipe.serv||4}:{id:null,name:'',ings:[],fat:'Cooking oil',tsp:2,cooked:'',serv:4};
  $('#rname').value=R.name;$('#rq').value='';$('#rres').innerHTML='';$('#rfat').value=R.fat;$('#rtsp').value=R.tsp;$('#rcook').value=R.cooked;$('#rserv').value=R.serv;
  renderIngs();$('#rdlg').showModal();
}
function renderRRes(){
  const q=$('#rq').value.trim();
  if(!q){$('#rres').innerHTML='';return}
  const list=rankFoods(q,allFoods().filter(f=>!f.recipe),8,true);
  $('#rres').innerHTML=list.length?list.map(f=>`<button class="res" data-act="ring" data-id="${esc(f.id)}"><span>${esc(f.name)}</span><small>${r0(f.k)} kcal / 100 g</small></button>`).join(''):'<div class="empty" style="padding:8px">No match</div>';
}
function recipeCalc(){
  const items=R.ings.map(i=>({...i})),tsp=+R.tsp||0;
  if(tsp>0&&R.fat&&BYNAME[R.fat]){const f=BYNAME[R.fat];items.push({name:f.name,k:f.k,p:f.p,c:f.c,f:f.f,g:tsp*5})}
  const raw=items.reduce((a,i)=>a+(+i.g||0),0),tot=sum(items),cooked=+R.cooked>0?+R.cooked:raw,n=Math.max(1,+R.serv||1);
  const m={fib:0,fe:0,ca:0,b12:0,sug:0,na:0};
  for(const i of items){const mm=i.m||MICRO[i.name];if(mm)for(const k of MK)m[k]+=(mm[k]||0)*i.g/100}
  const per=x=>cooked?x/cooked*100:0;
  return{raw,tot,cooked,n,p100:{k:per(tot.k),p:per(tot.p),c:per(tot.c),f:per(tot.f)},m100:Object.fromEntries(MK.map(k=>[k,r2(per(m[k]))]))};
}
function renderIngs(){
  $('#rtspv').textContent=$('#rtsp').value;
  $('#ring').innerHTML=R.ings.length?`<div class="sech">Ingredients</div>`+R.ings.map((i,j)=>`<div class="ingrow"><span>${esc(i.name)}</span><input class="rig" data-i="${j}" type="number" inputmode="decimal" min="0" value="${i.g}" aria-label="grams"><span class="pk" id="rik${j}">${r0(i.k*i.g/100)}</span><button data-act="rrem" data-i="${j}" aria-label="Remove">✕</button></div>`).join(''):'<div class="empty">No ingredients yet – search above and tap to add. Enter raw weights in grams.</div>';
  recalcRecipe();
}
function recalcRecipe(){
  if(!R)return;
  R.name=$('#rname').value;R.fat=$('#rfat').value;R.tsp=+$('#rtsp').value;R.cooked=$('#rcook').value;R.serv=$('#rserv').value;
  $('#rtspv').textContent=R.tsp;
  if(!R.ings.length){$('#rout').innerHTML='<span class="mut">Add ingredients to see calories.</span>';return}
  const c=recipeCalc(),ps=c.cooked/c.n;
  $('#rout').innerHTML=`<div class="kv"><span>Whole dish</span><b>${r0(c.tot.k)} kcal</b><span>Raw weight / cooked weight</span><b>${r0(c.raw)} g / ${r0(c.cooked)} g</b>
  <span>Per 100 g cooked</span><b>${r0(c.p100.k)} kcal · P ${r1(c.p100.p)} · C ${r1(c.p100.c)} · F ${r1(c.p100.f)}</b>
  <span>Per katori (150 g)</span><b>${r0(c.p100.k*1.5)} kcal</b>
  <span>Per serving (1 of ${c.n}, ≈${r0(ps)} g)</span><b class="big2" style="font-size:17px">${r0(c.tot.k/c.n)} kcal</b></div>
  ${+R.cooked>0?'':'<div class="warn" style="font-size:12px;margin-top:6px">No cooked weight entered – using raw weight. Per-100 g numbers will be too high for dal, rice or anything that absorbs water.</div>'}`;
}
function saveRecipe(){
  recalcRecipe();
  const name=R.name.trim();
  if(!name){toast('Give the recipe a name');return}
  if(!R.ings.length){toast('Add at least one ingredient');return}
  const c=recipeCalc();if(!(c.cooked>0)){toast('Weights must be more than 0');return}
  const food={id:R.id||'c'+Date.now(),name,k:r1(c.p100.k),p:r1(c.p100.p),c:r1(c.p100.c),f:r1(c.p100.f),srv:Math.max(1,r0(c.cooked/c.n)),unit:'serving',m:c.m100,
    recipe:{ings:R.ings,fat:R.fat,tsp:R.tsp,cooked:R.cooked,serv:R.serv}};
  const i=S.custom.findIndex(f=>f.id===food.id);if(i>=0)S.custom[i]=food;else S.custom.push(food);
  save();$('#rdlg').close();toast('Saved recipe “'+name+'”');
  if($('#dlg').open){catF='all';renderChips();sel={...food,cat:'mine'};$('#q').value=name;renderResults();renderSel()}
}

/* ================= WATER, REMINDERS, PWA ================= */
let swReg=null,installEvt=null,remTimer=null;
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').then(r=>{swReg=r}).catch(()=>{});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(tab==='profile')renderProfile()});
function notify(title,body){
  toast(body);
  if(!('Notification' in window)||Notification.permission!=='granted')return;
  try{if(swReg&&swReg.showNotification)swReg.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',tag:title});else new Notification(title,{body,icon:'icon-192.png'})}catch(e){}
}
function firedGet(){try{return JSON.parse(localStorage.getItem('fuelbook-fired')||'{}')}catch(e){return{}}}
function firedSet(o){try{localStorage.setItem('fuelbook-fired',JSON.stringify(o))}catch(e){}}
function checkReminders(){
  const r=S.prefs.rem,now=new Date(),t=todayS(),hm=pad(now.getHours())+':'+pad(now.getMinutes()),mins=now.getHours()*60+now.getMinutes();
  const fired=firedGet();let ch=false;
  if(r.on)for(const m of MEALS){
    const at=r[m.toLowerCase()];if(!at)continue;const[a,b]=at.split(':').map(Number),am=a*60+b,key=t+m;
    if(mins>=am&&mins<am+60&&!fired[key]){fired[key]=1;ch=true;if(!dayEntries(t).some(e=>e.meal===m))notify('Fuelbook',`Time to log your ${m.toLowerCase()} 🍽️`)}
  }
  if(r.water){const h=now.getHours();if(h>=10&&h<=20&&h%2===0&&now.getMinutes()<30){const key=t+'w'+h;if(!fired[key]){fired[key]=1;ch=true;const left=waterTarget()-waterTotal(t);if(left>0)notify('Fuelbook',`💧 Water break – ${litres(left)} L to go today`)}}}
  if(ch){for(const k of Object.keys(fired))if(!k.startsWith(t))delete fired[k];firedSet(fired)}
  void hm;
}
function startReminders(){clearInterval(remTimer);remTimer=setInterval(checkReminders,30000);setTimeout(checkReminders,3000)}

/* ================= BACKUP ================= */
function doExport(){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));
  a.download='fuelbook-backup-'+todayS()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  S.prefs.lastExport=Date.now();save();toast('Backup saved to your Downloads');render();
}
function mergeData(d){
  const n=normalize(d);
  for(const [day_,es] of Object.entries(n.log)){const cur=S.log[day_]||[],ids=new Set(cur.map(e=>e.id));S.log[day_]=cur.concat(es.filter(e=>!ids.has(e.id)))}
  for(const k of ['custom','meals']){const ids=new Set(S[k].map(x=>x.id));S[k]=S[k].concat(n[k].filter(x=>!ids.has(x.id)))}
  for(const [pd,es] of Object.entries(n.plan)){const cur=S.plan[pd]||[],ids=new Set(cur.map(e=>e.id));S.plan[pd]=cur.concat(es.filter(e=>!ids.has(e.id)))}
  for(const [d_,w] of Object.entries(n.weights))if(!(d_ in S.weights))S.weights[d_]=w;
  for(const [d_,w] of Object.entries(n.water))if(!(S.water[d_]||[]).length)S.water[d_]=w;
  if(!(+S.profile.weight>0))S.profile=n.profile;
}

/* ================= WEEKLY MEAL PLANNER ================= */
function weekStartOf(s){const d=parseD(s);return shift(s,-((d.getDay()+6)%7))}      // weeks run Monday to Sunday
let planWeek=weekStartOf(todayS()),planOpen=new Set();
const planEntries=d=>S.plan[d]||[];
const weekDays=()=>Array.from({length:7},(_,i)=>shift(planWeek,i));
const dayLabel=d=>parseD(d).toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});
const mkOpt=(name,items)=>({name,items:items.filter(([n])=>BYNAME[n]).map(([n,g])=>{const f=BYNAME[n];return{name:f.name,k:f.k,p:f.p,c:f.c,f:f.f,cat:f.cat,g}})});
const thaliOpt=n=>{const t=THALIS.find(x=>x.name===n);return t?{name:t.name,items:t.items.map(i=>({...i}))}:null};
const SALAD='Salad (cucumber, tomato, onion)',ROTI='Roti / chapati (no oil)',CURD='Curd / dahi (whole milk)';
const PLAN_OPTS={
  Breakfast:[
    ...['Idli-sambar breakfast','Poha + chai','Aloo paratha + curd','Egg breakfast','Oats, nuts & milk bowl','Masala dosa breakfast'].map(thaliOpt).filter(Boolean),
    ...[['Moong chilla + curd',[['Moong dal chilla',160],[CURD,150]]],
        ['Pesarattu + sambar',[['Pesarattu (green moong dosa)',180],['Sambar',150],['Coconut chutney',20]]],
        ['Paneer bhurji + toast',[['Paneer bhurji',120],['Bread, brown / whole wheat',60],[SALAD,80]]],
        ['Egg bhurji + toast',[['Egg bhurji',130],['Bread, brown / whole wheat',60],['Masala chai (milk + sugar)',150]]],
        ['Greek yogurt oats bowl',[['Greek yogurt (plain)',150],['Oats (dry, rolled)',40],['Almonds',10],['Banana',100]]]].map(([n,i])=>mkOpt(n,i))],
  Lunch:[
    ...['North Indian veg thali','Dal-chawal + sabzi','Rajma-chawal','Chicken curry meal','Paneer meal','South Indian meals'].map(thaliOpt).filter(Boolean),
    ...[['Chole + roti + raita',[['Chole (chana masala)',160],[ROTI,80],['Raita',100],[SALAD,80]]],
        ['Dal + paneer + roti',[['Dal tadka',150],['Matar paneer',150],[ROTI,80],[SALAD,80]]],
        ['Tofu + dal + roti',[['Tofu',150],['Dal tadka',150],[ROTI,80],['Mixed veg curry',100]]],
        ['Rajma + roti + raita',[['Rajma curry',180],[ROTI,80],['Raita',100]]],
        ['Egg curry meal',[['Egg curry',200],[ROTI,80],['White rice (cooked)',100],[SALAD,80]]],
        ['Fish curry meal',[['Fish curry',180],['White rice (cooked)',150],['Beans poriyal',100]]],
        ['Grilled chicken plate',[['Chicken breast (cooked)',150],['Brown rice (cooked)',120],['Mixed veg curry',150]]]].map(([n,i])=>mkOpt(n,i))],
  Dinner:[
    ...['Light khichdi dinner','Paneer meal','Dal-chawal + sabzi','Chicken curry meal','South Indian meals','North Indian veg thali'].map(thaliOpt).filter(Boolean),
    ...[['Dal + paneer + roti',[['Dal tadka',150],['Matar paneer',150],[ROTI,80],[SALAD,80]]],
        ['Tofu + dal + roti',[['Tofu',150],['Dal tadka',150],[ROTI,80],['Mixed veg curry',100]]],
        ['Chole + roti + raita',[['Chole (chana masala)',160],[ROTI,80],['Raita',100],[SALAD,80]]],
        ['Egg curry meal',[['Egg curry',200],[ROTI,80],['White rice (cooked)',100],[SALAD,80]]],
        ['Fish curry meal',[['Fish curry',180],['White rice (cooked)',150],['Beans poriyal',100]]],
        ['Grilled chicken plate',[['Chicken breast (cooked)',150],['Brown rice (cooked)',120],['Mixed veg curry',150]]]].map(([n,i])=>mkOpt(n,i))],
  Snacks:[['Apple + almonds',[['Apple',180],['Almonds',10]]],['Banana + peanuts',[['Banana',100],['Peanuts (roasted)',20]]],['Roasted chana + chaas',[['Roasted chana',30],['Buttermilk / chaas',200]]],
    ['Makhana + chai',[['Makhana (fox nuts, plain)',30],['Masala chai (milk + sugar)',150]]],['Curd + guava',[[CURD,100],['Guava (amrood)',100]]],
    ['Sprouts + cucumber',[['Moong sprouts',100],['Cucumber',100]]],['Eggs + orange',[['Egg, boiled',100],['Orange / mosambi',130]]],
    ['Greek yogurt + almonds',[['Greek yogurt (plain)',150],['Almonds',10]]],['Paneer cubes + cucumber',[['Paneer (raw, full-fat)',60],['Cucumber',100]]],
    ['Peanuts + buttermilk',[['Peanuts (roasted)',25],['Buttermilk / chaas',200]]]].map(([n,i])=>mkOpt(n,i))
};
/* Protein boosters, tried in this order when a planned day would fall short of the protein target: [meal, food, grams].
   Foods your Egg / Non-veg switches exclude are skipped automatically, so vegetarians get yogurt, tofu, paneer, sprouts and whey. */
const BOOST=[['Dinner','Chicken breast (cooked)',100],['Breakfast','Egg, boiled',100],['Snacks','Greek yogurt (plain)',150],['Dinner','Tofu',100],
  ['Lunch','Paneer (raw, full-fat)',50],['Snacks','Moong sprouts',100],['Snacks','Whey protein powder',30]];
/* Keep a preset only if enough of it survives the Egg / Non-veg switches (so "Egg breakfast" disappears for vegetarians). */
function adaptOpt(o){const kept=o.items.filter(dietOk);return kept.length&&sum(kept).k>=0.7*sum(o.items).k?{name:o.name,items:kept}:null}
/* Builds one day: picks a preset per meal (favouring protein-rich ones, rotating for variety), adds protein boosters
   if the day would still miss the protein target, then scales the preset portions so the day lands on the calorie target. */
function buildDay(idx){
  const off={Breakfast:0,Lunch:1,Snacks:2,Dinner:3},wk=Math.floor(parseD(planWeek).getTime()/(7*864e5)),picks=[];
  const T=calcTargets(),target=T?T.kcal:2000,pTarget=T?T.p:target*0.2/4;
  const dens=o=>{const s=sum(o.items);return s.k?s.p/s.k:0};
  for(const m of MEALS){
    let opts=PLAN_OPTS[m].map(adaptOpt).filter(Boolean);
    if(!S.prefs.show.veg){const nv=opts.filter(o=>o.items.some(i=>foodType(i)!=='veg'));if(nv.length)opts=nv}
    if(!opts.length)continue;
    opts.sort((a,b)=>dens(b)-dens(a));
    const pool=opts.slice(0,Math.max(3,Math.ceil(opts.length*0.6)));          // best 60% by protein per calorie, rotated across days
    picks.push({m,o:pool[(idx+off[m]+wk)%pool.length]});
  }
  const base=picks.flatMap(x=>x.o.items.map(i=>({...i,meal:x.m}))),bs=sum(base),B=[];
  const ev=bo=>{const f=bs.k?Math.min(1.4,Math.max(0.6,(target-sum(bo).k)/bs.k)):1;return{f,p:bs.p*f+sum(bo).p}};
  for(const[m,n,g]of BOOST){
    if(B.length>=4||ev(B).p>=0.92*pTarget)break;
    const food=BYNAME[n];
    if(!food||!dietOk(food)||!picks.some(x=>x.m===m))continue;
    if(base.some(i=>i.name===n)||B.some(i=>i.name===n))continue;               // no repeats of a food already in the day
    B.push({name:food.name,k:food.k,p:food.p,c:food.c,f:food.f,cat:food.cat,g,meal:m});
  }
  const{f}=ev(B),out=[];
  for(const it of base)out.push({...it,id:newId(),g:Math.max(5,Math.round(it.g*f/5)*5)});
  for(const it of B)out.push({...it,id:newId()});
  return out;
}
function renderPlan(){
  const T=calcTargets(),days=weekDays(),t=todayS(),thisWeek=planWeek===weekStartOf(t);
  if(!planOpen.size)planOpen.add(days.includes(t)?t:days[0]);
  const planned=days.filter(d=>planEntries(d).length),aK=avg(planned.map(d=>sum(planEntries(d)).k)),aP=avg(planned.map(d=>sum(planEntries(d)).p));
  const rng=parseD(days[0]).toLocaleDateString('en-IN',{day:'numeric',month:'short'})+' – '+parseD(days[6]).toLocaleDateString('en-IN',{day:'numeric',month:'short'});
  let h=`<div class="datebar"><button data-act="pprev" aria-label="Previous week">‹</button><div><b>${thisWeek?'This week':'Week of '+rng}</b><small>${thisWeek?rng+' · ':''}${planned.length}/7 days planned</small></div>${thisWeek?'':'<button class="link" data-act="pthis">This week</button>'}<button data-act="pnext" aria-label="Next week">›</button></div>`;
  h+=`<div class="card"><div class="dz"><button class="pri" data-act="pweek">✨ Auto-plan week</button><button data-act="pshop">🛒 Shopping list</button></div>
  ${planned.length?`<div class="kv" style="margin-top:10px"><span>Average planned day</span><b>${r0(aK)} kcal${T?` <small>/ ${T.kcal}</small>`:''}</b><span>Average protein</span><b>${r0(aP)} g${T?` <small>/ ${T.p}</small>`:''}</b></div>`:'<div class="mut" style="font-size:13px;margin-top:8px">Nothing planned yet. Tap <b>Auto-plan week</b> for a balanced week sized to your calorie target, or open a day and add meals yourself.'+(dietIsAll()?'':` Plans follow your food filter: <b>${esc(dietLabel())}</b>.`)+'</div>'}
  <div class="dz" style="margin-top:10px"><button data-act="pcopy">⧉ Copy to next week</button>${planned.length?'<button class="red" data-act="pclearweek">Clear week</button>':''}</div></div>`;
  for(const d of days){
    const es=planEntries(d),s=sum(es),open=planOpen.has(d),isT=d===t;
    const col=!T||!es.length?'':s.k>T.kcal*1.1?'bad':s.k<T.kcal*0.85?'warn':'ok';
    const rr=T&&es.length?s.k/T.kcal:0,rc=rr>1.1?'var(--bad)':rr>=0.85?'var(--ok)':'var(--acc)',RC=2*Math.PI*13;
    const tiny=`<svg viewBox="0 0 34 34" width="30" height="30" aria-hidden="true" style="flex:none"><circle cx="17" cy="17" r="13" class="track" style="stroke-width:5"/><circle cx="17" cy="17" r="13" class="arc" style="stroke-width:5;stroke:${rc};stroke-dasharray:${RC};stroke-dashoffset:${RC}" data-off="${RC*(1-Math.min(1,rr))}" transform="rotate(-90 17 17)"/></svg>`;
    h+=`<div class="card"><button class="dayhead" data-act="pday" data-d="${d}" aria-expanded="${open}"><span style="display:flex;align-items:center;gap:10px">${tiny}<span><b>${dayLabel(d)}</b>${isT?' <small class="ok">today</small>':''}</span></span><span class="${col}"><b>${es.length?r0(s.k):'—'}</b> <small>kcal${T&&es.length?' / '+T.kcal:''} ${open?'▾':'▸'}</small></span></button>`;
    if(open){
      if(es.length)h+=`<div class="mut" style="font-size:12px;margin-top:2px">Protein <b class="${T&&s.p>=T.p*0.9?'ok':T?'warn':''}">${r0(s.p)}</b>${T?' / '+T.p:''} g · Carbs ${r0(s.c)} g · Fat ${r0(s.f)} g</div>`;
      for(const m of MEALS){
        const me=es.filter(e=>e.meal===m);
        h+=`<div class="mealh" style="margin-top:10px"><b style="font-size:14px">${m} <small>${me.length?r0(sum(me).k)+' kcal':''}</small></b><button data-act="padd" data-d="${d}" data-m="${m}">+ Add</button></div>`;
        h+=me.length?me.map(e=>{const x=e.g/100;return `<div class="row ${e.logged?'done':''}"><div class="rn"><b>${esc(e.name)}</b><small>${e.q?'quick add':r0(e.g)+' g'} · P ${r0(e.p*x)} · C ${r0(e.c*x)}${e.logged?' · ✓ logged':''}</small></div><div class="rk">${r0(e.k*x)}<small>kcal</small></div><button data-act="pedit" data-d="${d}" data-id="${e.id}" aria-label="Edit">✎</button><button data-act="pdel" data-d="${d}" data-id="${e.id}" aria-label="Remove">✕</button></div>`}).join(''):'<div class="empty">Nothing planned</div>';
      }
      h+=`<div class="pday-actions"><button class="linkbtn" data-act="pauto" data-d="${d}">✨ Auto-fill day</button>${es.some(e=>!e.logged)?`<button class="linkbtn" data-act="plog" data-d="${d}">✓ Log whole day</button>`:''}${es.length?`<button class="linkbtn" data-act="pclear" data-d="${d}" style="color:var(--bad)">Clear day</button>`:''}</div>`;
    }
    h+=`</div>`;
  }
  $('#tab-plan').innerHTML=h;
}
function logPlanned(date,meal){
  if(date>todayS()){toast('You can log this once the day arrives');return}
  const src=planEntries(date).filter(e=>!e.logged&&(!meal||e.meal===meal));
  if(!src.length){toast('Nothing left to log');return}
  const L=(S.log[date]=S.log[date]||[]);
  for(const e of src){const{id,logged,...rest}=e;L.push({...rest,id:newId()});e.logged=true}
  save();toast(`Logged ${src.length} item${src.length>1?'s':''} to ${date===todayS()?'today':dayLabel(date)}`);render();
}
function autoFillDay(d,quiet){
  const idx=weekDays().indexOf(d);
  if(!quiet&&planEntries(d).length&&!confirm(`Replace the plan for ${dayLabel(d)} with an auto-generated one?`))return;
  const day_=buildDay(Math.max(0,idx));
  if(!day_.length){if(!quiet)toast('No meals match your food filter – adjust it in Food preferences');return}
  S.plan[d]=day_;save();if(!quiet)render();
}
function autoPlanWeek(){
  const days=weekDays();
  if(days.some(d=>planEntries(d).length)&&!confirm('Replace this week\'s plan with an auto-generated one?'))return;
  days.forEach(d=>autoFillDay(d,true));save();planOpen=new Set([days.includes(todayS())?todayS():days[0]]);
  const T=calcTargets();toast(T?`Week planned around ${T.kcal} kcal a day`:'Week planned around 2000 kcal a day – set your target in your profile for a personal plan');render();
}
function copyWeek(){
  const next=shift(planWeek,7),days=weekDays();
  if(!days.some(d=>planEntries(d).length)){toast('Nothing planned this week to copy');return}
  if(weekDays().some((_,i)=>planEntries(shift(next,i)).length)&&!confirm('Next week already has a plan. Replace it with this week\'s?'))return;
  days.forEach((d,i)=>{S.plan[shift(next,i)]=planEntries(d).map(({id,logged,...rest})=>({...rest,id:newId()}))});
  save();planWeek=next;planOpen=new Set();toast('Copied to next week');render();
}
const fmtG=g=>g>=1000?(g/1000).toFixed(2).replace(/\.?0+$/,'')+' kg':r0(g)+' g';
function shopData(){
  const m={};
  for(const d of weekDays())for(const e of planEntries(d)){if(e.q)continue;const x=m[e.name]||(m[e.name]={name:e.name,g:0,cat:e.cat});x.g+=e.g}
  const groups={};for(const x of Object.values(m)){const c=CATS[x.cat]&&x.cat!=='all'?x.cat:'other';(groups[c]=groups[c]||[]).push(x)}
  const order=Object.keys(CATS);
  return Object.entries(groups).sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0])).map(([c,items])=>({label:CATS[c],items:items.sort((a,b)=>a.name.localeCompare(b.name))}));
}
function shopText(){
  const rng=parseD(planWeek).toLocaleDateString('en-IN',{day:'numeric',month:'short'});
  return `Shopping list – week of ${rng}\n`+shopData().map(g=>`\n${g.label}\n`+g.items.map(i=>`• ${i.name} – ${fmtG(i.g)}`).join('\n')).join('\n')+'\n\n(quantities are as eaten – cooked weight for rice, dal and curries)';
}
function openShop(){
  const g=shopData();
  $('#shoplist').innerHTML=g.length?g.map(x=>`<div class="shopcat">${esc(x.label)}</div>`+x.items.map(i=>`<div class="shoprow"><span>${esc(i.name)}</span><b>${fmtG(i.g)}</b></div>`).join('')).join('')+`<div class="foot" style="margin:10px 0 0">Quantities are as eaten – cooked weights for rice, dal and curries, so buy less raw dal and rice than shown. Foods are listed for the week you're viewing.</div>`:'<div class="empty">Plan some meals first – the shopping list is built from this week\'s plan.</div>';
  $('#shopshare').hidden=!navigator.share||!g.length;
  $('#sdlg').showModal();
}
function copyText(text){
  const fallback=()=>{const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(e){}ta.remove();toast(ok?'List copied':'Could not copy – select the text instead')};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(()=>toast('List copied'),fallback);else fallback();
}

/* ================= THEME (device setting: light / dark / auto) ================= */
const THEMEKEY='fuelbook-theme',THEMES={light:'☀️ Light',dark:'🌙 Dark',auto:'📱 Auto'};
const getTheme=()=>{const t=lsGet(THEMEKEY);return t==='light'||t==='dark'?t:'auto'};
function applyTheme(){
  const t=getTheme(),r=document.documentElement,dark=t==='dark'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);
  if(t==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);
  r.style.colorScheme=dark?'dark':'light';
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=dark?'#161412':'#faf7f2';
}
function setTheme(t){lsSet(THEMEKEY,t);applyTheme();render();toast('Theme: '+THEMES[t].replace(/^\S+\s/,''))}
applyTheme();
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(getTheme()==='auto')applyTheme()});

/* ================= FIRST-RUN SETUP WIZARD ================= */
const WIZ_STEPS=['welcome','about','body','activity','goal','food','reveal'];
let wizStep=0,wizPick={sex:false};
const needsOnboarding=()=>{const p=S.profile;return !S.prefs.onboarded&&!(+p.age>0&&+p.height>0&&+p.weight>0)};
function openWiz(){wizStep=0;wizPick={sex:false};$('#wiz').hidden=false;document.body.classList.add('noscroll');renderWiz()}
function closeWiz(){
  const w=+S.profile.weight;if(w>20)S.weights[todayS()]=w;
  S.prefs.onboarded=true;save();$('#wiz').hidden=true;document.body.classList.remove('noscroll');day=todayS();show('today');
}
function wizValid(step){
  const p=S.profile;
  if(step==='about')return wizPick.sex&&+p.age>=10&&+p.age<=100;
  if(step==='body')return +p.height>=100&&+p.height<=230&&+p.weight>=25&&+p.weight<=300;
  return true;
}
const wizChoice=(act,val,on,icon,title,sub)=>`<button class="choice ${on?'on':''}" data-act="${act}" data-v="${val}" aria-pressed="${on}"><span class="ci" aria-hidden="true">${icon}</span><span>${title}${sub?`<small>${sub}</small>`:''}</span></button>`;
function updateWizNext(){
  const b=$('#wz-next');if(b)b.disabled=!wizValid(WIZ_STEPS[wizStep]);
  const hint=$('#wz-hint'),p=S.profile;
  if(hint&&+p.height>=100&&+p.weight>=25){const h=p.height/100,bmi=p.weight/(h*h);hint.textContent=`BMI ${r1(bmi)} · healthy range for you: ${r1(18.5*h*h)}–${r1(22.9*h*h)} kg`}
  else if(hint)hint.textContent='';
}
function renderWiz(){
  const step=WIZ_STEPS[wizStep],p=S.profile,pr=S.prefs,last=wizStep===WIZ_STEPS.length-1,nm=firstName();
  let body='';
  if(step==='welcome')body=`<svg class="wlogo" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="fl2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e0431f"/><stop offset=".55" stop-color="#f29a2e"/><stop offset="1" stop-color="#ffd24a"/></linearGradient></defs><path d="M16 2c1 5 8 8.5 8 16.5A8 8 0 0 1 8 18.5c0-3 1.5-5 3-6.5.3 2.2 1.2 3.5 2.5 4C13 11 14 6 16 2z" fill="url(#fl2)"/><path d="M16 16c.6 2.5 3.5 3.8 3.5 6.8a3.5 3.5 0 0 1-7 0c0-1.8 1-2.8 1.8-3.6.2 1 .6 1.6 1.2 1.9.1-2 .2-3.5.5-5.1z" fill="#fff" fill-opacity=".85"/></svg>
    <h2>Welcome to Fuelbook</h2><p class="sub">Answer a few quick questions and we'll work out your daily calories, protein and water – built around Indian food. Takes about a minute.</p>
    ${ACC?'':`<label>What should we call you? (optional)<input id="wz-name" value="${esc(p.name||'')}" maxlength="30" placeholder="First name" autocomplete="given-name"></label>`}`;
  else if(step==='about')body=`<h2>Tell us about you</h2><p class="sub">We use this to estimate how much energy your body needs each day.</p>
    <div class="choices two">${wizChoice('wsex','f',wizPick.sex&&p.sex==='f','👩','Female')}${wizChoice('wsex','m',wizPick.sex&&p.sex==='m','👨','Male')}</div>
    <div class="bigfield" style="margin-top:16px"><label>Your age<input id="wz-age" class="big-in" type="number" inputmode="numeric" min="10" max="100" value="${esc(p.age)}" placeholder="28"></label><em>years</em></div>`;
  else if(step==='body')body=`<h2>Your height &amp; weight</h2><p class="sub">Today's numbers are fine – you can update them any time.</p>
    <div class="bigfield"><label>Height<input id="wz-height" class="big-in" type="number" inputmode="decimal" min="100" max="230" value="${esc(p.height)}" placeholder="165"></label><em>cm</em></div>
    <div class="bigfield"><label>Weight<input id="wz-weight" class="big-in" type="number" inputmode="decimal" step="0.1" min="25" max="300" value="${esc(p.weight)}" placeholder="65"></label><em>kg</em></div>
    <p class="sub" id="wz-hint" style="font-size:13px;margin:0"></p>`;
  else if(step==='activity')body=`<h2>How active are you?</h2><p class="sub">Think about a typical week.</p><div class="choices">${[['🪑','Mostly sitting','Desk job, little exercise',1.2],['🚶','Lightly active','Exercise 1–3 days a week',1.375],['🏃','Moderately active','Exercise 3–5 days a week',1.55],['🏋️','Very active','Exercise 6–7 days a week',1.725]].map(([i,t,s,v])=>wizChoice('wact',v,+p.act===v,i,t,s)).join('')}</div>`;
  else if(step==='goal')body=`<h2>What's your goal?</h2><p class="sub">Slow and steady is easier to keep up.</p><div class="choices">${[['🔥','Lose 0.5 kg a week','Faster – needs more discipline',-550],['🌿','Lose 0.25 kg a week','Gentle and sustainable',-275],['⚖️','Maintain my weight','Keep things as they are',0],['🌱','Gain 0.25 kg a week','Lean and steady',275],['💪','Gain 0.5 kg a week','Faster muscle and weight gain',550]].map(([i,t,s,v])=>wizChoice('wgoal',v,+p.adj===v,i,t,s)).join('')}</div>`;
  else if(step==='food'){
    const sw=(id,dot,title,sub,on)=>`<label class="sw"><span>${dot} <b>${title}</b><small>${sub}</small></span><input id="${id}" type="checkbox" role="switch" ${on?'checked':''}></label>`;
    body=`<h2>What do you eat?</h2><p class="sub">We'll only show and suggest what you switch on. Change it any time.</p><div class="card" style="padding:4px 16px">${sw('wz-veg','🟢','Veg','Dal, roti, rice, sabzi, paneer, fruit',pr.show.veg)}${sw('wz-egg','🟡','Eggs','Boiled egg, omelette, bhurji',pr.show.egg)}${sw('wz-nonveg','🔴','Non-veg','Chicken, fish, mutton, prawns',pr.show.nonveg)}</div>`;
  }else{
    const T=calcTargets();
    body=T?`<div class="reveal"><h2>Your plan is ready${nm?', '+esc(nm):''} 🎉</h2><p class="sub">Here's what we recommend each day to reach your goal.</p>
      <svg viewBox="0 0 160 160" role="img" aria-label="Your daily targets">${gradDefs('w')}${arc(80,80,70,12,1,'g-w-cal')}${arc(80,80,53,12,1,'g-w-pro')}${arc(80,80,36,12,1,'g-w-wat')}<text x="80" y="82" class="rbig" id="wz-big" text-anchor="middle" style="font-size:30px">0</text><text x="80" y="97" class="rsm" text-anchor="middle" style="font-size:8px">KCAL / DAY</text></svg>
      <div class="rchips"><span class="p">💪 ${T.p} g protein</span><span class="c">🌾 ${T.c} g carbs</span><span class="f">🥑 ${T.f} g fat</span><span class="w">💧 ${litres(waterTarget())} L water</span></div>
      <p class="sub" style="font-size:12.5px;margin:0">Estimated with the Mifflin-St Jeor equation – a general guide, not medical advice. Fine-tune anything in your profile.</p></div>`
      :`<div class="reveal"><h2>All set 🎉</h2><p class="sub">Add your age, height and weight in your profile any time to get a personal daily target.</p></div>`;
  }
  const label=step==='welcome'?"Let's start":last?'Start tracking':'Continue';
  $('#wiz').innerHTML=`<div class="inner"><div class="wtopbar">${wizStep>0?'<button data-act="wback" aria-label="Back">‹ Back</button>':'<span style="width:58px"></span>'}<div class="wprog" role="progressbar" aria-valuemin="0" aria-valuemax="${WIZ_STEPS.length-1}" aria-valuenow="${wizStep}"><i style="width:${(wizStep+1)/WIZ_STEPS.length*100}%"></i></div>${last?'<span style="width:58px"></span>':'<button data-act="wskip">Skip</button>'}</div>
    <div class="wbody" id="wbody">${body}</div><div class="wnext"><button class="pri" id="wz-next" data-act="wnext">${label}</button></div></div>`;
  updateWizNext();
  if(step==='reveal'){
    animateRings();const T=calcTargets(),el=$('#wz-big');
    if(T&&el){if(matchMedia('(prefers-reduced-motion: reduce)').matches)el.textContent=T.kcal;else{const t0=performance.now();const tick=n=>{const k=Math.min(1,(n-t0)/1000);el.textContent=r0(T.kcal*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}}
    if(T&&!matchMedia('(prefers-reduced-motion: reduce)').matches)setTimeout(confetti,500);
  }
}

/* ================= ACCOUNTS & ACCOUNT MENU ================= */
/* Accounts are local to this device: they separate people's logs and lock an account with a password.
   There is no server, so there is no cloud sync and no password recovery. */
let profSec='profile';
const fbHash=(pw,salt)=>{let h=2166136261;for(const ch of salt+'|'+pw){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return 'f'+(h>>>0).toString(16)};
async function pbHash(pw,salt){
  const enc=new TextEncoder(),k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:150000,hash:'SHA-256'},k,256);
  return 'p'+[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
async function makeHash(pw,salt){try{if(window.crypto&&crypto.subtle)return await pbHash(pw,salt)}catch(e){}return fbHash(pw,salt)}
async function checkHash(pw,acc){if(acc.hash[0]==='f')return fbHash(pw,acc.salt)===acc.hash;try{return (await pbHash(pw,acc.salt))===acc.hash}catch(e){return false}}
const initials=n=>(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?';
const SHORTGOAL={'-550':'−0.5 kg/wk','-275':'−0.25 kg/wk','0':'Maintain','275':'+0.25 kg/wk','550':'+0.5 kg/wk'};
function renderAvatar(){const b=$('#avbtn');if(ACC){b.textContent=initials(ACC.name);b.classList.add('in')}else{b.textContent='👤';b.classList.remove('in')}}
function renderMenu(){
  const T=calcTargets(),p=S.profile,w=+p.weight;
  const stats=[T?`🎯 ${T.kcal} kcal/day`:'',w>0?`⚖️ ${w} kg`:'',T?(SHORTGOAL[String(+p.adj)]||''):'',dietIsAll()?'':dietLabel()].filter(Boolean);
  $('#menu').innerHTML=`<div class="mhead"><span class="avatar ${ACC?'in':''}">${ACC?esc(initials(ACC.name)):'👤'}</span><div><b>${esc(ACC?ACC.name:'Guest')}</b><small class="mut">${ACC?esc(ACC.email||'Signed in on this device'):'Not signed in – data stays on this device'}</small></div></div>
  ${stats.length?`<div class="mstats">${stats.map(s=>`<span>${esc(s)}</span>`).join('')}</div>`:''}
  <div class="msep"></div>
  <button class="mitem" data-act="goto" data-s="profile">👤 My profile &amp; target</button>
  <button class="mitem" data-act="goto" data-s="prefs">🍽️ Food preferences <small>${esc(dietLabel())}</small></button>
  <button class="mitem" data-act="goto" data-s="reminders">🔔 Reminders <small>${S.prefs.rem.on?'On':'Off'}</small></button>
  <button class="mitem" data-act="goto" data-s="data">💾 Backup &amp; data</button>
  <button class="mitem" data-act="themecycle">🌓 Theme <small>${THEMES[getTheme()].replace(/^\S+\s/,'')}</small></button>
  ${installEvt?'<button class="mitem" data-act="install">📲 Install app</button>':''}
  <div class="msep"></div>
  ${ACC?'<button class="mitem" data-act="aopen">🔁 Switch account</button><button class="mitem out" data-act="logout">⎋ Log out</button>':'<button class="mitem" data-act="aopen">🔑 Sign in / Create account</button>'}`;
}
function toggleMenu(open){
  const m=$('#menu');if(open)renderMenu();
  m.hidden=!open;$('#avbtn').setAttribute('aria-expanded',String(!!open));
}
function setAuthMode(m){
  $$('#adlg .seg button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));
  $('#a-in').hidden=m!=='in';$('#a-up').hidden=m!=='up';
}
function openAuth(mode){
  $('#ain-acc').innerHTML=accounts.map(a=>`<option value="${esc(a.id)}" ${ACC&&ACC.id===a.id?'selected':''}>${esc(a.name)}${a.email?' – '+esc(a.email):''}</option>`).join('');
  $('#ain-pw').value='';
  setAuthMode(accounts.length&&mode!=='up'?'in':'up');
  $('#aup-bring').checked=!ACC;                                   // bringing data is the natural default when coming from guest
  $('#adlg').showModal();
}
function switchTo(acc,remember){
  ssDel(SESSKEY);lsDel(SESSKEY);
  if(acc){if(remember)lsSet(SESSKEY,acc.id);else ssSet(SESSKEY,acc.id)}
  ACC=acc;loadData();day=todayS();sel=null;
  renderAvatar();toggleMenu(false);profSec='profile';show('today');
  if(needsOnboarding())openWiz();
}
async function doSignin(){
  const acc=accounts.find(a=>a.id===$('#ain-acc').value);
  if(!acc){toast('Create an account first');return}
  if(!(await checkHash($('#ain-pw').value,acc))){toast('Wrong password');return}
  $('#adlg').close();switchTo(acc,$('#ain-keep').checked);toast(`Welcome back, ${acc.name}`);
}
async function doSignup(){
  const name=$('#aup-name').value.trim(),email=$('#aup-email').value.trim(),pw=$('#aup-pw').value;
  if(!name){toast('Enter your name');return}
  if(pw.length<4){toast('Password needs at least 4 characters');return}
  if(pw!==$('#aup-pw2').value){toast('Passwords do not match');return}
  if(accounts.some(a=>a.name.toLowerCase()===name.toLowerCase()||(email&&a.email&&a.email.toLowerCase()===email.toLowerCase()))){toast('An account with that name or email already exists on this device');return}
  const salt=newId(),acc={id:newId(),name:name.slice(0,40),email,salt,hash:await makeHash(pw,salt),created:Date.now()};
  accounts.push(acc);saveAccounts();
  lsSet(KEY+':'+acc.id,JSON.stringify($('#aup-bring').checked?S:fresh()));
  ['aup-name','aup-email','aup-pw','aup-pw2'].forEach(i=>$('#'+i).value='');
  $('#adlg').close();switchTo(acc,$('#aup-keep').checked);toast(`Welcome, ${acc.name}!`);
}

/* ================= events ================= */
function show(t){tab=t;planCtx=null;for(const n of['today','plan','history','profile'])$('#tab-'+n).hidden=n!==t;$$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));render();scrollTo(0,0)}
function renderChip(){const n=streakCount(),c=$('#chip');c.hidden=n<1;c.textContent='🔥 '+n}
function render(){if(tab==='today')renderToday();else if(tab==='plan')renderPlan();else if(tab==='history')renderHistory();else renderProfile();renderChip();animateRings()}
const H={
  tab:b=>show(b.dataset.t),
  prev:()=>{day=shift(day,-1);render()},
  next:()=>{if(day<todayS()){day=shift(day,1);render()}},
  today:()=>{day=todayS();render()},
  add:b=>openAdd(b.dataset.m),
  del:b=>{S.log[day]=dayEntries(day).filter(e=>e.id!==b.dataset.id);save();render()},
  edit:b=>{const e=dayEntries(day).find(x=>x.id===b.dataset.id);if(!e)return;
    if(e.q){const v=prompt(`Calories for “${e.name}”:`,r0(e.k));if(v===null)return;const n=parseFloat(v);if(n>=0){const r=n/(e.k||1);e.k=n;e.p*=r;e.c*=r;e.f*=r;save();render()}return}
    const v=prompt(`New quantity in grams for “${e.name}”:`,e.g);if(v===null)return;const n=parseFloat(v);if(n>0){e.g=n;save();render()}},
  sug:b=>{const s=SUG[+b.dataset.i];if(s&&addEntry(s.f,s.g,guessMeal())){toast('Added '+s.f.name);render()}},
  copyy:b=>{const m=b.dataset.m,ym=dayEntries(shift(day,-1)).filter(e=>e.meal===m);addItems(ym.map(({id,meal,...rest})=>rest),m);toast(`Copied ${ym.length} item${ym.length>1?'s':''} from yesterday`);render()},
  savemeal:b=>{const m=b.dataset.m,me=dayEntries(day).filter(e=>e.meal===m);const name=prompt('Name this meal (e.g. "My usual breakfast"):',`My ${m.toLowerCase()}`);if(!name)return;
    S.meals.push({id:newId(),name:name.trim(),items:me.map(({id,meal,...rest})=>rest)});save();toast('Saved – find it under 🍱 Meals')},
  mode:b=>setMode(b.dataset.m),
  cat:b=>{catF=b.dataset.c;renderChips();renderResults()},
  pick:b=>{sel=allFoods().find(f=>f.id===b.dataset.id);renderSel();renderResults();$('#sel').scrollIntoView({block:'nearest'})},
  rpick:b=>{const r=RECENTS[+b.dataset.i];if(!r)return;sel=entryFood(r.e);renderSel(r.e.g);$('#sel').scrollIntoView({block:'nearest'})},
  radd:b=>{const r=RECENTS[+b.dataset.i];if(!r)return;const{id,meal,...rest}=r.e;addItems([rest],addMeal);toast(`Added ${r.e.name} (${r.e.g} g)`);render();renderResults()},
  addgo:()=>{if(addEntry(sel,+$('#g').value,$('#mealsel').value)){toast('Added '+sel.name);$('#dlg').close();render()}},
  addmore:()=>{if(addEntry(sel,+$('#g').value,$('#mealsel').value)){addMeal=$('#mealsel').value;toast('Added '+sel.name+' – add the next item');sel=null;renderSel();$('#q').value='';renderResults();$('#q').focus();render()}},
  mealadd:b=>{const m=(b.dataset.src==='u'?S.meals:THALIS)[+b.dataset.i];if(!m)return;addItems(m.items,addMeal);toast(`Added ${m.name}`);$('#dlg').close();render()},
  mealdel:b=>{const m=S.meals[+b.dataset.i];if(m&&confirm(`Delete saved meal “${m.name}”?`)){S.meals.splice(+b.dataset.i,1);save();renderMealsPane()}},
  tparse:()=>parseText(),
  tmic:()=>startMic(),
  tdel:b=>{PARSED.splice(+b.dataset.i,1);renderParsed()},
  tadd:()=>{const meal=$('#tmeal').value;let n=0;for(const p of PARSED)if(p.cands.length&&addEntry(p.cands[p.idx],p.g,meal))n++;if(!n){toast('Nothing to add');return}toast(`Added ${n} item${n>1?'s':''}`);PARSED=[];$('#dlg').close();render()},
  qadd:()=>{const k=parseFloat($('#qk').value);if(!(k>0)){toast('Enter the calories');return}
    const e={id:newId(),name:$('#qn').value.trim()||'Quick add',k,p:+$('#qp').value||0,c:+$('#qc').value||0,f:+$('#qf').value||0,cat:'quick',g:100,q:true,meal:addMeal};
    const La=tlog(),dd=tdate();(La[dd]=La[dd]||[]).push(e);save();['qn','qk','qp','qc','qf'].forEach(i=>$('#'+i).value='');toast(`Added ${r0(k)} kcal`);$('#dlg').close();render()},
  closedlg:()=>$('#dlg').close(),
  wnext:()=>{const s=WIZ_STEPS[wizStep];if(!wizValid(s))return;if(wizStep===WIZ_STEPS.length-1)closeWiz();else{wizStep++;renderWiz();$('#wiz').scrollTop=0}},
  wback:()=>{if(wizStep>0){wizStep--;renderWiz()}},
  wskip:()=>closeWiz(),
  wsex:b=>{S.profile.sex=b.dataset.v;wizPick.sex=true;save();renderWiz()},
  wact:b=>{S.profile.act=+b.dataset.v;save();renderWiz()},
  wgoal:b=>{S.profile.adj=+b.dataset.v;save();renderWiz()},
  fab:()=>{if(tab!=='today'||day!==todayS()){day=todayS();show('today')}openAdd(guessMeal())},
  wiz:()=>openWiz(),
  theme:b=>setTheme(b.dataset.v),
  themecycle:()=>{const o=['auto','light','dark'];setTheme(o[(o.indexOf(getTheme())+1)%3])},
  pprev:()=>{planWeek=shift(planWeek,-7);planOpen=new Set();render()},
  pnext:()=>{planWeek=shift(planWeek,7);planOpen=new Set();render()},
  pthis:()=>{planWeek=weekStartOf(todayS());planOpen=new Set();render()},
  pday:b=>{const d=b.dataset.d;if(planOpen.has(d))planOpen.delete(d);else planOpen.add(d);render()},
  padd:b=>openAdd(b.dataset.m,b.dataset.d),
  pdel:b=>{const d=b.dataset.d;S.plan[d]=planEntries(d).filter(e=>e.id!==b.dataset.id);save();render()},
  pedit:b=>{const e=planEntries(b.dataset.d).find(x=>x.id===b.dataset.id);if(!e)return;
    if(e.q){const v=prompt(`Calories for “${e.name}”:`,r0(e.k));if(v===null)return;const n=parseFloat(v);if(n>=0){const r=n/(e.k||1);e.k=n;e.p*=r;e.c*=r;e.f*=r;save();render()}return}
    const v=prompt(`Quantity in grams for “${e.name}”:`,e.g);if(v===null)return;const n=parseFloat(v);if(n>0){e.g=n;e.logged=false;save();render()}},
  plog:b=>logPlanned(b.dataset.d,b.dataset.m||null),
  pauto:b=>autoFillDay(b.dataset.d),
  pweek:()=>autoPlanWeek(),
  pclear:b=>{const d=b.dataset.d;if(confirm(`Clear the plan for ${dayLabel(d)}?`)){delete S.plan[d];save();render()}},
  pclearweek:()=>{if(confirm('Clear this whole week\'s plan?')){weekDays().forEach(d=>delete S.plan[d]);save();render()}},
  pcopy:()=>copyWeek(),
  pshop:()=>openShop(),
  shopclose:()=>$('#sdlg').close(),
  shopcopy:()=>copyText(shopText()),
  shopshare:()=>{navigator.share({title:'Shopping list',text:shopText()}).catch(()=>{})},
  menu:()=>toggleMenu($('#menu').hidden),
  goto:b=>{profSec=b.dataset.s;show('profile')},
  back:()=>show('today'),
  aopen:()=>openAuth(),
  aclose:()=>$('#adlg').close(),
  amode:b=>setAuthMode(b.dataset.m),
  asignin:()=>doSignin(),
  asignup:()=>doSignup(),
  logout:()=>{if(!ACC)return;const n=ACC.name;switchTo(null,false);toast(`Logged out ${n} – you're using Fuelbook as a guest`)},
  delacc:()=>{if(!ACC||!confirm(`Delete the account “${ACC.name}” and ALL its food logs from this device? This cannot be undone. (Back up first if unsure.)`))return;
    const id=ACC.id;accounts=accounts.filter(a=>a.id!==id);saveAccounts();lsDel(KEY+':'+id);switchTo(null,false);toast('Account deleted')},
  savecustom:()=>{
    const name=$('#cn').value.trim(),k=+$('#ck').value;
    if(!name||$('#ck').value===''||!(k>=0)){toast('Enter a name and calories per 100 g');return}
    const f={id:'c'+Date.now(),name,k,p:+$('#cp').value||0,c:+$('#cc').value||0,f:+$('#cf').value||0,srv:+$('#cs').value||100,unit:'serving'};
    S.custom.push(f);save();['cn','ck','cs','cp','cc','cf'].forEach(i=>$('#'+i).value='');
    sel={...f,cat:'mine'};renderChips();renderResults();renderSel();toast('Saved “'+name+'”');
  },
  delcustom:()=>{if(!sel||!confirm(`Delete “${sel.name}” from your foods? Past log entries stay as they are.`))return;S.custom=S.custom.filter(f=>f.id!==sel.id);save();sel=null;renderSel();renderChips();renderResults()},
  recipe:()=>openRecipe(null),
  redit:()=>{if(sel&&sel.recipe)openRecipe(sel)},
  rclose:()=>$('#rdlg').close(),
  ring:b=>{const f=allFoods().find(x=>x.id===b.dataset.id);if(!f)return;R.ings.push({name:f.name,k:f.k,p:f.p,c:f.c,f:f.f,cat:f.cat,g:f.cat==='raw'?100:f.srv,m:f.m||undefined});$('#rq').value='';$('#rres').innerHTML='';renderIngs();$('#rq').focus()},
  rrem:b=>{R.ings.splice(+b.dataset.i,1);renderIngs()},
  rsave:()=>saveRecipe(),
  water:b=>{(S.water[day]=S.water[day]||[]).push(+b.dataset.ml);save();render()},
  wcustom:()=>{const v=parseFloat(prompt('Amount of water in ml (e.g. 330):','330'));if(v>0&&v<=5000){(S.water[day]=S.water[day]||[]).push(r0(v));save();render()}},
  wundo:()=>{(S.water[day]||[]).pop();save();render()},
  logw:()=>{const v=parseFloat($('#wIn').value);if(!(v>20&&v<400)){toast('Enter a valid weight');return}S.weights[todayS()]=v;S.profile.weight=v;save();toast('Weight saved – target updated');renderHistory()},
  applyt:b=>{S.profile.custom=b.dataset.v;save();toast('Target set to '+b.dataset.v+' kcal');render()},
  notifperm:()=>{if(!('Notification' in window)){toast('Notifications are not supported in this browser');return}Notification.requestPermission().then(p=>{toast(p==='granted'?'Notifications allowed':'Notifications blocked – reminders will show inside the app only');renderProfile()})},
  install:()=>{if(!installEvt)return;installEvt.prompt();installEvt.userChoice.finally(()=>{installEvt=null;renderProfile()})},
  export:()=>doExport(),
  nagoff:()=>{S.prefs.backupNag=Date.now();save();render()},
  import:()=>$('#imp').click(),
  reset:()=>{if(confirm('Erase ALL food logs, profile, recipes and saved meals from this browser? This cannot be undone. (Make a backup first if unsure.)')){S=fresh();save();day=todayS();show('today')}}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;if(b.tagName==='A')e.preventDefault();const f=H[b.dataset.act];if(f)f(b)});
document.addEventListener('input',e=>{
  const t=e.target,id=t.id;
  if(id==='q')renderResults();
  else if(id==='g'){const s=$('#sv');if(s&&sel)s.value=r2((+t.value||0)/sel.srv);updLive()}
  else if(id==='sv'){const g=$('#g');if(g&&sel)g.value=r1((+t.value||0)*sel.srv);updLive()}
  else if(id==='rq')renderRRes();
  else if(['rname','rtsp','rcook','rserv'].includes(id))recalcRecipe();
  else if(t.classList.contains('rig')){const i=+t.dataset.i;R.ings[i].g=+t.value||0;const el=$('#rik'+i);if(el)el.textContent=r0(R.ings[i].k*R.ings[i].g/100);recalcRecipe()}
  else if(t.classList.contains('pg')){const p=PARSED[+t.dataset.i];p.g=+t.value||0;const el=$('#pk'+t.dataset.i);if(el)el.textContent=r0(p.cands[p.idx].k*p.g/100);const tot=PARSED.reduce((a,x)=>x.cands.length?a+x.cands[x.idx].k*x.g/100:a,0);$('#ptot').textContent=r0(tot)}
  else if(id==='wz-name'){S.profile.name=t.value.trim();save()}
  else if(id==='wz-age'||id==='wz-height'||id==='wz-weight'){S.profile[id.slice(3)]=t.value;save();updateWizNext()}
  else if(id&&id.startsWith('pf-')){S.profile[id.slice(3)]=t.value;save();updateSummary()}
});
document.addEventListener('change',e=>{
  const t=e.target,id=t.id;
  if(id==='rfat')recalcRecipe();
  if(id==='wz-veg'||id==='wz-egg'||id==='wz-nonveg'){const msg=setFoodPref(id.slice(3),t.checked);save();renderWiz();if(msg)toast(msg)}
  if(id==='acc-name'&&ACC){const v=t.value.trim();if(v){ACC.name=v.slice(0,40);saveAccounts();renderAvatar()}else t.value=ACC.name}
  if(id==='acc-email'&&ACC){ACC.email=t.value.trim();saveAccounts()}
  if(t.classList.contains('psel')){const p=PARSED[+t.dataset.i];p.idx=+t.value;p.g=r1(toGrams(p.cands[p.idx],p.qty,p.unit));renderParsed()}
  if(id==='pf-weight'){const w=parseFloat(t.value);if(w>20)S.weights[todayS()]=w;save()}
  if(id&&id.startsWith('pr-')){
    const pr=S.prefs;
    if(id==='pr-veg'||id==='pr-egg'||id==='pr-nonveg'){
      const msg=setFoodPref(id.slice(3),t.checked);save();renderProfile();toast(msg||('Food filter: '+dietLabel()));return;
    }
    else if(id==='pr-diab')pr.diabetic=t.checked;
    else if(id==='pr-carb')pr.carbLimit=+t.value||60;
    else if(id==='pr-rem'){pr.rem.on=t.checked;if(t.checked&&'Notification' in window&&Notification.permission==='default')H.notifperm()}
    else if(id==='pr-rw')pr.rem.water=t.checked;
    else if(id.startsWith('pr-r-'))pr.rem[id.slice(5)]=t.value;
    save();
  }
  if(id==='imp'){const f=t.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d||typeof d!=='object'||!d.log)throw 0;
      if(confirm('Merge this backup with the data already here?\n\nOK = merge (keeps both)\nCancel = replace everything with the backup'))mergeData(d);else S=normalize(d);
      save();toast('Backup imported');show('today')}catch(x){toast('That file is not a valid Fuelbook backup')}t.value=''};r.readAsText(f)}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='tt'&&(e.ctrlKey||e.metaKey)){e.preventDefault();parseText()}
  if(e.key==='Enter'&&e.target.closest&&e.target.closest('#wiz')&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'){e.preventDefault();H.wnext()}
  if(e.key==='Enter'&&e.target.id==='ain-pw'){e.preventDefault();doSignin()}
  if(e.key==='Enter'&&(e.target.id==='aup-pw2')){e.preventDefault();doSignup()}
  if(e.key==='Escape'&&!$('#menu').hidden)toggleMenu(false);
});
document.addEventListener('click',e=>{                       // close the account menu when clicking elsewhere or choosing an item
  const m=$('#menu');if(m.hidden)return;
  if(e.target.closest('#avbtn'))return;
  if(!e.target.closest('#menu')||e.target.closest('#menu [data-act]'))toggleMenu(false);
});
$('#dlg').addEventListener('close',()=>{planCtx=null});      // the add dialog goes back to logging for today when it closes
renderAvatar();
show('today');
if(needsOnboarding())openWiz();
startReminders();
