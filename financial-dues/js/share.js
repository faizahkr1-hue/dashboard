'use strict';
/* ===== نسخة المشاركة: ملف HTML واحد يحمل النظام والبيانات معًا =====
   لا خادم ولا رابط: تُكتب البيانات داخل الملف نفسه في عنصر <script type="application/json" id="share"> */
/* هيكل الصفحة كما فُتح وقبل أي رسم. تُستبعد أي عناصر أضافتها إضافات المتصفح */
function takeShell(){ if(document.querySelector('script[src]')) return null; const h=document.documentElement.cloneNode(true); [...h.attributes].forEach(a=>['lang','dir','translate','spellcheck','writingsuggestions'].includes(a.name)||h.removeAttribute(a.name));
  h.querySelectorAll('script:not([data-app]),style:not([data-app]),link:not([rel=icon])').forEach(e=>e.remove()); const b=h.querySelector('body'); [...b.attributes].forEach(a=>b.removeAttribute(a.name)); [...b.children].forEach(e=>{ if(!e.matches('#demo,.app,#dlg,#tip,#toast,noscript,script[data-app]')) e.remove(); }); return h; }
const crcOf=o=>CRC(new TextEncoder().encode(JSON.stringify([o.data,o.unified])));
const unified=()=>{ const s=sheet('',detailCols(1).filter(c=>c&&c!==C.date),M.recs); return {head:s.head,rows:s.rows}; };
/* محتوى النسخة. لا يدخل فيه ملف ما قبل آخر تحديث، حتى لا تنتقل بيانات استُبدلت */
function payload(name,rev){ const k=counts(M.recs), data=JSON.parse(JSON.stringify({...D,prev:{},rev,origin:undefined})), uni=unified();
  return {app:APP,kind:'share',id:[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join(''),name,created:new Date().toISOString(),ver:VER,rev,sum:{n:k.n,con:k.con,ctr:k.ctr,v:r2(k.v),pri:M.recs.filter(r=>r.pri!==NOPRI||r.why).length,updated:D.updated},unified:uni,crc:crcOf({data,unified:uni}),data}; }
function shareHtml(p){ const h=SHELL.cloneNode(true), s=document.createElement('script'); s.type='application/json'; s.id='share'; s.textContent=JSON.stringify(p).replace(/</g,'\\u003c'); h.querySelector('body').insertBefore(s,h.querySelector('body script')); return '<!DOCTYPE html>\n'+h.outerHTML; }
/* قراءة نسخة مشاركة HTML أو نسخة احتياطية JSON، والتحقق من سلامتها. لا يُنفَّذ أي كود من الملف */
function readShare(text,fileName){ let o; const t=text.replace(/^\ufeff/,'').trimStart();
  if(t[0]==='{') o=JSON.parse(t); else { const e=new DOMParser().parseFromString(text,'text/html').getElementById('share'); if(!e) throw Error('هذا الملف لا يحتوي على بيانات مشاركة. قد يكون نسخة النظام الفارغة'); o=JSON.parse(e.textContent); }
  if(o.kind!=='share'){ if(!okD(o)) throw Error('الملف ليس نسخة صالحة من هذا النظام'); return inspect({name:fileName,data:o}); }
  if(!okD(o.data)||crcOf(o)!==o.crc) throw Error('الملف ناقص أو تالف. اطلبوا تصديره من جديد');
  return inspect(o); }
/* الأرقام المعروضة تُحسب من البيانات نفسها، لا من ملخص مكتوب */
function inspect(o){ const d=norm(o.data), m=compute(d), k=counts(m.recs); return {...o,d,k:{...k,v:r2(k.v)},np:m.recs.filter(r=>r.pri!==NOPRI||r.why).length,ne:d.edits.add.length+Object.keys(d.edits.mod).length+Object.keys(d.edits.del).length}; }
const facts=a=>`<dl class="facts">${a.map(([l,v,f])=>`<div class="${f?'full':''}"><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const numFacts=x=>[['عدد المستحقات',fmtN(x.k.n)],['عدد العقود',fmtN(x.k.con)],['عدد المقاولين',fmtN(x.k.ctr)],['إجمالي قيمة المستحقات',fmtS(x.k.v)+' ر.س'],['مستحقات لها أولوية أو سبب',fmtN(x.np)],['إضافات وتعديلات وحذف',fmtN(x.ne)],['آخر تحديث للبيانات',fmtDT(x.d.updated)]];
function ask(title,body,btns){ $('#dlg').innerHTML=`<header class="dh"><h2>${title}</h2></header>${body}<div class="tools">${btns}<button class="btn ghost" data-act="close">إلغاء</button></div>`; if(!$('#dlg').open) $('#dlg').showModal(); }
const WARN='<p class="flag">البيانات المالية ستكون جزءًا من الملف نفسه. من يحصل على الملف يستطيع قراءتها، فلا تنشروه في رابط عام. يُنشأ الملف محلياً على هذا الجهاز ولا يُرفع إلى أي جهة، ومسؤولية مشاركته على المستخدم.</p>';
/* ===== التصدير ===== */
const shareName=k=>{ const d=new Date(), t=String(d.getHours()).padStart(2,'0')+'-'+String(d.getMinutes()).padStart(2,'0'); return k==='new'?`المستحقات_المالية_نسخة_محدثة_${stamp()}_${t}`:`المستحقات_المالية_نسخة_مشاركة_${stamp()}`; };
function askShare(k){ if(isEmpty()||!M.recs.length) return ask('لا توجد بيانات للمشاركة','<p class="flag">لم تُنشأ أي نسخة. ارفعوا ملفي المستحقات واعتمدوهما أولًا، ثم أعيدوا التصدير.</p>','<button class="btn" data-tab="upd">تحديث البيانات</button>');
  if(!SHELL) return ask('التصدير غير متاح من هذا الملف','<p class="flag">افتحوا النسخة النهائية ذات الملف الواحد من مجلد dist لتصدير نسخة مشاركة.</p>','');
  const miss=['A','B'].filter(s=>!D.raw[s]).map(s=>SRCN[s]), pend=['A','B'].some(s=>V.pend[s]);
  ask(k==='new'?'تصدير نسخة محدثة':'تصدير نسخة مشاركة كاملة',facts(numFacts(inspect({data:D})))+(miss.length?`<p class="flag">${miss.join(' و')} غير مرفوع، فلن يكون في النسخة.</p>`:'')+(pend?'<p class="flag">توجد معاينة لم تُعتمد بعد، ولن تدخل في النسخة.</p>':'')+WARN,`<button class="btn" data-share="${k}">تنزيل النسخة</button>`); }
function doShare(k){ const name=shareName(k), rev=(+D.rev||0)+1, was=D.log;
  try{ D.log=[{t:new Date().toISOString(),src:'',a:k==='new'?'تصدير نسخة محدثة':'تصدير نسخة مشاركة',f:`${name}، نسخة رقم ${rev}`,n:M.recs.length,v:r2(sumOf(M.recs))},...D.log];
    const p=payload(name,rev), html=shareHtml(p), back=readShare(html,name), code=d=>[...d.querySelectorAll('script[data-app],style[data-app]')].map(e=>e.textContent).join('\n');
    if(code(new DOMParser().parseFromString(html,'text/html'))!==code(document)) throw Error('ملف النظام غير مكتمل');
    /* لا تُسلَّم النسخة إلا بعد قراءتها من جديد ومطابقتها للبيانات الحالية */
    if(JSON.stringify(back.data)!==JSON.stringify(p.data)||back.k.n!==M.recs.length||back.k.v!==r2(sumOf(M.recs))||compute(back.d).recs.some((r,i)=>r.pri!==M.recs[i].pri||r.why!==M.recs[i].why)) throw Error('لم تطابق النسخة البيانات الحالية');
    D.rev=rev; dl(new Blob([html],{type:'text/html;charset=utf-8'}),name+'.html'); $('#dlg').close(); render(); toast('تم تجهيز نسخة مشاركة تحتوي على جميع البيانات والتعديلات الحالية.');
  }catch(x){ D.log=was; $('#dlg').close(); toast('تعذر تجهيز النسخة، ولم يُنزَّل أي ملف: '+x.message,1); } }
/* ===== الاستيراد ===== */
async function importFile(f){ let x; try{ x=readShare(await f.text(),f.name); }catch(e){ return toast('تعذر الاستيراد: '+(e instanceof SyntaxError?'الملف ليس نسخة صالحة من هذا النظام':e.message),1); }
  V.imp=x; ask('استيراد نسخة مشاركة',facts([['اسم النسخة',`<bdi>${esc(x.name||f.name)}</bdi>`,1],['تاريخ إنشائها',fmtDT(x.created)],['رقم الإصدار',esc(x.ver||'—')+(x.rev?`، نسخة رقم ${fmtN(+x.rev)}`:'')],...numFacts(x)])+(isEmpty()?'':'<p class="flag">الاستيراد يستبدل البيانات والتعديلات المعروضة الآن كلها. لا يدمج النسختين.</p>'),'<button class="btn" data-act="doImport">استيراد النسخة</button>'); }
function doImport(){ const x=V.imp; if(!x) return; const before=isEmpty()?null:D; D=x.d; D.rev=+x.rev||D.rev||0; V.imp=null; V.pend={}; V.f=F0(); V.before=before; D.log.unshift({t:new Date().toISOString(),src:'',a:'استيراد نسخة',f:x.name||'',n:x.k.n,v:x.k.v}); $('#dlg').close(); recompute(); go('dash'); toast(`استُوردت النسخة: ${plural(x.k.n,CL)} بقيمة ${fmtM(x.k.v)} ريال`); }
function undoImport(){ if(!V.before) return; D=V.before; V.before=null; V.f=F0(); recompute(); go('upd'); toast('أُعيدت البيانات التي كانت قبل الاستيراد'); }
/* ===== النسخ المحفوظة على هذا الجهاز ===== */
function otherCopies(){ const a=[]; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k.startsWith(KEY0+':')&&k!==KEY){ let o=null; try{ o=JSON.parse(localStorage.getItem(k)); }catch{} a.push({k,name:o?.origin?.name||'نسخة مشاركة',at:o?.updated}); } } }catch{} return a; }
const impBtn=(l,c='ghost')=>`<label class="btn ${c}">${l}<input type="file" accept=".html,.htm,.json" data-imp></label>`;
/* أزرار الحفظ والمشاركة داخل صفحة تحديث البيانات فقط */
const PRIV=['تتم معالجة البيانات وحفظها محلياً داخل هذا الجهاز والمتصفح فقط، ولا يتم إرسالها إلى الذكاء الاصطناعي أو أي خادم خارجي.','عند نقل البيانات إلى جهاز آخر، يجب استخدام نسخة مشاركة أو نسخة احتياطية؛ لأن التخزين المحلي مرتبط بالجهاز والمتصفح الحالي.'];
function saveBox(){ const o=otherCopies();
  return `<p>${!V.auto?'<b class="bad">تعذر الحفظ التلقائي في هذا المتصفح.</b> صدّروا نسخة مشاركة قبل الإغلاق.':SHARE?`هذه نسخة مشاركة رقم ${fmtN(+SHARE.rev||1)}، أُنشئت ${fmtDT(SHARE.created)}. `:''}${PRIV[0]}</p>
   <div class="tools"><button class="btn" data-act="saveNow">حفظ البيانات</button><button class="btn" data-ask="full">تصدير نسخة مشاركة كاملة</button>${impBtn('استيراد نسخة مشاركة')}<button class="btn ghost" data-ask="new">تصدير نسخة محدثة</button><button class="btn ghost" data-act="bak">تنزيل نسخة احتياطية</button>${V.before?'<button class="btn ghost" data-act="undoImport">التراجع عن الاستيراد</button>':''}<button class="btn ghost danger" data-act="wipe">حذف البيانات المحلية</button></div>
   <p class="muted">${PRIV[1]}</p>
   ${o.length?`<details class="copies"><summary>نسخ مشاركة عُدّلت على هذا الجهاز: ${o.length}</summary><ul class="plain">${o.map(x=>`<li><bdi>${esc(x.name)}</bdi> <button class="btn sm ghost danger" data-rmcopy="${esc(x.k)}">حذف تعديلاتها</button></li>`).join('')}</ul></details>`:''}`; }
/* حفظ صريح: يكتب ثم يقرأ المحفوظ ليتأكد منه */
function saveNow(){ if(noData()) return; base0=null; last=null; if(SHARE) D.origin={name:SHARE.name}; flush(); let ok=false; try{ ok=localStorage.getItem(KEY)===last&&last!==null; }catch{} render(); toast(ok?`حُفظت البيانات على هذا الجهاز: ${plural(M.recs.length,CL)}`:'تعذر حفظ البيانات كاملة على هذا الجهاز. صدّروا نسخة مشاركة قبل الإغلاق.',!ok); }
