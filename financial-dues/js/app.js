'use strict';
/* ===== التشغيل ===== */
const SAVEDPAGE=!!document.querySelector('#main').children.length, LOST=!SHEL&&document.documentElement.hasAttribute('data-copyid'); /* صفحة محفوظة من المتصفح، أو نسخة مشاركة أُزيلت بياناتها */
const SHELL=takeShell(); /* هنا تكون كل ملفات النظام محمّلة ولم يُرسم شيء بعد */
const NAV=[['التحليل',[['dash','لوحة المعلومات التنفيذية','<rect x="4" y="4" width="7" height="9"/><rect x="13" y="4" width="7" height="5"/><rect x="13" y="11" width="7" height="9"/><rect x="4" y="15" width="7" height="5"/>'],['sum','الملخص الموحد','<path d="M4 6h16M4 12h16M4 18h10"/>'],['all','تفاصيل المستحقات الموحدة','<rect x="4" y="4" width="16" height="16"/><path d="M4 10h16M10 10v10"/>'],['fa','أوامر صرف بلا سيولة','<path d="M6 3h9l3 3v15H6zM9 11h6M9 15h6"/>'],['fb','مستحقات بدون أوامر صرف','<path d="M6 3h9l3 3v15H6zM9 13l6 0"/>'],['ctr','تحليل المقاولين','<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>'],['con','تحليل العقود','<path d="M7 3h10v18H7zM10 8h4M10 12h4M10 16h2"/>'],['itm','تحليل البنود المالية','<path d="M4 7h16M4 12h16M4 17h16M8 4v16"/>'],['pri','ترتيب أولوية الصرف','<path d="M6 20V10M12 20V4M18 20v-7"/>']]],
 ['البيانات',[['upd','تحديث البيانات','<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>'],['ra','البيانات الأصلية للملف الأول','<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/>'],['rb','البيانات الأصلية للملف الثاني','<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/>']]],
 ['الإدارة',[['set','الإعدادات','<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'],['ver','سجل الإصدارات','<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'],['guide','دليل الاستخدام','<path d="M12 6c-2-1.5-5-2-8-1.5V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5zM12 6v13.5"/>']]]];
const TITLE=Object.fromEntries(NAV.flatMap(g=>g[1]).map(x=>[x[0],x[1]]));
const noEdits=()=>({add:[],mod:{},del:{},seq:0});
function fresh(){ return {raw:{A:null,B:null},map:{},set:{items:[]},log:[],updated:null,prev:{},edits:noEdits(),pri:{}}; }
const isObj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
function okD(o){ return isObj(o)&&isObj(o.raw)&&isObj(o.set)&&Array.isArray(o.log)&&['A','B'].every(s=>o.raw[s]===null||o.raw[s]===undefined||(Array.isArray(o.raw[s].head)&&Array.isArray(o.raw[s].rows)&&o.raw[s].rows.every(Array.isArray)&&Array.isArray(o.raw[s].rn)&&o.raw[s].rn.length===o.raw[s].rows.length)); }
const priMap=o=>Object.fromEntries(Object.entries(isObj(o)?o:{}).filter(([k,x])=>/^[AB]:/.test(k)&&x&&PRI.includes(x.p)).map(([k,x])=>[k,{p:x.p,w:String(x.w??''),t:x.t}]));
/* يكمل النواقص في البيانات المحفوظة أو النسخة المستعادة. تُسقط إعدادات التقييم الآلي والبيانات الافتراضية من النسخ السابقة */
function norm(o){ const set={items:Array.isArray(o.set.items)?o.set.items.filter(isObj):[]}; if(o.demo) return {...fresh(),set};
  const E=isObj(o.edits)?o.edits:{}, raw={A:null,B:null}, map={}; for(const s of ['A','B']) if(o.raw[s]){ raw[s]={...o.raw[s],head:o.raw[s].head.map(x=>String(x??'')),hrow:+o.raw[s].hrow||1,rn:o.raw[s].rn.map(Number)}; map[s]={...autoMap(raw[s].head,s),...((o.map||{})[s]||{})}; }
  return {raw,map,set,rev:+o.rev||0,log:o.log.filter(isObj),updated:o.updated||null,prev:isObj(o.prev)?o.prev:{},edits:{add:(Array.isArray(E.add)?E.add:[]).filter(a=>a&&TYPES[a.src]&&a.key),mod:E.mod||{},del:E.del||{},seq:+E.seq||0},pri:priMap(o.pri)}; }
/* نسخة مشاركة لم تُعدَّل بعد لا تحتاج حفظًا محليًا: بياناتها داخل الملف */
let sv, base0=null, last=null; function flush(){ clearTimeout(sv); sv=0; const was=V.auto, now=JSON.stringify(D); if(now===last) return; if(base0!==null){ if(now===base0) return; base0=null; D.origin={name:SHARE.name}; }
  try{ localStorage.setItem(KEY,JSON.stringify(D)); V.auto=true; last=JSON.stringify(D); }catch{ try{ localStorage.setItem(KEY,JSON.stringify({...D,prev:{}})); V.auto=true; }catch{ V.auto=false; if(was) toast('تعذر الحفظ على هذا الجهاز: مساحة المتصفح ممتلئة أو الحفظ معطل. صدّروا نسخة مشاركة قبل الإغلاق.',1); } } }
/* الحفظ فوري بعد كل عملية: التأخير كان يضيّع آخر تعديل إن أُغلق المتصفح مباشرة. أثناء الكتابة فقط يُؤجل لحظة */
/* حذف كل ما يخص النظام: المتصفح ونسخ المشاركة المعدّلة والذاكرة. ولا يُكتب بعده شيء حتى تُرفع بيانات جديدة */
function clearMemory(){ clearTimeout(sv); sv=0; base0=null; D=fresh(); V.f=F0(); V.pend={}; V.before=null; V.imp=null; V.sort={}; V.more={}; HIST.length=0; recompute(); last=JSON.stringify(D); $('#dlg').innerHTML=''; if($('#dlg').open) $('#dlg').close(); go('upd'); }
function purge(){ let left=1; try{ const keys=()=>Object.keys(localStorage).filter(k=>k===KEY0||k.startsWith(KEY0+':')); keys().forEach(k=>localStorage.removeItem(k)); left=keys().length; }catch{} clearMemory(); return !left; }
const save=()=>flush(), saveSoon=()=>{ clearTimeout(sv); sv=setTimeout(flush,150); };
function recompute(){ for(const s of ['A','B']) if(D.raw[s]&&!D.map[s]) D.map[s]=autoMap(D.raw[s].head,s); M=compute(D); }
/* ما يُعاد إليه التركيز بعد إعادة الرسم */
const focusRef=e=>!e||e===document.body?null:e.id?'#'+CSS.escape(e.id):['pri','why','f','w','map','sort'].filter(k=>e.dataset&&e.dataset[k]!==undefined).map(k=>`[data-${k}="${CSS.escape(e.dataset[k])}"]`)[0];
let shown='';
const bandHtml=P=>`${P.big?`<img class="pt0" src="${IMG.white}" alt="">`:''}<div class="eb"><span>${P.eye}</span><span class="meta"><i>الإصدار ${VER}</i><i>تاريخ الإصدار ${fmtD(VDATE)}</i><i>${isEmpty()?'لم تُرفع بيانات بعد':`آخر تحديث للبيانات ${fmtDT(D.updated)}`}</i></span></div><div class="ti"><div><h1 class="${P.big?'big':''}">${P.h1}</h1></div>${P.sub?`<p>${P.sub}</p>`:''}</div>${P.top||''}`;
function render(){ pruneF(); dirty=false; const same=shown===V.tab, act=same?focusRef(document.activeElement):null, sc=same?[...document.querySelectorAll('[data-tw]')].map(e=>[e.dataset.tw,e.scrollLeft,e.scrollTop]):[], y=scrollY;
  T=[]; const P=isEmpty()&&NEEDS.includes(V.tab)?emptyPage(V.tab):PAGES[V.tab]();
  $('#nav').innerHTML=NAV.map(([g,a])=>`<p class="ng">${g}</p>`+a.map(([k,l,ic])=>`<button data-tab="${k}" ${V.tab===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span>${l}</span></button>`).join('')).join('');
  $('#band').removeAttribute('style'); $('#band').innerHTML=bandHtml(P);
  $('#main').innerHTML=P.body; $('#demo').hidden=!isEmpty(); document.title=TITLE[V.tab]+' | '+APP; shown=V.tab;
  sc.forEach(([id,l,t])=>{ const e=document.querySelector(`[data-tw="${id}"]`); if(e){ e.scrollLeft=l; e.scrollTop=t; } });
  if(same){ scrollTo(0,y); if(act) document.querySelector(act)?.focus({preventScroll:true}); } save(); }
/* سجل التنقل في المتصفح لا يحمل أسماء ولا أرقام عقود: التصفية تبقى في ذاكرة الصفحة فقط */
const HIST=[]; function remember(how){ HIST.push({...V.f}); try{ history[how]({tab:V.tab,i:HIST.length-1},''); }catch{} }
function go(tab,f){ if(f) V.f={...F0(),...f}; V.tab=tab; V.more={}; render(); scrollTo(0,0); remember('pushState'); }
let tt; function toast(t,bad){ const e=$('#toast'); e.textContent=t; e.className='on'+(bad?' bad':''); clearTimeout(tt); tt=setTimeout(()=>e.className='',4200); }
function dl(blob,name){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); }
const stamp=()=>{ const d=new Date(); return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-'); };
const noData=()=>isEmpty()&&(toast('لا بيانات بعد. ارفعوا ملفًا أولًا',1),true);
/* ===== التصدير: من تعريف الجداول نفسها، فيطابق المعروض ===== */
const xv=(c,r)=>{ const v=c.exp?c.exp(r):colV(c,r); return v===null||v===undefined?'':typeof v==='number'?(c.t==='money'?r2(v):v):typeof v==='string'?v:String(v); };
const sheet=(name,cols,rows)=>{ cols=cols.filter(c=>c&&c.x!==0); return {name:name.slice(0,31),head:cols.map(c=>c.le||c.l),rows:rows.map(r=>cols.map(c=>xv(c,r))),money:cols.map((c,i)=>c.t==='money'?i:-1).filter(i=>i>=0)}; };
const uniqNames=a=>{ const s=new Set(); return a.map(x=>{ let n=x.name,i=2; while(s.has(n)) n=x.name.slice(0,28)+' '+i++; s.add(n); return {...x,name:n}; }); };
function sheetsAll(){ const R=M.recs, h=R.filter(isHigh), sum=a=>r2(sumOf(a)), A=R.filter(r=>r.src==='A'), B=R.filter(r=>r.src==='B'), k=counts(R), keepT=T; T=[];
  ctrTable('x1',R); conTable('x2',R); itmTable('x3',R); const an=T.map(t=>sheet(t.name,t.cols,t.rows)); T=keepT;
  return [{name:'الملخص التنفيذي',head:['المؤشر','القيمة'],rows:[['إجمالي قيمة المستحقات (ر.س)',sum(R)],['إجمالي عدد المستحقات',R.length],['عدد العقود',k.con],['عدد المقاولين',k.ctr],['أوامر صرف بلا سيولة (ر.س)',sum(A)],['مستحقات معتمدة بلا أوامر صرف (ر.س)',sum(B)],['أولوية حرجة أو عالية، تحديد يدوي (ر.س)',sum(h)],...PRI.map(p=>[`عدد المستحقات: ${p}`,R.filter(r=>r.pri===p).length]),['الإصدار',VER],['آخر تحديث للبيانات',fmtDT(D.updated)]]},
   sheet('تفاصيل المستحقات',detailCols(1),R),...an,
   sheet('ترتيب أولوية الصرف',[C.pri,C.why,C.uid,C.type,C.ctr,C.conNo,C.conRef,C.item,C.value,dateCol()],[...R].sort(byPri)),
   {name:'التعديلات اليدوية',head:['العملية','المعرف','المقاول','القيمة (ر.س)','أولوية الصرف','سبب الأولوية','الوقت'],rows:editRows().map(x=>[x.a,x.r?.uid||'',x.r?.contractor||'',x.r?.value??'',x.r?.pri||'',x.r?whyT(x.r):'',fmtDT(x.t)]),money:[3]},
   ...['A','B'].filter(s=>D.raw[s]).map(s=>({name:s==='A'?'البيانات الأصلية 1':'البيانات الأصلية 2',head:D.raw[s].head,rows:D.raw[s].rows}))]; }
const csvCell=v=>{ let s=String(v); if(typeof v!=='number'&&/^([=+@\t]|-(?!\d|$))/.test(s)) s="'"+s; return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s; };
const csv=s=>new Blob(['\ufeff'+[s.head,...s.rows].map(r=>r.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
/* ===== الرفع: قراءة، ثم معاينة، ثم اعتماد ===== */
async function upload(src,file){
  try{ if(file.size>40e6) throw Error('حجم الملف أكبر من 40 ميجابايت'); const raw=rawFrom(await readXlsx(await file.arrayBuffer()),file.name); if(!raw.rows.length) throw Error('لا توجد صفوف بيانات تحت العناوين');
    const t=detectType(raw.head); if(t&&t!==src&&confirm(`يبدو أن هذا الملف هو ${SRCN[t]} (${FILEN[t]}) وليس ${SRCN[src]}. هل تريدون وضعه في خانة ${SRCN[t]}؟\nاضغطوا «إلغاء» لإبقائه في الخانة التي اخترتموها.`)) src=t;
    /* ربط يدوي سابق لعمود تغير اسمه يُستخدم إن وُجد العمود نفسه */
    const m=autoMap(raw.head,src), old=D.map[src], R=D.raw[src]; if(old&&R) for(const k in m) if(m[k]<0&&old[k]>=0){ const h=R.head[old[k]], i=raw.head.findIndex(x=>x&&HK(x)===HK(h)); if(i>=0&&!Object.values(m).includes(i)) m[k]=i; }
    V.pend[src]={raw,map:m}; go('upd'); toast(`قُرئ ${SRCN[src]}. راجعوا المعاينة ثم اعتمدوها.`);
  }catch(x){ toast('تعذر قراءة الملف: '+x.message,1); } }
const mine=(o,s)=>Object.fromEntries(Object.entries(o).filter(([k])=>k.startsWith(s+':'))), other=(o,s)=>Object.fromEntries(Object.entries(o).filter(([k])=>!k.startsWith(s+':')));
const nEdits=s=>Object.keys(mine(D.edits.mod,s)).length+Object.keys(mine(D.edits.del,s)).length;
function approve(){ const ps=['A','B'].filter(s=>V.pend[s]), ne=ps.reduce((t,s)=>t+nEdits(s),0);
  if(ne&&!confirm(`يوجد ${ne} من التعديلات والحذف اليدوي على الصفوف الحالية، ويلغيها الملف الجديد لأن صفوفه مختلفة. الأولوية وسببها لا تُلغى للمستحقات المطابقة، ويمكن استعادة الكل بإلغاء آخر تحديث. هل تريدون المتابعة؟`)) return;
  D.updated=new Date().toISOString();
  for(const s of ps){ const {raw,map}=V.pend[s], P=planSwap(D,s,raw,map), E=D.edits;
    D.prev[s]={raw:D.raw[s]||null,map:D.map[s]||null,edits:{mod:mine(E.mod,s),del:mine(E.del,s),add:E.add.filter(a=>a.src===s)},pri:mine(D.pri,s)};
    D.raw[s]=raw; D.map[s]=map; E.mod=other(E.mod,s); E.del=other(E.del,s); E.add=[...E.add.filter(a=>a.src!==s),...P.add]; D.pri={...other(D.pri,s),...P.pri};
    D.log.unshift({t:D.updated,src:s,a:'اعتماد ملف',f:raw.file,n:raw.rows.length,v:r2(sumOf(P.news))}); }
  V.pend={}; recompute(); go('upd'); toast('اعتُمدت البيانات وتحدّث التحليل'); }
function undo(s){ const p=D.prev[s], ne=nEdits(s); if(!p) return; if(!confirm(`إلغاء آخر تحديث على ${SRCN[s]} والعودة إلى البيانات السابقة؟${ne?` تُلغى ${ne} من التعديلات والحذف التي أُجريت بعده.`:''}`)) return;
  const P=planSwap(D,s,p.raw,p.map||{}), pe=p.edits||noEdits(), old={...(p.pri||{})}, E=D.edits; P.cleared.forEach(k=>delete old[k]);
  D.raw[s]=p.raw; D.map[s]=p.map||undefined; E.mod={...other(E.mod,s),...pe.mod}; E.del={...other(E.del,s),...pe.del};
  const keys=new Set(P.add.map(a=>a.key)); E.add=[...E.add.filter(a=>a.src!==s),...P.add,...pe.add.filter(a=>!keys.has(a.key))]; D.pri={...other(D.pri,s),...old,...P.pri};
  delete D.prev[s]; D.updated=isEmpty()?null:new Date().toISOString(); D.log.unshift({t:new Date().toISOString(),src:s,a:'إلغاء آخر تحديث',f:p.raw?p.raw.file:'',n:p.raw?p.raw.rows.length:0,v:''}); recompute(); render(); toast('أُعيدت البيانات السابقة'); }
/* ===== الأحداث ===== */
const pageName=()=>TITLE[V.tab].replace(/\s+/g,'_')+'_'+stamp();
const doPrint=()=>setTimeout(()=>print(),150);
const ACT={ clear(){V.f=F0();render();}, close(){$('#dlg').close();}, addClaim(){ if(noData()) return; editForm(null,D.raw.A?'A':'B'); },
  approve, cancelPend(){ V.pend={}; render(); toast('أُلغيت المعاينة ولم تتغير البيانات'); },
  clearEdits(){ if(!confirm('إلغاء كل الإضافات والتعديلات والحذف اليدوي والعودة إلى البيانات كما وردت في الملفات؟ لا تتأثر أولويات المستحقات الموجودة في الملفات.')) return; D.edits.add.forEach(a=>delete D.pri[a.key]); D.edits={...noEdits(),seq:D.edits.seq}; D.log.unshift({t:new Date().toISOString(),src:'',a:'إلغاء كل التعديلات اليدوية',f:'',n:0,v:''}); recompute(); render(); toast('أُلغيت التعديلات'); },
  clearPri(){ if(!confirm('مسح كل الأولويات وأسبابها التي حُددت يدويًا في هذا النظام؟ لا يمكن التراجع عن هذه الخطوة.')) return; D.pri={}; D.log.unshift({t:new Date().toISOString(),src:'',a:'مسح كل الأولويات اليدوية',f:'',n:0,v:''}); recompute(); render(); toast('مُسحت الأولويات اليدوية'); },
  saveNow, printDash(){ if(noData()) return; go('dash'); doPrint(); },
  expPage(){ if(noData()) return; dl(writeXlsx(uniqNames(T.map(t=>sheet(t.name,t.cols,t.rows)))),pageName()+'.xlsx'); },
  csvAll(){ if(noData()) return; dl(csv(sheet('x',detailCols(1),M.recs)),`تفاصيل_المستحقات_${stamp()}.csv`); },
  expAll(){ if(noData()) return; dl(writeXlsx(sheetsAll()),`المستحقات_المالية_${VER}_${stamp()}.xlsx`); },
  bak(){ if(noData()) return; const n=`نسخة_المستحقات_المالية_${stamp()}`; dl(new Blob([JSON.stringify(payload(n,+D.rev||0))],{type:'application/json'}),n+'.json'); },
  doImport, undoImport,
  wipe(){ if(!confirm('سيتم حذف جميع البيانات المحلية والتعديلات من هذا الجهاز. هل تريد المتابعة؟')) return; const ok=purge(); toast(!ok?'تعذر حذف كل البيانات. احذفوا بيانات الموقع من إعدادات المتصفح.':SHARE?'حُذفت البيانات المحفوظة في المتصفح. بيانات هذه النسخة تبقى داخل ملفها، ولإزالتها احذفوا الملف نفسه.':'حُذفت جميع البيانات المحلية من هذا الجهاز',!ok); },
  dict(){ D.set.items=$('#dict').value.split('\n').map(l=>l.split(/[|،,]/)).filter(p=>p.length>=2&&clean(p[0])&&clean(p.slice(1).join(' '))).map(p=>({no:clean(p[0]),name:clean(p.slice(1).join(' '))})); recompute(); render(); toast(`حُفظ القاموس: ${plural(D.set.items.length,CI)}`); } };
document.addEventListener('click',e=>{ const t=e.target.closest('[data-tab],[data-act],[data-go],[data-sort],[data-more],[data-tpl],[data-undo],[data-remap],[data-ed],[data-del],[data-rev],[data-ask],[data-share],[data-rmcopy]'); if(!t) return; const d=t.dataset;
  if(d.tab){ if($('#dlg').open) $('#dlg').close(); go(d.tab); } else if(d.act) ACT[d.act]();
  else if(d.go){ const g=JSON.parse(d.go); if(g.f) go(g.tab||'all',{...V.f,...g.f}); else if(g.tab) go(g.tab); }
  else if(d.sort){ const [id,k]=d.sort.split('|'), s=V.sort[id]; V.sort[id]={k,d:s&&s.k===k?-s.d:(d.num!==undefined?-1:1)}; render(); }
  else if(d.more){ V.more[d.more]=1; render(); }
  else if(d.tpl){ const s=d.tpl, i=TPL[s].indexOf('أولوية الصرف'); dl(writeXlsx([{name:s==='A'?'أوامر صرف بلا سيولة':'مستحقات بلا أوامر صرف',head:TPL[s],rows:[],lists:[[i,`"${PRI.join(',')}"`]]}]),`قالب_${s==='A'?'أوامر_صرف_بلا_سيولة':'مستحقات_بلا_أوامر_صرف'}.xlsx`); }
  else if(d.undo) undo(d.undo);
  else if(d.ask) askShare(d.ask); else if(d.share) doShare(d.share,d.html);
  else if(d.rmcopy){ if(!confirm('حذف تعديلات هذه النسخة من هذا الجهاز؟ لا يتأثر ملفها، ويعود إلى محتواه عند تصديره.')) return; localStorage.removeItem(d.rmcopy); render(); toast('حُذفت'); }
  else if(d.ed) editForm(d.ed); else if(d.del) delRec(d.del);
  else if(d.rev){ const [k,key]=d.rev.split(/\|(.*)/), E=D.edits; if(k==='pri') delete D.pri[key]; else if(k==='mod') delete E.mod[key]; else if(k==='add'){ if(!confirm('حذف هذا المستحق المضاف يدويًا نهائيًا؟')) return; E.add=E.add.filter(a=>a.key!==key); delete D.pri[key]; } else delete E.del[key]; recompute(); render(); toast('أُلغي التعديل'); }
  else if(d.remap){ D.map[d.remap]=autoMap(D.raw[d.remap].head,d.remap); recompute(); render(); toast('أُعيد ربط الأعمدة'); } });
document.addEventListener('submit',e=>{ if(e.target.id==='ef'){ e.preventDefault(); saveEdit(e.target); } });
/* سبب الأولوية يُحفظ أثناء الكتابة. وتُعاد الجداول بعد مغادرة الحقل، دون قطع النقر على ما بعده */
let dirty=false, ptr=false; const settle=()=>setTimeout(()=>{ if(dirty&&!ptr&&!document.activeElement?.matches('[data-why],[data-pri]')) render(); },0);
addEventListener('pointerdown',()=>{ptr=true;},true); for(const ev of ['pointerup','pointercancel']) addEventListener(ev,()=>{ ptr=false; settle(); },true); document.addEventListener('focusout',settle);
const onInput=e=>{ const t=e.target; if(t.dataset?.why!==undefined&&t.tagName==='INPUT'){ setPri(t.dataset.why,{w:t.value},1); dirty=true; return; }
  if(t.id==='q'){ if(e.isComposing) return; V.f.q=t.value; const c=t.selectionStart; render(); const n=$('#q'); n.focus(); n.setSelectionRange(c,c); } };
document.addEventListener('input',onInput); document.addEventListener('compositionend',onInput); /* لوحات مفاتيح الجوال تكتب بالتركيب */
/* Ctrl+S يحفظ الواجهة دون البيانات، فيُوجَّه إلى نسخة المشاركة */
document.addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.code==='KeyS'){ e.preventDefault(); if(!isEmpty()&&!$('#dlg').open) askShare('full'); return; } if(e.key==='Enter'&&e.target.dataset?.why!==undefined){ render(); toast('حُفظ سبب الأولوية'); } });
document.addEventListener('change',async e=>{ const t=e.target, d=t.dataset;
  if(d.pri!==undefined){ setPri(d.pri,{p:t.value}); render(); toast(`حُفظت الأولوية: ${t.value}`); }
  else if(d.f!==undefined){ V.f[d.f]=t.value; V.more={}; render(); }
  else if(d.up){ const f=t.files[0]; if(f) await upload(d.up,f); t.value=''; }
  else if(t.id==='esrc') editForm(null,t.value,Object.fromEntries(new FormData(t.form)));
  else if(t.name==='pri') t.className='ps '+PRIK[t.value];
  else if(d.pmap){ const [s,k]=d.pmap.split('|'); V.pend[s].map[k]=+t.value; render(); }
  else if(d.map){ const [s,k]=d.map.split('|'); D.map[s]={...D.map[s],[k]:+t.value}; recompute(); render(); }
  else if(d.imp!==undefined&&t.files[0]){ const f=t.files[0]; await importFile(f); t.value=''; } });
addEventListener('popstate',e=>{ if(e.state&&PAGES[e.state.tab]){ V.tab=e.state.tab; V.f={...F0(),...HIST[e.state.i]}; render(); } });
/* الطباعة تشمل كل صفوف الجداول، لا المعروض منها فقط */
let pm=null; addEventListener('beforeprint',()=>{ if(isEmpty()||pm) return; pm=V.more; V.more=Object.fromEntries(T.map(t=>[t.id,1])); render(); }); addEventListener('afterprint',()=>{ if(pm){ V.more=pm; pm=null; render(); } });
/* حذف البيانات من نافذة أخرى يُفرغ هذه النافذة أيضًا، حتى لا تعيد حفظها */
addEventListener('storage',e=>{ if((e.key===null||e.key===KEY)&&e.newValue===null&&!isEmpty()){ clearMemory(); toast('حُذفت البيانات المحلية من نافذة أخرى'); } });
addEventListener('pagehide',()=>{ if(sv) flush(); }); document.addEventListener('visibilitychange',()=>{ if(document.hidden&&sv) flush(); }); document.addEventListener('focusout',()=>{ if(sv) flush(); });
function tip(e){ const t=e.target.closest?.('[data-tip]'), b=$('#tip'); if(!t){b.style.display='none';return;} b.textContent=t.dataset.tip; b.style.display='block'; const r=t.getBoundingClientRect(), x=e.clientX||r.x+r.width/2, y=e.clientY||r.y; b.style.left=Math.min(innerWidth-b.offsetWidth-8,Math.max(8,x-b.offsetWidth/2))+'px'; b.style.top=Math.max(8,y-b.offsetHeight-12)+'px'; }
document.addEventListener('pointermove',tip); document.addEventListener('focusin',tip);
/* الفتح: تعديلات هذا الجهاز على النسخة إن وُجدت، وإلا فالبيانات التي داخل الملف */
function loadShare(){ D=norm(SHARE.data); D.rev=+SHARE.rev||D.rev; recompute(); base0=JSON.stringify(D); }
(()=>{ let o=null, bad=!!SHEL&&!SHARE; try{ o=JSON.parse(localStorage.getItem(KEY)); }catch{}
  if(SHARE&&(!okD(SHARE.data)||crcOf(SHARE)!==SHARE.crc)) bad=true;
  /* الأولوية: تعديلات هذا الجهاز إن حملت بيانات، ثم البيانات التي داخل الملف، ثم نظام فارغ. فشل أي مصدر ينقل إلى الذي يليه */
  const draw=f=>{ try{ base0=null; f(); recompute(); render(); return true; }catch{ base0=null; return false; } }, has=x=>okD(x)&&(x.raw.A||x.raw.B);
  const inFile=SHARE&&has(SHARE.data);
  (okD(o)&&(!inFile||has(o))&&draw(()=>{ D=norm(o); if(SHARE) D.origin={name:SHARE.name}; }))||(inFile&&draw(loadShare))||draw(()=>{ D=fresh(); });
  if(bad) ask(inFile?'راجعوا أرقام هذه النسخة':'النسخة تالفة',`<p class="flag">${inFile?'تغيّر محتوى الملف بعد تصديره. البيانات معروضة كما وصلت، فقارنوا الإجمالي بالجهاز الأول أو استوردوا الملف الأصلي.':'بيانات المشاركة داخل هذا الملف ناقصة أو تالفة. استوردوا ملف المشاركة الأصلي، أو اطلبوا تصدير نسخة جديدة.'}</p>`,impBtn('استيراد نسخة مشاركة','')); else flush();
  if(LOST) warnLost('lost'); else if(SAVEDPAGE&&isEmpty()) warnLost('saved'); else if(SHARE&&!bad) toast(`فُتحت نسخة مشاركة رقم ${fmtN(+SHARE.rev||1)}، الإصدار ${SHARE.ver}: ${plural(M.recs.length,QL)}. آخر تحديث ${fmtDT(D.updated)}`); remember('replaceState'); })();
