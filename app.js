/* توثيق · شواهد الأداء — نسخة تجريبية */
'use strict';
const D = window.DATA, A = document.getElementById('app');
const esc = s => String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid = () => Math.random().toString(36).slice(2,9);
const $ = id => document.getElementById(id);

/* ============ تخزين الصور (IndexedDB) ============ */
const MEM = {};
const IDB = {
  db:null, bad:false,
  open(){ return new Promise((res,rej)=>{ let r; try{ r=indexedDB.open('tawtheeq',1); }catch(e){ return rej(e); }
    r.onupgradeneeded=e=>{ try{e.target.result.createObjectStore('ph')}catch(_){} };
    r.onsuccess=e=>{ IDB.db=e.target.result; res(IDB.db) }; r.onerror=()=>rej(r.error); }); },
  async st(m){ if(!IDB.db) await IDB.open(); return IDB.db.transaction('ph',m).objectStore('ph'); },
  async put(k,v){ if(IDB.bad){MEM[k]=v;return} try{ const s=await IDB.st('readwrite');
      await new Promise((res,rej)=>{const r=s.put(v,k);r.onsuccess=res;r.onerror=()=>rej(r.error)}); }
    catch(e){ IDB.bad=true; MEM[k]=v; } },
  async get(k){ if(IDB.bad) return MEM[k]||null; try{ const s=await IDB.st('readonly');
      return await new Promise(res=>{const r=s.get(k);r.onsuccess=()=>res(r.result||null);r.onerror=()=>res(null)}); }
    catch(e){ IDB.bad=true; return MEM[k]||null; } },
  async del(k){ if(IDB.bad){delete MEM[k];return} try{ const s=await IDB.st('readwrite');
      await new Promise(res=>{const r=s.delete(k);r.onsuccess=res;r.onerror=res}); }catch(e){} },
  async clear(){ Object.keys(MEM).forEach(k=>delete MEM[k]); if(IDB.bad) return;
    try{ const s=await IDB.st('readwrite'); await new Promise(res=>{const r=s.clear();r.onsuccess=res;r.onerror=res}); }catch(e){} }
};

/* ============ الحالة ============ */
let S = null;
const blank = () => ({ v:1, code:'', profile:{name:'',school:'',dept:'',principal:'',cycle:'g',job:'',kind:''},
  goals:[], elements:[], comps:{}, inits:[], programs:[] });
function load(){ try{ S = JSON.parse(localStorage.getItem('tw_state')) || blank(); }catch(e){ S = blank(); }
  if(!S.profile) S = blank(); if(!S.comps) S.comps={}; if(!S.inits) S.inits=[]; if(!S.programs) S.programs=[]; }
function save(){ try{ localStorage.setItem('tw_state', JSON.stringify(S)); }
  catch(e){ toast('ما قدر يحفظ. مساحة الجوال ممتلئة — احذفي بعض الشواهد القديمة.',1); } }

/* ============ رمز التفعيل ============ */
const ALPHA='3F7KQ2MXR9BTH5VZ8JWC6';
function chk(ser){ let h=7919;
  for(let i=0;i<ser.length;i++){ h=(h*131+(ser.charCodeAt(i)-48)*(i*37+11)+i*911)>>>0; h^=h>>>7; h=h%999983; }
  return ALPHA[h%ALPHA.length] + ALPHA[Math.floor(h/ALPHA.length)%ALPHA.length]; }
function validCode(raw){
  const c = String(raw||'').toUpperCase().replace(/[\s\u0660-\u0669]/g, d=>d>='\u0660'?String.fromCharCode(d.charCodeAt(0)-1584):'');
  const m = c.match(/^TW-?(\d{4})-?([A-Z0-9]{2})$/);
  if(!m) return null;
  if(chk(m[1]) !== m[2]) return null;
  return 'TW-'+m[1]+'-'+m[2];
}
const DEMO = { 'TW-1001-2B':'teacher', 'TW-2001-65':'admin' };



/* ============ الخادم (جداول جوجل) ============ */
const API = () => (window.API_URL||'').indexOf('https://')===0 ? window.API_URL : '';
function devId(){ let d=localStorage.getItem('tw_dev');
  if(!d){ d='d'+Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);
    try{localStorage.setItem('tw_dev',d)}catch(e){} }
  return d; }
let BUSY=0;
function busy(on){ BUSY=Math.max(0,BUSY+(on?1:-1));
  let b=$('busy'); if(!b){ b=document.createElement('div'); b.id='busy'; document.body.appendChild(b); }
  b.className='busy'+(BUSY?' on':''); }
async function run(fn,...a){
  if(!API()) throw new Error('التطبيق غير مربوط بملف الجداول.');
  busy(1);
  try{
    let r; try{ r=await fetch(API(),{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
      body:JSON.stringify({fn:fn,args:a})}); }
    catch(e){ throw new Error('ما فيه اتصال بالإنترنت. حاولي مرة ثانية.'); }
    let j; try{ j=await r.json(); } catch(e){ throw new Error('ما قدر يقرأ رد الخادم. تأكدي من رابط النشر.'); }
    if(!j.ok) throw new Error(j.error||'صار خطأ');
    return j.data;
  } finally{ busy(0); }
}

/* ============ رسائل داخل التطبيق ============ */
function toast(msg,bad){ let t=$('toast');
  if(!t){ t=document.createElement('div'); t.id='toast'; document.body.appendChild(t); }
  t.className = 'toast'+(bad?' bad':''); t.textContent = msg; t.classList.add('up');
  clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove('up'),3200); }
function sheet(html){ let o=$('ovl');
  if(!o){ o=document.createElement('div'); o.id='ovl'; document.body.appendChild(o); }
  o.innerHTML = `<div class="sh">${html}</div>`; o.classList.add('on');
  o.onclick = e => { if(e.target===o) closeSheet(); };
  return o; }
function closeSheet(){ const o=$('ovl'); if(o){ o.classList.remove('on'); o.innerHTML=''; } }
function ask(msg,cb,yes){ sheet(`<p style="margin:0 0 14px">${esc(msg)}</p>
  <button class="btn dgr" id="sYes">${esc(yes||'نعم، احذفي')}</button>
  <button class="btn g" id="sNo">رجوع</button>`);
  $('sNo').onclick=closeSheet; $('sYes').onclick=()=>{ closeSheet(); cb(); }; }
function askText(label,val,cb){ sheet(`<label>${esc(label)}</label>
  <input id="sTxt" value="${esc(val||'')}">
  <button class="btn" id="sOk">تم</button><button class="btn g" id="sNo">رجوع</button>`);
  const i=$('sTxt'); i.focus();
  $('sNo').onclick=closeSheet; $('sOk').onclick=()=>{ const v=i.value.trim(); closeSheet(); if(v) cb(v); }; }

/* ============ أدوات ============ */
const CY = () => S.profile.cycle==='h' ? 'هجرية' : 'ميلادية';
function evCount(ev){ return (ev||[]).length }
function goalsWeight(){ return S.goals.reduce((a,g)=>a+(+g.weight||0),0) }
function pct(a,b){ return b>0 ? Math.round(a/b*100) : 0 }
function kind(){ return S.profile.kind }
function items(){ return kind()==='admin' ? S.goals : S.elements }

/* ============ الراوتر ============ */
let CUR = {s:'home',p:''};
function go(s,p){ location.hash = '#/'+s+(p?'/'+p:''); }
function route(){
  const h = (location.hash||'').replace(/^#\/?/,'').split('/');
  CUR = { s:h[0]||'', p:h[1]||'', q:h[2]||'' };
  if(!S.code){ return draw(scActivate()); }
  if(!S.profile.name || !S.profile.kind){ return draw(scProfile()); }
  const f = ({ home:scHome, goals:scGoals, pick:scPick, task:scTask, goal:scGoal, el:scEl,
    comps:scComps, comp:scComp, ev:scEv, addev:scAddEv, inits:scInits, weeks:scWeeks,
    reports:scReports, prog:scProg, progs:scProgs, profile:scProfile, settings:scSettings,
    surveys:scSurveys, survey:scSurvey })[CUR.s] || scHome;
  draw(f());
  window.scrollTo(0,0);
}
function draw(html){ closeSheet(); A.innerHTML = html + '<div id="rep"></div>'; bind(); }
function head(t,sub,back,act){
  return `<div class="hd">${back!==false?`<button class="bk" data-go="${back||'home'}">‹</button>`:''}
  <h1>${esc(t)}${sub?`<span class="sub">${esc(sub)}</span>`:''}</h1>${act||''}</div>`;
}

/* ============ الشاشات ============ */
function scActivate(){
  return `<div class="hd" style="display:block;text-align:center;padding-top:calc(30px + env(safe-area-inset-top));padding-bottom:24px">
    <img src="mark.svg" alt="" style="width:76px;height:76px;display:block;margin:0 auto 10px;border-radius:18px">
    <div style="font-size:33px;font-weight:700;line-height:1.1">توثيق</div>
    <div class="sub" style="font-size:15px;margin-top:4px">شواهد الأداء الوظيفي</div></div>
  <div class="wrap">
    <div class="card"><h2>النسخة التجريبية · مجاناً</h2>
      <p class="mut sm">تدخلين على عنصرك أو هدفك، تصوّرين الشاهد، ويطلع لك ملف جاهز ترفعينه في فارس.</p>
      <div class="sm" style="margin-top:8px">
        ✓ أهدافك وجداراتك في مكان واحد<br>
        ✓ شواهد بالتصوير مباشرة من الجوال<br>
        ✓ تقرير لكل هدف وتقرير نهائي بترويسة الوزارة<br>
        ✓ خطة أسابيع للمعلمة · ومبادرات مقترحة<br>
        ✓ الصور تبقى في جوالك، ما ترفع لأي خادم</div>
    </div>
    <div class="card">
      <label>رمز التفعيل</label>
      <input id="code" placeholder="TW-0000-XX" style="text-align:center;letter-spacing:2px;font-size:20px" autocapitalize="characters">
      <button class="btn" id="btnAct">تفعيل</button>
      <p class="mut sm" style="text-align:center;margin:0">ما عندك رمز؟ اطلبيه من مشاعل.</p>
    </div>
    <div class="note"><b>حسابان تجريبيان</b>
      معلمة: <b style="display:inline">TW-1001-2B</b><br>إدارية: <b style="display:inline">TW-2001-65</b><br>
      كل واحد يفتح ملفاً معبّأً كمثال، وتقدرين تمسحينه من الإعدادات وتبدئين من جديد.</div>
  </div>`;
}

function scProfile(){
  const p = S.profile, first = !p.name;
  return head('بياناتك', first?'تظهر في ترويسة التقرير':'', first?false:'home') + `<div class="wrap">
  <div class="card">
    <div class="fld"><label>الاسم كما يُكتب في التقرير</label><input id="p_name" value="${esc(p.name)}" placeholder="مثال: مشاعل اللحيدان"></div>
    <div class="fld"><label>المدرسة</label><input id="p_school" value="${esc(p.school)}" placeholder="الابتدائية السادسة عشر"></div>
    <div class="fld"><label>إدارة التعليم</label><input id="p_dept" value="${esc(p.dept)}" placeholder="إدارة تعليم منطقة حائل"></div>
    <div class="fld"><label>اسم المديرة للتوقيع</label><input id="p_prin" value="${esc(p.principal)}" placeholder="اسم مديرة المدرسة"></div>
  </div>
  <div class="card"><label>دورة الأداء</label>
    <div class="chips" id="cy">
      <button class="chip ${p.cycle==='g'?'on':''}" data-cy="g">ميلادية (الإدارية)</button>
      <button class="chip ${p.cycle==='h'?'on':''}" data-cy="h">هجرية (المعلمة)</button>
    </div>
    <label>وظيفتك</label>
    <div class="chips" id="jb">${D.jobs.map(j=>`<button class="chip ${p.job===j.id?'on':''}" data-job="${j.id}">${esc(j.name)}</button>`).join('')}</div>
    <p class="mut sm" id="jbn">${p.job?esc((D.jobs.find(j=>j.id===p.job)||{}).note):'اختاري وظيفتك عشان يعرف وش يعرض لك.'}</p>
  </div>
  <div class="note">بياناتك والصور محفوظة في جوالك وحده.</div>
  <button class="btn" id="btnSave">${first?'ابدئي':'حفظ'}</button></div>`;
}

function scHome(){
  const p=S.profile, k=kind();
  const act = `<button class="act" data-go="settings">⚙︎</button>`;
  if(k==='admin'){
    const w = goalsWeight(), done = S.goals.filter(g=>evCount(g.ev)>0).length;
    const cdone = D.comps.filter(c=>evCount((S.comps[c.k]||{}).ev)>0).length;
    return head('توثيق', p.name+' · دورة '+CY(), false, act) + `<div class="wrap">
      <div class="stat"><div><b>${S.goals.length}</b><span>هدف</span></div>
        <div><b>${w}٪</b><span>مجموع الوزن</span></div>
        <div><b>${S.goals.reduce((a,g)=>a+evCount(g.ev),0)+D.comps.reduce((a,c)=>a+evCount((S.comps[c.k]||{}).ev),0)}</b><span>شاهد</span></div></div>
      ${w!==100 && S.goals.length?`<div class="note"><b>${w<100?'ناقص '+(100-w)+'٪':'زايد '+(w-100)+'٪'}</b>مجموع أوزان الأهداف لازم يكون 100٪ بالضبط.</div>`:''}
      ${(S.goals.length>0&&S.goals.length<4)?`<div class="note"><b>الأهداف من 4 إلى 6</b>عندك ${S.goals.length}. أقل شي أربعة.</div>`:''}
      <div class="card p0">
        ${rowBtn('goals','الأهداف وشواهدها',`${done} من ${S.goals.length} فيها شواهد`,S.goals.length?`${w}٪`:'ابدئي')}
        ${rowBtn('comps','الجدارات السلوكية',`4 جدارات · أوزان ثابتة`,`${cdone}/4`)}
        ${rowBtn('inits','المبادرات','تُضاف لمنجزاتك لا لأهدافك',String(S.inits.filter(i=>i.on).length||''))}
        ${rowBtn('progs','تقارير البرامج','تقرير بـ16 عنصراً + قياس قبلي وبعدي',String(S.programs.length||''))}
        ${rowBtn('surveys','الاستبانات','اسألي الطالبات وخذي الرقم بشاهده',API()?'':'غير مربوط')}
        ${rowBtn('reports','التقارير والتصدير','تقرير لكل هدف + الملف النهائي','')}
      </div>
      <div class="note">الشاهد يُعتمد بختم المدرسة وتوقيع المديرة، ثم يُصوَّر بعد الختم.</div></div>`;
  }
  // معلمة / وظيفة بعناصر
  const els = S.elements, tot = els.reduce((a,e)=>a+(+e.w||0),0);
  const done = els.filter(e=>evCount(e.ev)>0).length;
  const wk = curWeek();
  return head('توثيق', p.name+' · دورة '+CY(), false, act) + `<div class="wrap">
    <div class="stat"><div><b>${done}</b><span>عنصر موثّق</span></div>
      <div><b>${els.length}</b><span>عنصر</span></div>
      <div><b>${els.reduce((a,e)=>a+evCount(e.ev),0)}</b><span>شاهد</span></div></div>
    <div class="pg"><i style="width:${pct(done,els.length)}%"></i></div>
    ${tot!==100?`<div class="note"><b>مجموع الأوزان ${tot}٪</b>لازم 100٪. عدّلي من قائمة العناصر.</div>`:''}
    ${wk?`<button class="row card p0" data-go="weeks" style="border-radius:14px;border:1px solid var(--bd)">
      <div class="t"><b>${esc(wk.label)}</b><span>${esc(wk.job||'أسبوع إجازة')}</span></div><span class="ch">›</span></button>`:''}
    <div class="card p0">
      ${rowBtn('goals','عناصر التقييم وشواهدها',`${done} من ${els.length} فيها شواهد`,'')}
      ${rowBtn('weeks','خطة الأسابيع','وش توثقينه كل أسبوع','')}
      ${rowBtn('inits','المبادرات','تُضاف لمنجزاتك',String(S.inits.filter(i=>i.on).length||''))}
      ${rowBtn('progs','تقارير البرامج','تقرير بـ16 عنصراً + قياس قبلي وبعدي',String(S.programs.length||''))}
      ${rowBtn('surveys','الاستبانات','اسألي الطالبات وخذي الرقم بشاهده',API()?'':'غير مربوط')}
      ${rowBtn('reports','التقارير والتصدير','ملف الشواهد النهائي','')}
    </div>
    <div class="note">غطّي أسماء ووجوه الطالبات قبل التصوير.</div></div>`;
}
function rowBtn(g,t,s,pill){ return `<button class="row" data-go="${g}"><div class="t"><b>${esc(t)}</b><span>${esc(s)}</span></div>
  ${pill?`<span class="pill">${esc(pill)}</span>`:''}<span class="ch">›</span></button>`; }

/* ---- الأهداف (إدارية) / العناصر (معلمة) ---- */
function scGoals(){
  if(kind()==='admin'){
    const w=goalsWeight();
    return head('الأهداف','مجموع الوزن '+w+'٪ من 100٪') + `<div class="wrap">
      <div class="pg ${w>100?'over':''}"><i style="width:${Math.min(100,w)}%"></i></div>
      ${S.goals.length?`<div class="card p0">${S.goals.map(g=>`
        <button class="row" data-go="goal/${g.id}"><div class="t"><b>${esc(g.text)}</b>
          <span>${esc(g.criterion)} · ${esc(g.rate||'بدون معدل')} · المستهدف ${esc(g.target||'—')}</span></div>
          <span class="pill ${evCount(g.ev)?'ok':'no'}">${g.weight||0}٪ · ${evCount(g.ev)} شاهد</span><span class="ch">›</span></button>`).join('')}</div>`
      :`<div class="empty"><div class="big">◇</div>ما عندك أهداف.<br>اختاري قسمك ومهامك ونصيغ لك الأهداف.</div>`}
      <button class="btn" data-go="pick">+ هدف من بنك الأهداف</button>
      <button class="btn o" id="btnFree">+ هدف أكتبه بنفسي</button></div>`;
  }
  const els=S.elements;
  return head(kind()==='teacher'?'عناصر تقييم المعلمة':'عناصر ميثاقك','المجموع '+els.reduce((a,e)=>a+(+e.w||0),0)+'٪') +
  `<div class="wrap">${els.length?`<div class="card p0">${els.map(e=>`
      <button class="row" data-go="el/${e.k}"><div class="t"><b>${esc(e.n)}</b>
        <span>${evCount(e.ev)?evCount(e.ev)+' شاهد':'ما فيه شواهد'}</span></div>
        <span class="pill ${evCount(e.ev)?'ok':'no'}">${e.w}٪</span><span class="ch">›</span></button>`).join('')}</div>`
    :`<div class="empty"><div class="big">◇</div>أدخلي عناصر ميثاقك وأوزانها.</div>`}
    ${kind()!=='teacher'?`<button class="btn" id="btnAddEl">+ عنصر</button>`:''}</div>`;
}

function scPick(){
  return head('اختاري القسم','ثم المهمة، ونقترح لك صيغة الهدف','goals') + `<div class="wrap"><div class="card p0">
    ${D.sections.map((s,i)=>`<button class="row" data-go="task/${i}"><div class="t"><b>${esc(s.n)}</b>
      <span>${s.tasks.length} مهمة</span></div><span class="ch">›</span></button>`).join('')}</div>
    <button class="btn o" id="btnFree">+ مهمة ما هي بالقائمة</button></div>`;
}
function scTask(){
  const s = D.sections[+CUR.p]; if(!s) return scPick();
  const ti = CUR.q!=='' ? +CUR.q : null;
  if(ti===null) return head(s.n,'اختاري مهمتك','pick') + `<div class="wrap"><div class="card p0">
    ${s.tasks.map((t,j)=>`<button class="row" data-go="task/${CUR.p}/${j}"><div class="t"><b>${esc(t.n)}</b>
      <span>${t.g.length} هدف مقترح</span></div><span class="ch">›</span></button>`).join('')}</div></div>`;
  const t = s.tasks[ti];
  return head(t.n,'اختاري الصيغة','task/'+CUR.p) + `<div class="wrap"><div class="card p0">
    ${t.g.map((g,x)=>`<button class="row" data-add="${CUR.p}|${ti}|${x}"><div class="t"><b>${esc(g[0])}</b>
      <span>معيار القياس: ${esc(g[1])}</span></div><span class="ch">+</span></button>`).join('')}</div>
    <div class="note">المستهدف والوزن تكتبينهما أنت بعد الاختيار.</div></div>`;
}

function scGoal(){
  const g = S.goals.find(x=>x.id===CUR.p); if(!g) return scGoals();
  const left = 100 - goalsWeight() + (+g.weight||0);
  return head('الهدف','الوزن المتاح '+left+'٪','goals') + `<div class="wrap">
  <div class="card">
    <div class="fld"><label>صيغة الهدف</label><textarea id="g_text">${esc(g.text)}</textarea></div>
    <div class="fld"><label>معيار القياس</label><select id="g_crit">
      ${D.criteria.map(c=>`<option ${c===g.criterion?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
    <div class="two"><div class="fld"><label>المعدل الزمني</label><select id="g_rate">
      <option value="">—</option>${D.rates.map(r=>`<option ${r===g.rate?'selected':''}>${esc(r)}</option>`).join('')}</select></div>
      <div class="fld"><label>الناتج المستهدف</label><input id="g_target" inputmode="numeric" value="${esc(g.target)}" placeholder="اكتبيه"></div></div>
    <div class="two"><div class="fld"><label>الوزن ٪ (10 إلى 40)</label><input id="g_weight" inputmode="numeric" value="${esc(g.weight)}" placeholder="اكتبيه"></div>
      <div class="fld"><label>المنجز</label><input id="g_done" inputmode="numeric" value="${esc(g.done)}" placeholder="0"></div></div>
    <div class="fld"><label>أبرز الأرقام والقيمة المضافة</label><textarea id="g_value" placeholder="مثال: انخفض زمن إيجاد المعاملة من 6 دقائق إلى دقيقة.">${esc(g.value)}</textarea></div>
    <button class="btn sm" id="btnGSave">حفظ</button>
  </div>
  ${evBlock(g.ev,'g:'+g.id)}
  <button class="btn dgr sm" id="btnGDel">حذف الهدف</button></div>`;
}

function scEl(){
  const e = S.elements.find(x=>x.k===CUR.p); if(!e) return scGoals();
  return head(e.n, e.w+'٪ من التقييم','goals') + `<div class="wrap">
  ${(e.sug&&e.sug.length)?`<div class="card"><h2 style="font-size:17px">شواهد مقترحة</h2>
    <p class="mut sm" style="margin-bottom:8px">يكفي غالباً شاهدان أو ثلاثة. اضغطي على واحد ليصير عنوان الشاهد.</p>
    <div class="chips">${e.sug.map((s,i)=>`<button class="chip" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`:''}
  ${evBlock(e.ev,'e:'+e.k)}
  ${kind()!=='teacher'?`<div class="card"><div class="two">
    <div class="fld"><label>اسم العنصر</label><input id="el_n" value="${esc(e.n)}"></div>
    <div class="fld"><label>الوزن ٪</label><input id="el_w" inputmode="numeric" value="${esc(e.w)}"></div></div>
    <button class="btn sm g" id="btnElSave">حفظ</button>
    <button class="btn dgr sm" id="btnElDel">حذف العنصر</button></div>`:''}</div>`;
}

function scComps(){
  return head('الجدارات السلوكية','الأوزان ثابتة · المستوى المطلوب 4') + `<div class="wrap"><div class="card p0">
    ${D.comps.map(c=>{ const st=S.comps[c.k]||{};
      return `<button class="row" data-go="comp/${c.k}"><div class="t"><b>${esc(c.n)}</b>
      <span>${st.level?'المستوى '+st.level:'ما حددتِ مستوى'} · ${evCount(st.ev)} شاهد</span></div>
      <span class="pill ${evCount(st.ev)?'ok':'no'}">${c.w}٪</span><span class="ch">›</span></button>`}).join('')}</div>
    <div class="note">الجدارة تُوثَّق بموقف حقيقي من عملك: وش صار، وش سويتِ، ووش كانت النتيجة.</div></div>`;
}
function scComp(){
  const c = D.comps.find(x=>x.k===CUR.p); if(!c) return scComps();
  const st = S.comps[c.k] || (S.comps[c.k]={level:4,situation:'',action:'',result:'',ev:[]});
  return head(c.n, c.w+'٪','comps') + `<div class="wrap">
  <div class="card"><p class="mut sm">${esc(c.d)}</p>
    <label>مستوى الإتقان الذي تدعمه شواهدك</label>
    <div class="lv" id="lv">${[1,2,3,4,5].map(n=>`<button data-lv="${n}" class="${st.level===n?'on':''}">${n}</button>`).join('')}</div>
    <div class="sm" style="background:var(--lite);border-radius:10px;padding:10px">${esc(c.L[(st.level||4)-1])}</div>
  </div>
  <div class="card">
    <div class="fld"><label>الموقف</label><textarea id="c_sit" placeholder="وش كان الوضع؟">${esc(st.situation)}</textarea></div>
    <div class="fld"><label>ما قمتِ به</label><textarea id="c_act" placeholder="وش سويتِ بالضبط؟">${esc(st.action)}</textarea></div>
    <div class="fld"><label>النتيجة</label><textarea id="c_res" placeholder="وش تغيّر؟ بالأرقام إن أمكن.">${esc(st.result)}</textarea></div>
    <button class="btn sm" id="btnCSave">حفظ</button>
  </div>
  <div class="card"><h2 style="font-size:17px">أمثلة شواهد لهذه الجدارة</h2>
    <div class="chips">${c.ev.map(s=>`<button class="chip" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>
  ${evBlock(st.ev,'c:'+c.k)}</div>`;
}

/* ---- الشواهد ---- */
function evBlock(ev,own){
  ev = ev||[];
  return `<div class="card p0"><div style="padding:12px 14px;border-bottom:1px solid var(--bd)">
    <b>الشواهد (${ev.length})</b></div>
    ${ev.map(e=>`<button class="row" data-go="ev/${own.replace(':','~')}/${e.id}">
      <div class="t"><b>${esc(e.title||'شاهد')}</b><span>${e.kind==='link'?'رابط':(e.ph||[]).length+' صورة'} · ${esc(e.date||'')}</span></div>
      <span class="ch">›</span></button>`).join('')}
    <button class="row" data-go="addev/${own.replace(':','~')}" style="color:var(--pri)">
      <div class="t"><b>+ إضافة شاهد</b><span>صوّري، أو ارفعي ملفاً جاهزاً، أو ضعي رابطاً</span></div></button></div>`;
}
function ownerOf(p){ const [t,k]=String(p||'').split('~');
  if(t==='g') return S.goals.find(x=>x.id===k);
  if(t==='e') return S.elements.find(x=>x.k===k);
  if(t==='c') return S.comps[k];
  if(t==='i') return S.inits.find(x=>x.id===k);
  return null; }
function ownerName(p){ const [t,k]=String(p||'').split('~');
  const o=ownerOf(p); if(!o) return '';
  const n = t==='c' ? ((D.comps.find(c=>c.k===k)||{}).n||'') : (o.text||o.n||o.t||'');
  return n.length>46 ? n.slice(0,44)+'…' : n; }

function scAddEv(){
  const back = backOf(CUR.p);
  return head('شاهد جديد', ownerName(CUR.p), back) + `<div class="wrap">
  <div class="card">
    <div class="fld"><label>عنوان الشاهد</label><input id="v_title" placeholder="مثال: تقرير صيانة شهر نوفمبر"></div>
    <div class="two"><div class="fld"><label>التاريخ</label><input id="v_date" value="${today()}"></div>
    <div class="fld"><label>تخطيط الصفحة</label><select id="v_layout">
      <option value="1">صورة</option><option value="2" selected>صورتان</option><option value="4">4 صور</option></select></div></div>
    <div class="fld"><label>ملاحظة (اختياري)</label><input id="v_note" placeholder="رقم أو نتيجة تهمك"></div>
  </div>
  <div class="card">
    <button class="btn dz" id="btnCam">◉ صوّري الشاهد الآن</button>
    <button class="btn o sm" id="btnFile">ارفعي صوراً أو ملفاً جاهزاً</button>
    <p class="mut sm" style="margin:0 0 9px">شاهدك جاهز من «تحضيري» أو غيره؟ ارفعيه كما هو.</p>
    <div class="th" id="thumbs"></div>
    <div class="fld"><label>أو رابط (درايف وغيره)</label><input id="v_url" placeholder="https://" inputmode="url" dir="ltr"></div>
    <p class="mut sm" style="margin:0">الصور كثيرة؟ ارفعيها على درايف وحطي الرابط — أخف على جوالك.</p>
  </div>
  <div class="note">الشاهد يُعتمد بختم المدرسة وتوقيع المديرة، ثم يُصوَّر بعد الختم.</div>
  <button class="btn" id="btnEvSave">حفظ الشاهد</button>
  <input type="file" id="fcam" accept="image/*" capture="environment" class="hide">
  <input type="file" id="ffile" accept="image/*,application/pdf" multiple class="hide"></div>`;
}
function scEv(){
  const o = ownerOf(CUR.p); if(!o) return scHome();
  const e = (o.ev||[]).find(x=>x.id===CUR.q); if(!e) return scHome();
  return head(e.title||'شاهد', ownerName(CUR.p), backOf(CUR.p)) + `<div class="wrap">
  <div class="card"><p class="mut sm">${esc(e.date||'')}${e.note?' · '+esc(e.note):''}</p>
    ${e.url?`<p class="lnk"><a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.url)}</a></p>`:''}
    <div class="th" id="view"></div></div>
  <button class="btn dgr" id="btnEvDel">حذف الشاهد</button></div>`;
}
function backOf(p){ const [t,k]=String(p||'').split('~');
  if(t==='g') return 'goal/'+k; if(t==='e') return 'el/'+k; if(t==='c') return 'comp/'+k; if(t==='i') return 'inits'; return 'home'; }

/* ---- المبادرات ---- */
function scInits(){
  const mine = S.inits;
  const sug = D.initiatives.filter(x=>!mine.some(m=>m.t===x.t));
  return head('المبادرات','تُضاف لمنجزاتك لا لأهدافك') + `<div class="wrap">
  ${mine.map(i=>`<div class="card"><b>${esc(i.t)}</b><p class="mut sm">${esc(i.d)}</p>
    ${evBlock(i.ev,'i:'+i.id)}</div>`).join('')}
  <h3>مقترحات</h3>
  ${sug.map(x=>`<div class="card"><b>${esc(x.t)}</b> <span class="pill">${esc(x.task)}</span>
    <p class="mut sm" style="margin:6px 0 9px">${esc(x.d)}</p>
    <button class="btn g sm" data-initadd="${esc(x.t)}">أضيفيها لمنجزاتي</button></div>`).join('')}
  <button class="btn o" id="btnInitNew">+ مبادرة من عندي</button>
  <div class="note">نجاح المبادرة يُقاس بإحصائية قبل التنفيذ وبعده، ولكل رقم شاهده.</div></div>`;
}

/* ---- تقارير البرامج ---- */
function scProgs(){
  return head('تقارير البرامج','16 عنصراً + قياس قبلي وبعدي') + `<div class="wrap">
  ${S.programs.length?`<div class="card p0">${S.programs.map(p=>`
    <button class="row" data-go="prog/${p.id}"><div class="t"><b>${esc(p.f0||'بدون عنوان')}</b>
      <span>${esc(p.date||'')} · ${esc(p.count||'—')} مستفيدة</span></div><span class="ch">›</span></button>`).join('')}</div>`
  :`<div class="empty"><div class="big">▤</div>ما عندك تقارير برامج.</div>`}
  <button class="btn" id="btnProgNew">+ تقرير برنامج جديد</button></div>`;
}
function scProg(){
  const p = S.programs.find(x=>x.id===CUR.p); if(!p) return scProgs();
  const diff = (+p.post||0)-(+p.pre||0);
  return head('تقرير برنامج','', 'progs', `<button class="act" data-print="prog:${p.id}">طباعة</button>`) + `<div class="wrap">
  <div class="card">
    <div class="fld"><label>اسم البرنامج</label><input id="pf0" value="${esc(p.f0)}"></div>
    <div class="two"><div class="fld"><label>الفئة المستهدفة</label><input id="p_aud" value="${esc(p.aud)}"></div>
      <div class="fld"><label>عدد المستفيدات</label><input id="p_count" inputmode="numeric" value="${esc(p.count)}"></div></div>
    <div class="two"><div class="fld"><label>التاريخ</label><input id="p_date" value="${esc(p.date)}"></div>
      <div class="fld"><label>المكان</label><input id="p_place" value="${esc(p.place)}"></div></div>
  </div>
  <div class="card" style="border-color:var(--amberbd);background:var(--amber)">
    <b>القياس القبلي والبعدي · إلزامي</b>
    <div class="fld" style="margin-top:7px"><label>وش تقيسين؟</label><input id="p_what" value="${esc(p.what)}" placeholder="مثال: نسبة معرفة الطالبات بأدوات السلامة"></div>
    <div class="two"><div class="fld"><label>قبل ٪</label><input id="p_pre" inputmode="numeric" value="${esc(p.pre)}"></div>
      <div class="fld"><label>بعد ٪</label><input id="p_post" inputmode="numeric" value="${esc(p.post)}"></div>
      <div class="fld"><label>الفرق</label><input value="${diff>0?'+':''}${diff}" readonly></div></div>
    <p class="sm" style="margin:0">الرقم ما يُقبل بدون شاهده: استبانة أو إحصائية من نور أو حضوري أو حصر موقّع.</p>
  </div>
  ${D.reportElements.map((t,i)=>(i>0&&(i<4||i>5))?`<div class="card"><label>${esc(t)}</label>
    <textarea id="pe${i}">${esc(p['e'+i]||'')}</textarea></div>`:'').join('')}
  <button class="btn" id="btnPSave">حفظ</button>
  <button class="btn o" data-print="prog:${p.id}">معاينة وطباعة</button>
  <button class="btn dgr sm" id="btnPDel">حذف التقرير</button></div>`;
}

/* ---- خطة الأسابيع ---- */
function curWeek(){
  if(kind()==='admin') return null;
  const now = new Date(), y=now.getFullYear(), m=now.getMonth();
  // الفصل الثاني يبدأ 17 يناير 2027
  const t2 = new Date(2027,0,17), t1 = new Date(2026,7,23);
  let term=null, base=null;
  if(now>=t2){ term=1; base=t2 } else if(now>=t1){ term=0; base=t1 } else return null;
  const weeks = D.calendar.terms[term].weeks;
  let idx = Math.floor((now-base)/(7*864e5));
  if(idx<0) idx=0; if(idx>=weeks.length) idx=weeks.length-1;
  const w = weeks[idx];
  const hol = w[0].startsWith('__');
  return { term:D.calendar.terms[term].n, i:idx, label:(hol?w[0].slice(2):'الأسبوع '+(idx+1)+' · '+w[0]), job:w[2] };
}
function scWeeks(){
  const cw = curWeek();
  return head('خطة الأسابيع', D.calendar.year) + `<div class="wrap">
  ${D.calendar.terms.map((t,ti)=>`<h3>${esc(t.n)}</h3><div class="card p0">
    ${t.weeks.map((w,i)=>{ const hol=w[0].startsWith('__'); const on = cw && cw.term===t.n && cw.i===i;
      const n = t.weeks.slice(0,i+1).filter(x=>!x[0].startsWith('__')).length;
      return `<div class="row" style="cursor:default;${on?'background:var(--lite)':''}${hol?'opacity:.6':''}">
        <span class="pill" style="min-width:34px;text-align:center">${hol?'—':n}</span>
        <div class="t"><b>${esc(hol?w[0].slice(2):w[0])}</b>
          <span>${esc(w[1])}${w[2]?' · '+esc(w[2]):''}</span></div>
        ${w[3]?`<span class="pill">عنصر ${w[3].split(',').map(k=>k.slice(1)).join(' و')}</span>`:''}
      </div>`}).join('')}</div>`).join('')}
  <div class="note">شاهد أو شاهدان في الأسبوع، لا أكثر. التقويم يتجدد كل سنة.</div></div>`;
}


/* ---- الاستبانات ---- */
function scSurveys(){
  if(!API()) return head('الاستبانات','')+`<div class="wrap">
    <div class="note"><b>تحتاج ربطاً بملف الجداول</b>الاستبانات تُحفظ في ملف جداول جوجل، وهو غير مربوط بعد.</div>
    <div class="card"><p class="mut sm">بدون الربط تقدرين تكتبين الرقم القبلي والبعدي في تقرير البرنامج وترفقين شاهده بنفسك.</p></div></div>`;
  return head('الاستبانات','قياس قبلي وبعدي بشواهده', 'home',
    `<button class="act" id="btnSvNew">+ جديدة</button>`) + `<div class="wrap">
    <div id="svList"><div class="card mut">يحمّل…</div></div>
    <div class="note">الردود تنحذف بعد شهر من إنشاء الاستبانة. نتيجتك ولقطتها تبقى في تقريرك.</div></div>`;
}
function scSurvey(){
  return head('الاستبانة','','surveys') + `<div class="wrap"><div id="svOne"><div class="card mut">يحمّل…</div></div></div>`;
}
function svLink(id){ return location.href.split('#')[0].replace(/[^\/]*$/,'') + 's.html?id=' + id; }

/* ---- التقارير ---- */
function scReports(){
  const k=kind();
  return head('التقارير','') + `<div class="wrap">
  <div class="card"><h2>الملف النهائي</h2>
    <p class="mut sm">${k==='admin'?'الأهداف وشواهدها، والجدارات، والمبادرات، بترويسة الوزارة وتوقيعين.':'العناصر وشواهدها بترويسة الوزارة وتوقيعين.'}
    ترفعينه في فارس وقت الأداء الوظيفي.</p>
    <button class="btn" data-print="final">معاينة وطباعة الملف النهائي</button>
  </div>
  ${k==='admin'?`<div class="card"><h2>تقرير هدف واحد</h2>
    <p class="mut sm">للمتابعة مع مديرتك قبل نهاية الدورة.</p>
    ${S.goals.length?S.goals.map(g=>`<button class="btn g sm" data-print="goal:${g.id}" style="text-align:right">${esc(g.text)}</button>`).join('')
      :'<p class="mut sm">ما عندك أهداف بعد.</p>'}</div>`:''}
  <div class="note"><b>كيف تحفظينه PDF</b>
    اضغطي «معاينة وطباعة» ← يفتح لك خيار الطباعة ← اختاري «حفظ كـ PDF».<br>
    لو ما ظهر الخيار، افتحي التطبيق من Safari واستخدمي زر المشاركة ⬆ ثم «طباعة».</div></div>`;
}

/* ---- الإعدادات ---- */
function scSettings(){
  return head('الإعدادات','توثيق · نسخة تجريبية 1.0') + `<div class="wrap">
  <div class="card p0">
    ${rowBtn('profile','بياناتك',S.profile.name+' · '+S.profile.school,'')}
  </div>
  <div class="card"><b>رمز التفعيل</b><p class="mut sm" style="margin:4px 0 0">${esc(S.code)}</p></div>
  <div class="card"><b>الربط بملف الجداول</b>
    <p class="mut sm" style="margin:4px 0 0">${API()?'مربوط ✓ — الرموز والاستبانات تُحفظ في ملف جداول جوجل.':'غير مربوط — التطبيق يشتغل محلياً، والاستبانات معطّلة.'}</p></div>
  <div class="card"><b>أين تُحفظ بياناتك</b>
    <p class="mut sm" style="margin:4px 0 0">الصور والنصوص كلها في جوالك. لا تُرفع لأي خادم. لو مسحتِ بيانات المتصفح، تروح معها — صدّري الملف النهائي PDF واحفظيه عندك كل فترة.</p></div>
  <button class="btn dgr" id="btnReset">امسحي كل البيانات وابدئي من جديد</button>
  <p class="mut sm" style="text-align:center">توثيق · شواهد الأداء الوظيفي</p></div>`;
}

/* ============ التفاعل ============ */
function bind(){
  A.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{
    const v=b.dataset.go, i=v.indexOf('/');
    i<0 ? go(v) : go(v.slice(0,i), v.slice(i+1)); });
  A.querySelectorAll('[data-print]').forEach(b=>b.onclick=()=>printIt(b.dataset.print));
  const on=(id,f)=>{ const e=$(id); if(e) e.onclick=f; };

  // تفعيل
  on('btnAct',async()=>{ const v=validCode($('code').value);
    if(!v){ return toast('الرمز غير صحيح. تأكدي منه أو اطلبي رمزاً من مشاعل.',1); }
    if(DEMO[v]){ S.code=v; seedDemo(DEMO[v]); save(); return go('home'); }
    if(!API()){ S.code=v; save(); return go('home'); }
    try{ const d=await run('activate',v,devId(),'','','');
      S.code=v; S.online=true;
      if(d.name && !S.profile.name) S.profile.name=d.name;
      if(d.school && !S.profile.school) S.profile.school=d.school;
      save(); go('home'); }
    catch(e){ toast(e.message,1); } });

  // البيانات
  A.querySelectorAll('[data-cy]').forEach(b=>b.onclick=()=>{ S.profile.cycle=b.dataset.cy; save(); route(); });
  A.querySelectorAll('[data-job]').forEach(b=>b.onclick=()=>{ setJob(b.dataset.job); route(); });
  on('btnSave',()=>{ const p=S.profile;
    p.name=$('p_name').value.trim(); p.school=$('p_school').value.trim();
    p.dept=$('p_dept').value.trim(); p.principal=$('p_prin').value.trim();
    if(!p.name) return toast('اكتبي اسمك.',1); if(!p.job) return toast('اختاري وظيفتك.',1);
    save(); go('home'); });

  // الأهداف
  A.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{
    const [si,ti,gi]=b.dataset.add.split('|').map(Number);
    const g=D.sections[si].tasks[ti].g[gi];
    const id=uid(); S.goals.push({id,text:g[0],criterion:g[1],rate:'',target:'',weight:'',done:'',value:'',ev:[]});
    save(); go('goal/'+id); });
  on('btnFree',()=>{ const id=uid(); S.goals.push({id,text:'',criterion:'تقرير',rate:'',target:'',weight:'',done:'',value:'',ev:[]});
    save(); go('goal/'+id); });
  on('btnGSave',()=>{ const g=S.goals.find(x=>x.id===CUR.p);
    g.text=$('g_text').value.trim(); g.criterion=$('g_crit').value; g.rate=$('g_rate').value;
    g.target=$('g_target').value.trim(); g.done=$('g_done').value.trim(); g.value=$('g_value').value.trim();
    const w=+$('g_weight').value||0;
    if(w && (w<10||w>40)) return toast('وزن الهدف لازم بين 10٪ و40٪.',1);
    g.weight=w||''; save(); toast('تم الحفظ'); go('goals'); });
  on('btnGDel',()=>ask('يُحذف الهدف وكل شواهده وصوره.',()=>{
    const g=S.goals.find(x=>x.id===CUR.p); (g.ev||[]).forEach(e=>(e.ph||[]).forEach(p=>IDB.del(p)));
    S.goals=S.goals.filter(x=>x.id!==CUR.p); save(); go('goals'); toast('تم حذف الهدف'); }));

  // العناصر
  on('btnAddEl',()=>{ const k=uid(); S.elements.push({k,n:'',w:'',ev:[],sug:[]}); save(); go('el/'+k); });
  on('btnElSave',()=>{ const e=S.elements.find(x=>x.k===CUR.p);
    e.n=$('el_n').value.trim(); e.w=+$('el_w').value||0; save(); go('goals'); });
  on('btnElDel',()=>ask('يُحذف العنصر وكل شواهده.',()=>{
    const e=S.elements.find(x=>x.k===CUR.p); (e.ev||[]).forEach(v=>(v.ph||[]).forEach(p=>IDB.del(p)));
    S.elements=S.elements.filter(x=>x.k!==CUR.p); save(); go('goals'); toast('تم الحذف'); }));

  // الجدارات
  A.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{ S.comps[CUR.p].level=+b.dataset.lv; save(); route(); });
  on('btnCSave',()=>{ const st=S.comps[CUR.p];
    st.situation=$('c_sit').value.trim(); st.action=$('c_act').value.trim(); st.result=$('c_res').value.trim();
    save(); toast('تم الحفظ'); go('comps'); });

  // اقتراح عنوان شاهد
  A.querySelectorAll('[data-sug]').forEach(b=>b.onclick=()=>{
    sessionStorage.setItem('tw_sug', b.dataset.sug);
    go('addev/'+(CUR.s==='comp'?'c~':'e~')+CUR.p); });

  // المبادرات
  A.querySelectorAll('[data-initadd]').forEach(b=>b.onclick=()=>{
    const x=D.initiatives.find(i=>i.t===b.dataset.initadd);
    S.inits.push({id:uid(),t:x.t,d:x.d,on:true,ev:[]}); save(); route(); });
  on('btnInitNew',()=>askText('اسم المبادرة','',t=>{
    S.inits.push({id:uid(),t,d:'',on:true,ev:[]}); save(); route(); }));

  // تقارير البرامج
  on('btnProgNew',()=>{ const id=uid();
    S.programs.push({id,f0:'',aud:'',count:'',date:today(),place:'',what:'',pre:'',post:''});
    save(); go('prog/'+id); });
  on('btnPSave',()=>{ const p=S.programs.find(x=>x.id===CUR.p);
    ['f0'].forEach(()=>p.f0=$('pf0').value.trim());
    p.aud=$('p_aud').value.trim(); p.count=$('p_count').value.trim(); p.date=$('p_date').value.trim();
    p.place=$('p_place').value.trim(); p.what=$('p_what').value.trim();
    p.pre=$('p_pre').value.trim(); p.post=$('p_post').value.trim();
    D.reportElements.forEach((t,i)=>{ const el=$('pe'+i); if(el) p['e'+i]=el.value.trim(); });
    save(); toast('تم الحفظ'); });
  on('btnPDel',()=>ask('يُحذف تقرير البرنامج.',()=>{
    S.programs=S.programs.filter(x=>x.id!==CUR.p); save(); go('progs'); toast('تم الحذف'); }));

  // الاستبانات
  if(CUR.s==='surveys') bindSurveys();
  if(CUR.s==='survey') bindSurvey();

  // الشواهد
  if(CUR.s==='addev') bindAdd();
  if(CUR.s==='ev') bindView();

  on('btnReset',()=>ask('يمسح كل الأهداف والشواهد والصور، ولا يمكن استرجاعها.',()=>{
    IDB.clear(); localStorage.removeItem('tw_state'); S=blank(); location.hash=''; load(); route(); },'نعم، امسحي الكل'));
}

function setJob(id){ const j=D.jobs.find(x=>x.id===id); if(!j) return;
  S.profile.job=id; S.profile.kind=j.kind;
  if(j.kind==='teacher' && (!S.elements.length || S.elements[0].fixed!==true))
    S.elements = D.teacherElements.map(e=>({k:e.k,n:e.n,w:e.w,sug:e.ev,ev:[],fixed:true}));
  if(j.kind==='custom' && S.elements.some(e=>e.fixed)) S.elements=[];
  if(j.kind==='admin') D.comps.forEach(c=>{ if(!S.comps[c.k]) S.comps[c.k]={level:4,situation:'',action:'',result:'',ev:[]} });
  save(); }

/* ---- إضافة شاهد ---- */
let PEND = [];
function bindAdd(){
  PEND = [];
  const sug = sessionStorage.getItem('tw_sug');
  if(sug){ $('v_title').value = sug; sessionStorage.removeItem('tw_sug'); }
  const fcam=$('fcam'), ffile=$('ffile');
  $('btnCam').onclick=()=>fcam.click();
  $('btnFile').onclick=()=>ffile.click();
  const take = async files => { for(const f of files){ if(PEND.length>=12){toast('12 صورة بالكثير للشاهد الواحد. الباقي ضعيه برابط درايف.',1);break}
      try{ PEND.push(await shrink(f)); }catch(e){ toast('ما قدر يقرأ هذي الصورة.',1); } } showThumbs(); };
  fcam.onchange=e=>{ take(e.target.files); fcam.value=''; };
  ffile.onchange=e=>{ take(e.target.files); ffile.value=''; };
  const btn=$('btnEvSave');
  btn.onclick=async()=>{
   if(btn.dataset.busy) return; 
   try{
    const o=ownerOf(CUR.p); if(!o) return toast('ما لقى الهدف أو العنصر. ارجعي وحاولي مرة ثانية.',1);
    const t=$('v_title').value.trim(), url=$('v_url').value.trim();
    if(!t) return toast('اكتبي عنوان الشاهد.',1);
    if(!PEND.length && !url) return toast('صوّري الشاهد أو ضعي رابطاً.',1);
    btn.dataset.busy='1'; btn.textContent='يحفظ…';
    const ids=[]; for(const d of PEND){ const k='p_'+uid(); await IDB.put(k,d); ids.push(k); }
    o.ev = o.ev||[];
    o.ev.push({ id:uid(), title:t, date:$('v_date').value.trim(), note:$('v_note').value.trim(),
      layout:+$('v_layout').value, kind:ids.length?'photo':'link', ph:ids, url });
    save(); toast('تم حفظ الشاهد'); go(backOf(CUR.p));
   }catch(e){ btn.textContent='حفظ الشاهد'; delete btn.dataset.busy;
     toast('ما قدر يحفظ الشاهد: '+((e&&e.name)||e),1); }
  };
}
function showThumbs(){ const el=$('thumbs'); if(!el) return;
  el.innerHTML = PEND.map((d,i)=>`<div class="x"><img src="${d}"><button data-rm="${i}">×</button></div>`).join('');
  el.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{ PEND.splice(+b.dataset.rm,1); showThumbs(); }); }
function shrink(file){ return new Promise((res,rej)=>{
  if(file.type==='application/pdf'){ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; return r.readAsDataURL(file); }
  const r=new FileReader();
  r.onload=()=>{ const im=new Image(); im.onload=()=>{
      const M=1400, s=Math.min(1,M/Math.max(im.width,im.height));
      const c=document.createElement('canvas'); c.width=Math.round(im.width*s); c.height=Math.round(im.height*s);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      res(c.toDataURL('image/jpeg',0.78)); };
    im.onerror=rej; im.src=r.result; };
  r.onerror=rej; r.readAsDataURL(file); }); }
async function bindView(){
  const o=ownerOf(CUR.p), e=(o.ev||[]).find(x=>x.id===CUR.q); if(!e) return;
  const el=$('view'); if(el && (e.ph||[]).length){
    el.style.gridTemplateColumns = e.ph.length===1?'1fr':'1fr 1fr';
    for(const k of e.ph){ const d=await IDB.get(k); if(d){ const i=new Image(); i.src=d; i.style.aspectRatio='auto'; el.appendChild(i);} } }
  $('btnEvDel').onclick=()=>ask('يُحذف الشاهد وصوره.',()=>{
    (e.ph||[]).forEach(p=>IDB.del(p)); o.ev=o.ev.filter(x=>x.id!==e.id); save(); go(backOf(CUR.p)); toast('تم حذف الشاهد'); });
}


/* ---- الاستبانات ---- */
async function bindSurveys(){
  if(!API()) return;
  const nw=$('btnSvNew'); if(nw) nw.onclick=newSurvey;
  const box=$('svList'); if(!box) return;
  try{
    const list = await run('mySurveys', S.code);
    box.innerHTML = list.length
      ? `<div class="card p0">${list.map(s=>`<button class="row" data-sv="${esc(s.id)}">
          <div class="t"><b>${esc(s.question)}</b><span>${s.count} ردّاً · تنتهي ${esc(s.expires)}</span></div>
          <span class="ch">›</span></button>`).join('')}</div>`
      : `<div class="empty"><div class="big">▦</div>ما عندك استبانات.<br>اضغطي «+ جديدة».</div>`;
    box.querySelectorAll('[data-sv]').forEach(b=>b.onclick=()=>go('survey',b.dataset.sv));
  }catch(e){ box.innerHTML=`<div class="note"><b>ما قدر يوصل للجداول</b>${esc(e.message)}</div>`; }
}
function newSurvey(){
  sheet(`<label>السؤال</label><input id="svQ" placeholder="مثال: تعرفين مكان أقرب طفاية حريق؟">
    <label>الخيارات</label>
    <div class="chips" id="svOpts">
      <button class="chip on" data-o="نعم|لا">نعم / لا</button>
      <button class="chip" data-o="نعم|إلى حد ما|لا">ثلاثة خيارات</button>
      <button class="chip" data-o="ممتاز|جيد جداً|جيد|ضعيف">تقدير</button>
    </div>
    <button class="btn" id="svOk">أنشئي الاستبانة</button><button class="btn g" id="sNo">رجوع</button>`);
  let opts='نعم|لا';
  const o=$('svOpts');
  o.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{
    o.querySelectorAll('[data-o]').forEach(x=>x.classList.remove('on'));
    b.classList.add('on'); opts=b.dataset.o; });
  $('sNo').onclick=closeSheet;
  $('svOk').onclick=async()=>{
    const q=$('svQ').value.trim(); if(!q) return toast('اكتبي السؤال.',1);
    closeSheet();
    try{ const d=await run('newSurvey', S.code, q, opts.split('|'));
      toast('تم إنشاء الاستبانة'); go('survey', d.id); }
    catch(e){ toast(e.message,1); }
  };
}
async function bindSurvey(){
  const box=$('svOne'); if(!box || !API()) return;
  try{
    const r = await run('results', S.code, CUR.p);
    const link = svLink(r.id);
    const top = Math.max(1, Math.max(...r.options.map(o=>r.counts[o]||0)));
    box.innerHTML = `
      <div class="card"><b>${esc(r.question)}</b>
        <p class="mut sm" style="margin:6px 0 0">${r.total} ردّاً</p></div>
      <div class="card">${r.options.map(o=>`
        <div style="margin-bottom:9px"><div style="display:flex;justify-content:space-between;font-size:15px">
          <span>${esc(o)}</span><b>${r.counts[o]||0}${r.total?' · '+Math.round((r.counts[o]||0)/r.total*100)+'٪':''}</b></div>
          <div class="pg"><i style="width:${Math.round((r.counts[o]||0)/top*100)}%"></i></div></div>`).join('')}
      </div>
      <div class="card"><label>رابط الاستبانة</label>
        <input id="svUrl" value="${esc(link)}" dir="ltr" readonly>
        <div class="bar"><button class="btn sm" id="svCopy">نسخ الرابط</button>
        <button class="btn o sm" id="svWa">إرسال واتساب</button></div>
        <p class="mut sm" style="margin:0">افتحيه على جهاز الطالبات، أو اعرضيه على الشاشة، أو أرسليه لمجموعة الفصل.</p></div>
      <div class="note">خذي لقطة شاشة لهذه النتيجة وأرفقيها شاهداً للرقم في تقريرك.</div>`;
    $('svCopy').onclick=async()=>{ try{ await navigator.clipboard.writeText(link); toast('تم النسخ'); }
      catch(e){ $('svUrl').select(); toast('حدّديه وانسخيه',1); } };
    $('svWa').onclick=()=>window.open('https://wa.me/?text='+encodeURIComponent(r.question+'\n'+link),'_blank');
  }catch(e){ box.innerHTML=`<div class="note"><b>ما قدر يحمّل النتيجة</b>${esc(e.message)}</div>`; }
}

/* ============ التقارير ============ */
const LOGO = 'moe-logo.svg';
function today(){ const d=new Date(); return d.getDate()+'/'+(d.getMonth()+1)+'/'+d.getFullYear(); }
function rhd(){ const p=S.profile; return `<div class="rhd"><img src="${LOGO}" alt="شعار وزارة التعليم">
  <div class="l">المملكة العربية السعودية<br>وزارة التعليم<br>${esc(p.dept)}<br>${esc(p.school)}</div></div>`; }
function sig(){ const p=S.profile; return `<div class="sig">
  <div>${esc(p.name)}<i>الموظفة</i></div><div>${esc(p.principal||'مديرة المدرسة')}<i>مديرة المدرسة · التوقيع والختم</i></div></div>`; }

async function imgs(ev){
  let h='';
  for(const e of (ev||[])){
    h += `<p style="margin:10px 0 2px"><b>${esc(e.title)}</b> <span class="mut" style="font-size:13px">${esc(e.date||'')}</span></p>`;
    if(e.note) h += `<p style="font-size:14px;margin:0 0 4px">${esc(e.note)}</p>`;
    if(e.url) h += `<p class="lnk">${esc(e.url)}</p>`;
    const ph=[]; for(const k of (e.ph||[])){ const d=await IDB.get(k); if(d) ph.push(d); }
    if(ph.length){ const n=e.layout===1?1:(e.layout===4?4:2);
      h += `<div class="ig n${n}">${ph.map(d=>d.startsWith('data:application/pdf')
        ? `<div style="padding:16px;border:1px solid #9AAEA7;border-radius:5px;font-size:14px">ملف PDF مرفق</div>`
        : `<img src="${d}">`).join('')}</div>`; }
  }
  return h || '<p class="mut">لا توجد شواهد.</p>';
}

async function printIt(what){
  const r = $('rep'); r.innerHTML = '<div class="wrap"><div class="card">يجهّز التقرير…</div></div>';
  r.style.display='block';
  let html='';
  if(what==='final') html = await repFinal();
  else if(what.startsWith('goal:')) html = await repGoal(what.slice(5));
  else if(what.startsWith('prog:')) html = await repProg(what.slice(5));
  r.innerHTML = `<div class="hd"><button class="bk" id="rClose">›</button><h1>معاينة<span class="sub">اضغطي طباعة ثم «حفظ كـ PDF»</span></h1>
    <button class="act" id="rPrint">طباعة</button></div><div class="doc">${html}</div>`;
  A.querySelectorAll('#app>*:not(#rep)').forEach(el=>el.classList.add('hide'));
  window.scrollTo(0,0);
  $('rClose').onclick=()=>{ r.style.display='none'; r.innerHTML='';
    A.querySelectorAll('#app>*').forEach(el=>el.classList.remove('hide')); };
  $('rPrint').onclick=()=>window.print();
}

async function repFinal(){
  const p=S.profile, k=kind(), list=items();
  let h = `<div class="pp">${rhd()}<h1>${k==='admin'?'ملف الأهداف والجدارات وتوثيقها':'ملف شواهد الأداء الوظيفي'}</h1>
    <p style="text-align:center;font-size:17px">${esc(p.name)}<br>${esc(p.school)} · دورة الأداء ${CY()}</p>
    <table style="margin-top:20px"><tr><th>الاسم</th><td>${esc(p.name)}</td></tr>
    <tr><th>المدرسة</th><td>${esc(p.school)}</td></tr><tr><th>إدارة التعليم</th><td>${esc(p.dept)}</td></tr>
    <tr><th>الوظيفة</th><td>${esc((D.jobs.find(j=>j.id===p.job)||{}).name||'')}</td></tr>
    <tr><th>دورة الأداء</th><td>${CY()}</td></tr><tr><th>تاريخ الإعداد</th><td>${today()}</td></tr></table>${sig()}</div>`;

  // ملخص
  h += `<div class="pp"><h2>${k==='admin'?'ملخص الأهداف':'ملخص العناصر'}</h2><table class="sum">
    <tr><th>#</th><th>${k==='admin'?'الهدف':'العنصر'}</th>${k==='admin'?'<th>المعيار</th><th>المستهدف</th><th>المنجز</th>':''}
    <th>الوزن</th><th>شواهد</th></tr>
    ${list.map((g,i)=>`<tr><td>${i+1}</td><td>${esc(g.text||g.n)}</td>
      ${k==='admin'?`<td>${esc(g.criterion)}</td><td>${esc(g.target||'—')}</td><td>${esc(g.done||'—')}</td>`:''}
      <td>${esc(g.weight||g.w)}٪</td><td>${evCount(g.ev)}</td></tr>`).join('')}
    <tr><th colspan="${k==='admin'?5:2}">المجموع</th><th>${k==='admin'?goalsWeight():list.reduce((a,e)=>a+(+e.w||0),0)}٪</th>
      <th>${list.reduce((a,g)=>a+evCount(g.ev),0)}</th></tr></table>
    ${k==='admin'?`<h2 style="margin-top:16px">الجدارات</h2><table><tr><th>الجدارة</th><th>الوزن</th><th>المستوى</th><th>الشواهد</th></tr>
      ${D.comps.map(c=>{const st=S.comps[c.k]||{};return `<tr><td>${esc(c.n)}</td><td>${c.w}٪</td><td>${st.level||'—'}</td><td>${evCount(st.ev)}</td></tr>`}).join('')}</table>`:''}</div>`;

  // صفحة لكل هدف/عنصر
  for(let i=0;i<list.length;i++){ const g=list[i];
    h += `<div class="pp">${rhd()}<h2>${k==='admin'?'الهدف':'العنصر'} ${i+1}: ${esc(g.text||g.n)}</h2>
      <table>${k==='admin'?`<tr><th>معيار القياس</th><td>${esc(g.criterion)}</td><th>المعدل</th><td>${esc(g.rate||'—')}</td></tr>
        <tr><th>الوزن</th><td>${esc(g.weight||0)}٪</td><th>المستهدف</th><td>${esc(g.target||'—')}</td></tr>
        <tr><th>المنجز</th><td>${esc(g.done||'—')}</td><th>نسبة الإنجاز</th><td>${g.target?pct(+g.done||0,+g.target||0)+'٪':'—'}</td></tr>`
        :`<tr><th>الوزن</th><td>${esc(g.w)}٪</td><th>عدد الشواهد</th><td>${evCount(g.ev)}</td></tr>`}</table>
      ${g.value?`<h2>أبرز الأرقام والقيمة المضافة</h2><p>${esc(g.value)}</p>`:''}
      <h2>الشواهد</h2>${await imgs(g.ev)}</div>`; }

  // الجدارات
  if(k==='admin') for(const c of D.comps){ const st=S.comps[c.k]||{};
    h += `<div class="pp">${rhd()}<h2>جدارة ${esc(c.n)} · ${c.w}٪</h2>
      <p style="font-size:14px">${esc(c.d)}</p>
      <table><tr><th>المستوى</th><td>${st.level||'—'}</td></tr>
      <tr><th>وصف المستوى</th><td>${esc(c.L[(st.level||4)-1])}</td></tr>
      <tr><th>الموقف</th><td>${esc(st.situation||'—')}</td></tr>
      <tr><th>ما قمتُ به</th><td>${esc(st.action||'—')}</td></tr>
      <tr><th>النتيجة</th><td>${esc(st.result||'—')}</td></tr></table>
      <h2>الشواهد</h2>${await imgs(st.ev)}</div>`; }

  // المبادرات
  if(S.inits.length){ h += `<div class="pp">${rhd()}<h2>المبادرات والمهام الإضافية</h2>`;
    for(const i of S.inits){ h += `<h2 style="background:none;padding:0;font-size:17px">${esc(i.t)}</h2>
      ${i.d?`<p style="font-size:14px">${esc(i.d)}</p>`:''}${await imgs(i.ev)}`; }
    h += sig()+`</div>`; }
  else h = h.replace(/<\/div>$/,'')+sig()+'</div>';
  return h;
}

async function repGoal(id){
  const g=S.goals.find(x=>x.id===id); if(!g) return 'لا يوجد';
  return `<div class="pp">${rhd()}<h1>تقرير هدف</h1>
    <h2>${esc(g.text)}</h2>
    <table><tr><th>معيار القياس</th><td>${esc(g.criterion)}</td><th>المعدل</th><td>${esc(g.rate||'—')}</td></tr>
    <tr><th>الوزن</th><td>${esc(g.weight||0)}٪</td><th>المستهدف</th><td>${esc(g.target||'—')}</td></tr>
    <tr><th>المنجز</th><td>${esc(g.done||'—')}</td><th>نسبة الإنجاز</th><td>${g.target?pct(+g.done||0,+g.target||0)+'٪':'—'}</td></tr></table>
    ${g.value?`<h2>أبرز الأرقام والقيمة المضافة</h2><p>${esc(g.value)}</p>`:''}
    <h2>الشواهد</h2>${await imgs(g.ev)}${sig()}</div>`;
}

async function repProg(id){
  const p=S.programs.find(x=>x.id===id); if(!p) return 'لا يوجد';
  const diff=(+p.post||0)-(+p.pre||0);
  let h = `<div class="pp">${rhd()}<h1>تقرير برنامج</h1><h2>${esc(p.f0||'بدون عنوان')}</h2>
    <table><tr><th>الفئة المستهدفة</th><td>${esc(p.aud||'—')}</td><th>عدد المستفيدات</th><td>${esc(p.count||'—')}</td></tr>
    <tr><th>التاريخ</th><td>${esc(p.date||'—')}</td><th>المكان</th><td>${esc(p.place||'—')}</td></tr></table>
    <h2>قياس الأثر</h2><table><tr><th>المقياس</th><td colspan="3">${esc(p.what||'—')}</td></tr>
    <tr><th>قبل</th><td>${esc(p.pre||'—')}٪</td><th>بعد</th><td>${esc(p.post||'—')}٪</td></tr>
    <tr><th>الفرق</th><td colspan="3">${diff>0?'+':''}${diff} نقطة مئوية</td></tr></table>`;
  D.reportElements.forEach((t,i)=>{ if(i===0||(i>=4&&i<=5)) return; const v=p['e'+i];
    if(v) h += `<h2>${esc(t)}</h2><p>${esc(v).replace(/\n/g,'<br>')}</p>`; });
  return h + sig() + '</div>';
}

/* ============ بيانات تجريبية ============ */
function seedDemo(k){
  const p=S.profile;
  p.school='الابتدائية السادسة عشر'; p.dept='إدارة تعليم منطقة حائل'; p.principal='البندري السبهان';
  if(k==='admin'){
    p.name='مشاعل اللحيدان'; p.cycle='g'; setJob('admin');
    S.goals=[
      {id:uid(),text:'إعداد بيان شهري للخدمات المقدمة في نظام فارس (اعتماد الإجازات والخدمات الأخرى)',criterion:'بيان',rate:'شهري',target:'9',weight:20,done:'7',value:'',ev:[]},
      {id:uid(),text:'إعداد بيان شهري بمهام منصة مدرستي المنفذة',criterion:'بيان',rate:'شهري',target:'9',weight:25,done:'8',value:'',ev:[]},
      {id:uid(),text:'إعداد بيان فصلي للمهام المنفذة لسجل الوارد والبريد الإلكتروني',criterion:'بيان',rate:'فصلي',target:'2',weight:20,done:'1',value:'',ev:[]},
      {id:uid(),text:'إعداد بيان فصلي عن المشاركة بتنفيذ أعمال الإشراف اليومي',criterion:'بيان',rate:'فصلي',target:'2',weight:10,done:'1',value:'',ev:[]},
      {id:uid(),text:'إعداد تقرير سنوي يوضح منجزات إدارة المدرسة',criterion:'تقرير',rate:'سنوي',target:'1',weight:10,done:'0',value:'',ev:[]},
      {id:uid(),text:'إعداد بيان سنوي بتصدير الخطابات والاستمارات والروابط الإلكترونية',criterion:'بيان',rate:'سنوي',target:'1',weight:15,done:'1',value:'',ev:[]}
    ];
    S.comps.resp={level:4,situation:'تعميم عاجل باعتماد إجازات المنسوبات قبل إقفال الشهر بيومين.',
      action:'راجعتُ الطلبات واحدة واحدة وتواصلتُ مع المتأخرات واعتمدتُها قبل الإقفال.',
      result:'اعتُمدت الطلبات كلها في وقتها ولم تتأخر أي موظفة.',ev:[]};
    S.inits=[{id:uid(),t:'لوحة المنضبطات',d:D.initiatives[0].d,on:true,ev:[]}];
  } else {
    p.name='معلمة تجريبية'; p.cycle='h'; setJob('teacher');
  }
}

/* ============ الإقلاع ============ */
load();
window.addEventListener('hashchange',route);
route();
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
