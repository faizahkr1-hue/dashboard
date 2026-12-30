'use strict';
/* ===== التشغيل ===== */
const NAV=[['التحليل',[['dash','لوحة المعلومات التنفيذية','<rect x="4" y="4" width="7" height="9"/><rect x="13" y="4" width="7" height="5"/><rect x="13" y="11" width="7" height="9"/><rect x="4" y="15" width="7" height="5"/>'],['sum','الملخص الموحد','<path d="M4 6h16M4 12h16M4 18h10"/>'],['all','تفاصيل المطالبات الموحدة','<rect x="4" y="4" width="16" height="16"/><path d="M4 10h16M10 10v10"/>'],['fa','أوامر صرف بلا سيولة','<path d="M6 3h9l3 3v15H6zM9 11h6M9 15h6"/>'],['fb','مطالبات بدون أوامر صرف','<path d="M6 3h9l3 3v15H6zM9 13l6 0"/>'],['ctr','تحليل المقاولين','<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>'],['con','تحليل العقود','<path d="M7 3h10v18H7zM10 8h4M10 12h4M10 16h2"/>'],['itm','تحليل البنود المالية','<path d="M4 7h16M4 12h16M4 17h16M8 4v16"/>'],['pri','ترتيب أولوية الصرف','<path d="M6 20V10M12 20V4M18 20v-7"/>']]],
 ['البيانات',[['upd','تحديث البيانات','<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>'],['qa','جودة البيانات','<path d="M12 3l8 4v5c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V7z"/>'],['ra','البيانات الأصلية للملف الأول','<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/>'],['rb','البيانات الأصلية للملف الثاني','<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/>']]],
 ['الإدارة',[['set','إعدادات القالب','<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'],['ver','سجل التحديثات والإصدارات','<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'],['guide','دليل الاستخدام','<path d="M12 6c-2-1.5-5-2-8-1.5V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5zM12 6v13.5"/>']]]];
const TITLE=Object.fromEntries(NAV.flatMap(g=>g[1]).map(x=>[x[0],x[1]]));
function fresh(){ return {raw:{A:null,B:null},map:{},set:DEFSET(),log:[],updated:null,prev:{},edits:{add:[],mod:{},del:{}}}; }
function okD(o){ return o&&o.raw&&o.set&&o.set.w&&Array.isArray(o.log)&&['A','B'].every(s=>o.raw[s]===null||o.raw[s]===undefined||(Array.isArray(o.raw[s].head)&&Array.isArray(o.raw[s].rows)&&o.raw[s].rows.every(Array.isArray)&&Array.isArray(o.raw[s].rn)&&o.raw[s].rn.length===o.raw[s].rows.length)); }
/* يكمل النواقص في البيانات المحفوظة أو النسخة المستعادة. البيانات الافتراضية من نسخة سابقة تُستبعد وتبقى الأوزان والقاموس */
function norm(o){ const d=DEFSET(), num=(x,y)=>Object.fromEntries(Object.keys(y).map(k=>[k,x&&x[k]!==''&&x[k]!=null&&isFinite(x[k])?Math.max(0,Math.min(100,+x[k])):y[k]])), S=o.set;
  const set={w:num(S.w,d.w),pts:num(S.pts,d.pts),th:num(S.th,d.th),minW:num(S,{minW:d.minW}).minW,imp:o.demo?{}:S.imp||{},items:Array.isArray(S.items)?S.items:[]};
  if(o.demo) return {...fresh(),set};
  const E=o.edits||{}, raw={A:null,B:null}; for(const s of ['A','B']) if(o.raw[s]) raw[s]={...o.raw[s],hrow:+o.raw[s].hrow||1,rn:o.raw[s].rn.map(Number),title:Array.isArray(o.raw[s].title)?o.raw[s].title:[]};
  return {raw,map:o.map||{},set,log:o.log,updated:o.updated||null,prev:o.prev||{},edits:{add:(Array.isArray(E.add)?E.add:[]).filter(a=>a&&TYPES[a.src]&&a.key),mod:E.mod||{},del:E.del||{},seq:+E.seq||0}}; }
let sv; const flush=()=>{ clearTimeout(sv); sv=0; const was=V.auto; try{ localStorage.setItem(KEY,JSON.stringify(D)); V.auto=true; }catch{ try{ const p=D.prev; D.prev={}; localStorage.setItem(KEY,JSON.stringify(D)); D.prev=p; V.auto=true; }catch{ V.auto=false; if(was) toast('تعذر الحفظ على هذا الجهاز: مساحة المتصفح ممتلئة أو الحفظ معطل. نزّلوا نسخة احتياطية قبل الإغلاق.',1); } } };
const save=()=>{ clearTimeout(sv); sv=setTimeout(flush,300); };
function recompute(){ for(const s of ['A','B']) if(D.raw[s]&&!D.map[s]) D.map[s]=autoMap(D.raw[s].head,s); M=compute(D); }
function render(){ pruneF(); const P=isEmpty()&&NEEDS.includes(V.tab)?emptyPage(V.tab):PAGES[V.tab](), nq=M.Q.filter(x=>x.lvl==='خطأ').length;
  $('#nav').innerHTML=NAV.map(([g,a])=>`<p class="ng">${g}</p>`+a.map(([k,l,ic])=>`<button data-tab="${k}" ${V.tab===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span>${l}</span>${k==='qa'&&nq?`<i data-tip="فحوصات بها أخطاء">${nq}</i>`:''}</button>`).join('')).join('');
  $('#band').innerHTML=`${P.big?`<img class="pt0" src="${IMG.white}" alt="">`:''}<div class="eb"><span>${P.eye}</span><span class="meta"><i>الإصدار ${VER}</i><i>تاريخ الإصدار ${fmtD(VDATE)}</i><i>${isEmpty()?'لم تُرفع بيانات بعد':`آخر تحديث للبيانات ${fmtDT(D.updated)}`}</i></span></div><div class="ti"><div><h1 class="${P.big?'big':''}">${P.h1}</h1></div>${P.sub?`<p>${P.sub}</p>`:''}</div>${P.top||''}`;
  $('#main').innerHTML=P.body; $('#demo').hidden=!isEmpty(); document.title=TITLE[V.tab]+' | المستحقات المالية'; save(); }
function go(tab,f){ if(f) V.f={...F0(),...f}; V.tab=tab; V.more={}; render(); scrollTo(0,0); try{ history.pushState({tab,f:V.f},''); }catch{} }
let tt; function toast(t,bad){ const e=$('#toast'); e.textContent=t; e.className='on'+(bad?' bad':''); clearTimeout(tt); tt=setTimeout(()=>e.className='',4200); }
function dl(blob,name){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5000); }
const stamp=()=>{ const d=new Date(); return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-'); };
const noData=()=>isEmpty()&&(toast('لا بيانات بعد. ارفعوا ملفًا أولًا',1),true);
/* ===== التصدير ===== */
const recRow=r=>[r.uid,r.type,r.contractor,r.conNo,r.conName,r.itNo,r.itName,r.value??'',r.order,r.score??'',r.pri,r.why,SRCN[r.src],r.added?'إضافة يدوية':r.n,r.added?'مضافة':r.edited?'معدّلة':''];
const recHead=['المعرف','نوع المطالبة','اسم المقاول','رقم العقد','اسم العقد','رقم البند','اسم البند','قيمة المطالبة (ر.س)','حالة أمر الصرف','درجة الأولوية','أولوية الصرف','سبب الأولوية','مصدر البيانات','صف الملف','تعديل يدوي'];
function sheetsAll(){ const R=M.recs, g=(k)=>agg(R,k);
  const sh=[{name:'الكشف الموحد',head:recHead,rows:R.map(recRow),money:[7]},
   {name:'تحليل المقاولين',head:['المقاول','عدد العقود','عدد المطالبات','بلا سيولة','بلا أمر صرف','إجمالي القيمة (ر.س)','متوسط المطالبة (ر.س)'],rows:g('xk').sort((a,b)=>b.sum-a.sum).map(x=>[x.r0.contractor,x.con.size,x.n,x.nA,x.nB,r2(x.sum),x.avg===null?'':r2(x.avg)]),money:[5,6]},
   {name:'تحليل العقود',head:['رقم العقد','اسم العقد','المقاول','البند المالي','عدد المطالبات','إجمالي القيمة (ر.س)','حالة أمر الصرف'],rows:g('ck').sort((a,b)=>b.sum-a.sum).map(x=>[x.r0.conNo,x.r0.conName,[...new Set(x.recs.map(r=>r.contractor))].join('، '),[...new Set(x.recs.map(r=>r.itLabel))].join('، '),x.n,r2(x.sum),[...x.ord].join('، ')]),money:[5]},
   {name:'تحليل البنود',head:['رقم البند','اسم البند','عدد العقود','عدد المطالبات','إجمالي القيمة (ر.س)'],rows:g('ik').sort((a,b)=>b.sum-a.sum).map(x=>[x.r0.itNo,x.k==='∅'?'بند غير محدد':x.r0.itName,x.con.size,x.n,r2(x.sum)]),money:[4]},
   {name:'أولوية الصرف',head:['الترتيب',...recHead,...CRIT.map(c=>c[1])],rows:[...R].sort((a,b)=>(b.score??-1)-(a.score??-1)).map((r,i)=>[i+1,...recRow(r),...CRIT.map(c=>r.f[c[0]]===null||r.f[c[0]]===undefined?'':Math.round(r.f[c[0]]*10)/10)]),money:[8]},
   {name:'جودة البيانات',head:['المستوى','الفئة','الملاحظة','الملف','عدد الصفوف','صفوف الملف'],rows:M.Q.map(x=>[x.lvl,x.cat,x.msg,x.src?SRCN[x.src]:'',x.rows.length,x.rows.slice(0,200).map(r=>r.n).join('، ')])},
   {name:'التعديلات اليدوية',head:['العملية','المفتاح','المعرف','المقاول','القيمة (ر.س)','الوقت'],rows:[...Object.keys(D.edits.mod).map(k=>{const r=M.recs.find(x=>x.key===k)||M.gone.find(x=>x.key===k);return ['تعديل',k,r?.uid||'',r?.contractor||'',r?.value??'',D.edits.mod[k]._t];}),...D.edits.add.map(a=>{const r=M.recs.find(x=>x.key===a.key);return ['إضافة',a.key,r?.uid||'',r?.contractor||'',r?.value??'',a._t];}),...Object.keys(D.edits.del).map(k=>{const r=M.gone.find(x=>x.key===k);return ['حذف',k,r?.uid||'',r?.contractor||'',r?.value??'',D.edits.del[k]];})],money:[4]},
   {name:'المطابقة',head:['الفحص','القيمة الأصلية','القيمة المحسوبة'],rows:M.checks.map(c=>[c[0],c[1]??'',c[2]]),money:[1,2]}];
  for(const s of ['A','B']) if(D.raw[s]) sh.push({name:s==='A'?'البيانات الأصلية 1':'البيانات الأصلية 2',head:D.raw[s].head,rows:D.raw[s].rows});
  sh.push({name:'الإعدادات',head:['الإعداد','القيمة'],rows:[['الإصدار',VER],['تاريخ الإصدار',VDATE],['آخر تحديث للبيانات',D.updated||''],...CRIT.map(c=>['وزن: '+c[1],+D.set.w[c[0]]]),['نقاط أمر صرف بلا سيولة',+D.set.pts.A],['نقاط مطالبة بلا أمر صرف',+D.set.pts.B],['حد الحرجة',+D.set.th.crit],['حد العالية',+D.set.th.high],['حد المتوسطة',+D.set.th.mid]]});
  return sh; }
/* ===== الرفع ===== */
async function upload(src,file){
  try{ if(file.size>40e6) throw Error('حجم الملف أكبر من 40 ميجابايت'); const raw=rawFrom(await readXlsx(await file.arrayBuffer()),file.name);
    const t=detectType(raw.head); if(t&&t!==src&&!confirm(`يبدو أن هذا الملف هو ${SRCN[t]} (${FILEN[t]}) وليس ${SRCN[src]}. هل تريدون وضعه في خانة ${SRCN[t]}؟\nاضغطوا «إلغاء» لإبقائه في الخانة التي اخترتموها.`)) {} else if(t&&t!==src) src=t;
    const E=D.edits, mine=k=>k.startsWith(src+':'), ne=Object.keys(E.mod).filter(mine).length+E.add.filter(a=>a.src===src).length+Object.keys(E.del).filter(mine).length;
    if(ne&&!confirm(`على ${SRCN[src]} ${ne} تعديلًا يدويًا. رفع ملف جديد يلغيها لأن صفوفه تغيرت، ويمكن استعادتها بالتراجع عن التحديث. هل تريدون المتابعة؟`)) return;
    D.prev=D.prev||{}; D.prev[src]={raw:D.raw[src]||null,map:D.map[src]||null,edits:{mod:Object.fromEntries(Object.entries(E.mod).filter(([k])=>mine(k))),add:E.add.filter(a=>a.src===src),del:Object.fromEntries(Object.entries(E.del).filter(([k])=>mine(k)))}}; D.raw[src]=raw;
    E.mod=Object.fromEntries(Object.entries(E.mod).filter(([k])=>!mine(k))); E.add=E.add.filter(a=>a.src!==src); E.del=Object.fromEntries(Object.entries(E.del).filter(([k])=>!mine(k)));
    const old=D.prev[src].map, m=autoMap(raw.head,src); if(old&&D.prev[src].raw) for(const k in m){ if(m[k]<0&&old[k]>=0){ const h=D.prev[src].raw.head[old[k]], i=raw.head.findIndex(x=>HK(x)===HK(h)); if(i>=0) m[k]=i; } }
    D.map[src]=m; D.updated=new Date().toISOString(); recompute();
    const miss=FIELDS[src].filter(f=>f[2]&&!(m[f[0]]>=0)).map(f=>f[1]), rs=M.recs.filter(r=>r.src===src);
    D.log.unshift({t:D.updated,src,a:'رفع ملف',f:file.name,n:raw.rows.length,v:r2(sumOf(rs))});
    if(miss.length){ go('set'); toast(`رُفع الملف، لكن أعمدة إلزامية غير مربوطة: ${miss.join('، ')}. اربطوها من الجدول.`,1); }
    else { go('upd'); toast(`رُفع ${SRCN[src]}: ${fmtN(raw.rows.length)} صفًا بإجمالي ${fmtS(sumOf(rs))} ر.س`); }
  }catch(x){ toast('تعذر قراءة الملف: '+x.message,1); }
}
/* ===== الأحداث ===== */
const ACT={ clear(){V.f=F0();render();}, close(){$('#dlg').close();}, addClaim(){ if(!D.raw.A&&!D.raw.B) return toast('ارفعوا ملفًا أولًا',1); editForm(null,D.raw.A?'A':'B'); },
  clearEdits(){ if(!confirm('إلغاء كل التعديلات اليدوية والعودة إلى البيانات كما وردت في الملفات؟')) return; D.edits={add:[],mod:{},del:{},seq:D.edits.seq}; D.log.unshift({t:new Date().toISOString(),src:'',a:'إلغاء كل التعديلات اليدوية',f:'',n:0,v:''}); recompute(); render(); toast('أُلغيت كل التعديلات'); }, print(){ if(noData()) return; go('dash'); setTimeout(()=>print(),150); },
  expView(){ if(noData()) return; const rs=scoped(); dl(writeXlsx([{name:'الكشف المعروض',head:recHead,rows:rs.map(recRow),money:[7]}]),`كشف_المطالبات_${stamp()}.xlsx`); },
  expAll(){ if(noData()) return; dl(writeXlsx(sheetsAll()),`المستحقات_المالية_${VER}_${stamp()}.xlsx`); },
  bak(){ if(noData()) return; dl(new Blob([JSON.stringify(D)],{type:'application/json'}),`نسخة_المستحقات_المالية_${stamp()}.json`); },
  wipe(){ if(!confirm('ستُمسح البيانات المرفوعة والإعدادات من هذا الجهاز. لن تتأثر ملفاتكم الأصلية. هل تريدون المتابعة؟')) return; try{localStorage.removeItem(KEY);}catch{} D=fresh(); V.f=F0(); recompute(); go('upd'); toast('مُسحت البيانات من هذا الجهاز'); },
  defW(){ const d=DEFSET(); Object.assign(D.set,{w:d.w,pts:d.pts,th:d.th,minW:d.minW}); recompute(); render(); toast('استُعيدت الأوزان والحدود الافتراضية'); },
  dict(){ D.set.items=$('#dict').value.split('\n').map(l=>l.split(/[|،,]/)).filter(p=>p.length>=2&&clean(p[0])&&clean(p.slice(1).join(' '))).map(p=>({no:clean(p[0]),name:clean(p.slice(1).join(' '))})); recompute(); render(); toast(`حُفظ القاموس: ${D.set.items.length} بندًا`); } };
document.addEventListener('click',e=>{ const t=e.target.closest('[data-tab],[data-act],[data-go],[data-sort],[data-more],[data-tpl],[data-undo],[data-remap],[data-ed],[data-del],[data-rev]'); if(!t) return; const d=t.dataset;
  if(d.tab) go(d.tab); else if(d.act) ACT[d.act]();
  else if(d.go){ const g=JSON.parse(d.go); if(g.f) go(g.tab||'all',{...V.f,...g.f}); else if(g.tab) go(g.tab); }
  else if(d.sort){ const [id,k]=d.sort.split('|'), s=V.sort[id]; const num=e.target.closest('th')?.classList.contains('n'); V.sort[id]={k,d:s&&s.k===k?-s.d:(num?-1:1)}; render(); }
  else if(d.more){ V.more[d.more]=1; render(); }
  else if(d.tpl){ const s=d.tpl, head=s==='A'?['#','رقم المشروع/البرنامج/البند','اسم المشروع/البرنامج/البند','الرقم المرجعي للعقد','اسم العقد','المقاول المستفيد','الرقم المرجعي لأمر الصرف','قيمة أمر الصرف','حالة أمر الصرف']:['الرقم','البند','رقم المطالبة','رقم العقد','اسم العقد','اسم الجهة المستفيدة','قيمة المطالبة','المرحلة','الصرف','الدفع']; dl(writeXlsx([{name:FILEN[s].slice(0,31),head,rows:[]}]),`قالب_${s==='A'?'أوامر_الصرف_بلا_سيولة':'المطالبات_المعتمدة'}.xlsx`); }
  else if(d.undo){ const s=d.undo, p=D.prev[s], E=D.edits, mine=k=>k.startsWith(s+':'), ne=Object.keys(E.mod).filter(mine).length+E.add.filter(a=>a.src===s).length+Object.keys(E.del).filter(mine).length;
    if(ne&&!confirm(`على ${SRCN[s]} ${ne} تعديلًا يدويًا بعد آخر رفع. التراجع يلغيها ويعيد البيانات السابقة. هل تريدون المتابعة؟`)) return;
    for(const o of [E.mod,E.del]) Object.keys(o).filter(mine).forEach(k=>delete o[k]); E.add=E.add.filter(a=>a.src!==s);
    D.raw[s]=p.raw; D.map[s]=p.map; if(p.edits){ Object.assign(D.edits.mod,p.edits.mod); D.edits.add.push(...p.edits.add); Object.assign(D.edits.del,p.edits.del); } delete D.prev[s]; D.log.unshift({t:new Date().toISOString(),src:s,a:'تراجع عن آخر تحديث',f:'',n:p.raw?p.raw.rows.length:0,v:''}); recompute(); render(); toast('أُعيدت البيانات السابقة'); }
  else if(d.ed) editForm(d.ed); else if(d.del) delRec(d.del);
  else if(d.rev){ const [k,key]=d.rev.split(/\|(.*)/), E=D.edits; if(k==='mod') delete E.mod[key]; else if(k==='add') E.add=E.add.filter(a=>a.key!==key); else delete E.del[key]; D.log.unshift({t:new Date().toISOString(),src:key.split(':')[0],a:'تراجع عن تعديل يدوي',f:key,n:1,v:''}); recompute(); render(); toast('أُلغي التعديل'); }
  else if(d.remap){ D.map[d.remap]=autoMap(D.raw[d.remap].head,d.remap); recompute(); render(); } });
document.addEventListener('submit',e=>{ if(e.target.id==='ef'){ e.preventDefault(); saveEdit(e.target); } });
const onSearch=e=>{ const t=e.target; if(t.id==='q'||t.id==='cs'){ if(e.isComposing) return; if(t.id==='q') V.f.q=t.value; else V.csearch=t.value; const c=t.selectionStart, id=t.id; render(); const n=document.getElementById(id); n.focus(); n.setSelectionRange(c,c); } };
document.addEventListener('input',onSearch); document.addEventListener('compositionend',onSearch); /* لوحات مفاتيح الجوال تكتب بالتركيب */
document.addEventListener('change',async e=>{ const t=e.target, d=t.dataset;
  if(d.f!==undefined){ V.f[d.f]=t.value; V.more={}; render(); }
  else if(d.up){ const f=t.files[0]; t.value=''; if(f) await upload(d.up,f); }
  else if(t.id==='esrc') editForm(null,t.value,Object.fromEntries(new FormData(t.form)));
  else if(d.map){ const [s,k]=d.map.split('|'); D.map[s]={...D.map[s],[k]:+t.value}; recompute(); render(); }
  else if(d.w||d.pts||d.th||d.set){ const v=Math.max(0,Math.min(100,Number(t.value)||0)); if(d.w) D.set.w[d.w]=v; else if(d.pts) D.set.pts[d.pts]=v; else if(d.th) D.set.th[d.th]=v; else D.set[d.set]=v; recompute(); render(); }
  else if(d.imp){ const [ck,f]=d.imp.split('|'); D.set.imp[ck]={...(D.set.imp[ck]||{}),[f]:t.value}; recompute(); render(); }
  else if(t.id==='rst'&&t.files[0]){ try{ const o=JSON.parse(await t.files[0].text()); if(!okD(o)) throw 0; const was=[D,M]; try{ D=norm(o); recompute(); go('upd'); }catch(x){ [D,M]=was; render(); throw x; } toast('استُعيدت النسخة'); }catch{ toast('الملف ليس نسخة صالحة من هذا القالب',1); } t.value=''; } });
addEventListener('popstate',e=>{ if(e.state&&PAGES[e.state.tab]){ V.tab=e.state.tab; V.f=e.state.f||F0(); render(); } });
addEventListener('pagehide',()=>{ if(sv) flush(); });
function tip(e){ const t=e.target.closest?.('[data-tip]'), b=$('#tip'); if(!t){b.style.display='none';return;} b.textContent=t.dataset.tip; b.style.display='block'; const r=t.getBoundingClientRect(), x=e.clientX||r.x+r.width/2, y=e.clientY||r.y; b.style.left=Math.min(innerWidth-b.offsetWidth-8,Math.max(8,x-b.offsetWidth/2))+'px'; b.style.top=Math.max(8,y-b.offsetHeight-12)+'px'; }
document.addEventListener('pointermove',tip); document.addEventListener('focusin',tip);
(()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)); }catch{} D=okD(o)?norm(o):fresh(); recompute(); render(); flush(); try{ history.replaceState({tab:V.tab,f:V.f},''); }catch{} })();
