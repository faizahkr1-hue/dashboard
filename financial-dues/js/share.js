'use strict';
/* ===== نسخة المشاركة: ملف ZIP واحد =====
   فيه ملف HTML يحمل النظام والبيانات معًا في عنصر JSON معرفه share، وملف JSON بالبيانات نفسها، وتعليمات. لا خادم ولا رابط */
/* هيكل الصفحة كما فُتح وقبل أي رسم. تُستبعد أي عناصر أضافتها إضافات المتصفح */
function takeShell(){ if(document.querySelector('script[src^="js/"]')) return null; const h=document.documentElement.cloneNode(true); [...h.attributes].forEach(a=>['lang','dir','translate','spellcheck','writingsuggestions'].includes(a.name)||h.removeAttribute(a.name));
  h.querySelectorAll('script:not([data-app]),style:not([data-app]),link:not([rel=icon])').forEach(e=>e.remove()); const b=h.querySelector('body'); [...b.attributes].forEach(a=>b.removeAttribute(a.name)); [...b.children].forEach(e=>{ if(!e.matches('#demo,.app,#dlg,#tip,#toast,noscript,script[data-app]')) e.remove(); }); h.querySelectorAll('#nav,#band,#main,#dlg,#tip,#toast').forEach(e=>e.replaceChildren()); h.querySelector('#dlg').removeAttribute('open'); h.querySelector('#demo').hidden=false; h.querySelector('#band').removeAttribute('style'); return h; }
const crcOf=o=>CRC(new TextEncoder().encode(JSON.stringify([o.data,o.unified])));
const unified=()=>{ const s=sheet('',detailCols(1).filter(c=>c&&c!==C.date),M.recs); return {head:s.head,rows:s.rows}; };
/* محتوى النسخة. لا يدخل فيه ملف ما قبل آخر تحديث، حتى لا تنتقل بيانات استُبدلت */
function payload(name,rev){ const k=counts(M.recs), data=JSON.parse(JSON.stringify({...D,prev:{},rev,origin:undefined})), uni=unified();
  return {app:APP,kind:'share',id:[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join(''),name,created:new Date().toISOString(),ver:VER,rev,sum:{n:k.n,con:k.con,ctr:k.ctr,v:r2(k.v),pri:M.recs.filter(r=>r.pri!==NOPRI||r.why).length,updated:D.updated},unified:uni,crc:crcOf({data,unified:uni}),data}; }
/* عرض جاهز للقراءة فقط داخل الملف، لمعاينات البريد مثل Outlook التي لا تشغّل الأكواد. يستبدله النظام فور عمله.
   بلا أزرار أو خانات، لأن بعض المعاينات تحذفها بما فيها من نص */
function staticView(){ const f=V.f, so=V.sort, mo=V.more, t0=T; V.f=F0(); V.sort={}; V.more={};
  try{ const P=PAGES.dash(), pages=['sum','ctr','con','itm','pri','all'].map(k=>[eyeOf(k),PAGES[k]().body]), t=document.createElement('template');
    t.innerHTML=`<div id="b">${bandHtml(P)}</div><div id="m"><p class="flag">عرض للقراءة فقط. للبحث والتصفية والتعديل نزّلوا الملف على الجهاز وافتحوه في كروم أو إيدج.</p>${P.body}${pages.map(([n,b])=>`<h2>${n}</h2>${b}`).join('')}</div>`; const c=t.content;
    c.querySelectorAll('.filters,.tools,select,input,.np,.sh i').forEach(e=>e.remove());
    c.querySelectorAll('.more').forEach(e=>{ const n=document.createElement('p'); n.className='muted'; n.textContent='تظهر هنا أول 300 صف. بقية الصفوف في النظام بعد فتحه في المتصفح.'; e.replaceWith(n); });
    c.querySelectorAll('.po').forEach(e=>e.closest('th')?e.remove():e.classList.remove('po'));
    c.querySelectorAll('button').forEach(e=>{ const n=document.createElement(e.matches('.link,.sh')?'span':'div'); if(!e.matches('.link,.sh')) n.className=e.className; n.append(...e.childNodes); e.replaceWith(n); });
    c.querySelectorAll('*').forEach(e=>[...e.attributes].forEach(a=>{ if(a.name.startsWith('data-')||a.name.startsWith('aria-')) e.removeAttribute(a.name); }));
    return [c.querySelector('#b').innerHTML,c.querySelector('#m').innerHTML]; }finally{ V.f=f; V.sort=so; V.more=mo; T=t0; } }
function shareHtml(p){ const h=SHELL.cloneNode(true), [band,main]=staticView(), be=h.querySelector('#band'); be.innerHTML=band; be.setAttribute('style','background-color:#3A565D;color:#fff'); h.querySelector('#main').innerHTML=main; h.querySelector('#demo').hidden=true; const s=document.createElement('script'); s.type='application/json'; s.id='share'; s.textContent=JSON.stringify(p).replace(/</g,'\\u003c'); h.setAttribute('data-copyid',p.id); h.querySelector('body').insertBefore(s,h.querySelector('body script')); return '<!DOCTYPE html>\n'+h.outerHTML; }
/* قراءة نسخة مشاركة HTML أو نسخة احتياطية JSON، والتحقق من سلامتها. لا يُنفَّذ أي كود من الملف */
function readShare(text,fileName){ let o; const t=text.replace(/^\ufeff/,'').trimStart();
  if(t[0]==='{') o=JSON.parse(t); else { const e=new DOMParser().parseFromString(text,'text/html').getElementById('share'); if(!e) throw Error('هذا الملف لا يحتوي على بيانات مشاركة. قد يكون نسخة النظام الفارغة'); o=JSON.parse(e.textContent); }
  if(o.kind!=='share'){ if(!okD(o)) throw Error('الملف ليس نسخة صالحة من هذا النظام'); return inspect({name:fileName,data:o}); }
  if(!okD(o.data)||crcOf(o)!==o.crc) throw Error('الملف ناقص أو تالف. اطلبوا تصديره من جديد');
  return inspect(o); }
/* الأرقام المعروضة تُحسب من البيانات نفسها، لا من ملخص مكتوب */
function inspect(o){ const d=norm(o.data), m=compute(d), k=counts(m.recs); return {...o,d,k:{...k,v:r2(k.v)},np:m.recs.filter(r=>r.pri!==NOPRI||r.why).length,ne:d.edits.add.length+Object.keys(d.edits.mod).length+Object.keys(d.edits.del).length}; }
const facts=a=>`<dl class="facts">${a.map(([l,v,f])=>`<div class="${f?'full':''}"><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const numFacts=x=>[['عدد المستحقات',fmtN(x.k.n)],['عدد العقود',fmtN(x.k.con)],['عدد المقاولين',fmtN(x.k.ctr)],['إجمالي قيمة المستحقات',fmtS(x.k.v)+' ر.س'],['عدد الأولويات اليدوية',fmtN(x.np)],['إضافات وتعديلات وحذف',fmtN(x.ne)],['آخر تحديث',fmtDT(x.d.updated)]];
function ask(title,body,btns){ $('#dlg').innerHTML=`<header class="dh"><h2>${title}</h2></header>${body}<div class="tools">${btns}<button class="btn ghost" data-act="close">إلغاء</button></div>`; if(!$('#dlg').open) $('#dlg').showModal(); }
const WARN='<p class="flag">البيانات المالية ستكون جزءًا من الملف نفسه. من يحصل على الملف يستطيع قراءتها، فلا تنشروه في رابط عام. يُنشأ الملف محلياً على هذا الجهاز ولا يُرفع إلى أي جهة، ومسؤولية مشاركته على المستخدم.</p>';
/* ===== التصدير ===== */
const NOSHARE='لا توجد بيانات مضمّنة للتصدير. يرجى رفع الملفات واعتماد تحديث البيانات أولاً.', SAVED='تم إنشاء نسخة مشاركة كاملة تحتوي على البيانات والتعديلات الحالية.';
const shareName=k=>{ const d=new Date(), t=String(d.getHours()).padStart(2,'0')+'-'+String(d.getMinutes()).padStart(2,'0'); return k==='new'?`المستحقات_المالية_نسخة_محدثة_${stamp()}_${t}`:'المستحقات_المالية_نسخة_مشاركة_كاملة'; };
function askShare(k){ if(isEmpty()||!M.recs.length) return ask('لا توجد بيانات للمشاركة',`<p class="flag">${NOSHARE}</p>`,'<button class="btn" data-tab="upd">تحديث البيانات</button>');
  if(!SHELL) return ask('التصدير غير متاح من هذا الملف','<p class="flag">افتحوا النسخة النهائية ذات الملف الواحد من مجلد dist لتصدير نسخة مشاركة.</p>','');
  const miss=['A','B'].filter(s=>!D.raw[s]).map(s=>SRCN[s]), pend=['A','B'].some(s=>V.pend[s]);
  ask(k==='new'?'تصدير نسخة محدثة':'تصدير نسخة مشاركة كاملة',facts(numFacts(inspect({data:D})))+(miss.length?`<p class="flag">${miss.join(' و')} غير مرفوع، فلن يكون في النسخة.</p>`:'')+(pend?'<p class="flag">توجد معاينة لم تُعتمد بعد، ولن تدخل في النسخة.</p>':'')+WARN,`<button class="btn" data-share="${k}">تنزيل النسخة</button><button class="btn ghost" data-share="${k}" data-html="1">تنزيل ملف HTML واحد</button>`); }
const helpText=p=>['المستحقات المالية: نسخة مشاركة كاملة',`رقم النسخة ${p.rev}، الإصدار ${p.ver}، أُنشئت ${fmtDT(p.created)}`,`${plural(p.sum.n,QL)} بقيمة ${fmtS(p.sum.v)} ر.س`,'','طريقة الفتح:','1. فكوا ضغط الملف في مجلد على الجهاز.',`2. افتحوا «${p.name}.html» بنقرة مزدوجة في كروم أو إيدج. تظهر البيانات فورًا دون رفع ملفات إكسل.`,'3. تُحفظ تعديلاتكم على الجهاز الجديد. لإرسالها اضغطوا «تصدير نسخة محدثة».','','إن فُتح النظام بلا بيانات: من صفحة «تحديث البيانات» اضغطوا «استيراد نسخة مشاركة» واختاروا ملف ZIP نفسه أو ملف JSON.','','معاينة Outlook وبرامج البريد تعرض البيانات للقراءة فقط. للتعديل والبحث نزّلوا الملف وافتحوه في المتصفح.','','الملف يحمل بيانات مالية. لا ترسلوه إلا إلى من يحق له الاطلاع.'].join('\r\n');
/* مطابقة نسخة مقروءة مع البيانات الحالية: العدد والقيمة وكل أولوية وسببها */
const sameAs=(b,p)=>JSON.stringify(b.data)===JSON.stringify(p.data)&&b.k.n===M.recs.length&&b.k.v===r2(sumOf(M.recs))&&compute(b.d).recs.every((r,i)=>r.pri===M.recs[i].pri&&r.why===M.recs[i].why);
async function doShare(k,one){ const name=one?`المستحقات_المالية_الإصدار_${VER}_مع_البيانات`:shareName(k), rev=(+D.rev||0)+1, was=D.log;
  try{ if(isEmpty()||!M.recs.length) throw Error(NOSHARE);
    D.log=[{t:new Date().toISOString(),src:'',a:k==='new'?'تصدير نسخة محدثة':'تصدير نسخة مشاركة',f:`${name}، نسخة رقم ${rev}`,n:M.recs.length,v:r2(sumOf(M.recs))},...D.log];
    const p=payload(name,rev), code=d=>[...d.querySelectorAll('script[data-app],style[data-app]')].map(e=>e.textContent).join('\n');
    const pack=zip([[name+'.html',shareHtml(p)],['بيانات_النسخة.json',JSON.stringify(p)],['تعليمات.txt','\ufeff'+helpText(p)]],'application/zip');
    /* لا تُسلَّم الحزمة إلا بعد فتحها من جديد: النظام مكتمل، والبيانات في الملفين مطابقة للحالية */
    const z=await unzip(await pack.arrayBuffer(),/\.(html|json)$/), html=z[name+'.html'];
    if(code(new DOMParser().parseFromString(html,'text/html'))!==code(document)) throw Error('ملف النظام غير مكتمل');
    if(!html.includes(fmtS(sumOf(M.recs)))) throw Error('العرض الجاهز لم يكتمل');
    if(!sameAs(readShare(html,name),p)||!sameAs(readShare(z['بيانات_النسخة.json'],name),p)) throw Error('لم تطابق النسخة البيانات الحالية');
    D.rev=rev; one?dl(new Blob([html],{type:'text/html;charset=utf-8'}),name+'.html'):dl(pack,name+'.zip'); $('#dlg').close(); render(); toast(SAVED);
  }catch(x){ D.log=was; $('#dlg').close(); toast('تعذر تجهيز النسخة، ولم يُنزَّل أي ملف: '+x.message,1); } }
/* ===== الاستيراد: ZIP أو HTML أو JSON ===== */
async function readAny(f){ const buf=await f.arrayBuffer(), u=new Uint8Array(buf); if(!(u[0]===0x50&&u[1]===0x4b)) return readShare(new TextDecoder().decode(buf),f.name);
  const z=await unzip(buf,/^(?!.*(^|\/)(__MACOSX\/|\._)).*\.(html?|json)$/i), names=Object.keys(z); if(!names.length) throw Error('ملف ZIP لا يحتوي على نسخة مشاركة');
  let err; for(const n of names){ try{ return readShare(z[n],n); }catch(e){ err=err||e; } } throw err; }
async function importFile(f){ let x; try{ x=await readAny(f); }catch(e){ return toast('تعذر الاستيراد: '+(e instanceof SyntaxError?'الملف ليس نسخة صالحة من هذا النظام':e.message),1); }
  V.imp=x; ask('استيراد نسخة مشاركة',facts([['اسم النسخة',`<bdi>${esc(x.name||f.name)}</bdi>`,1],['تاريخ إنشائها',fmtDT(x.created)],['رقم الإصدار',esc(x.ver||'—')+(x.rev?`، نسخة رقم ${fmtN(+x.rev)}`:'')],...numFacts(x)])+(isEmpty()?'':'<p class="flag">الاستيراد يستبدل البيانات والتعديلات المعروضة الآن كلها. لا يدمج النسختين.</p>'),'<button class="btn" data-act="doImport">اعتماد واستيراد البيانات</button>'); }
/* ملف فُتح بلا بيانات وهو ليس ملف النظام الأصلي: يُقال ذلك صراحة ولا تظهر واجهة فارغة بصمت */
function warnLost(kind){ ask('هذا الملف لا يحمل البيانات',`<p class="flag">${kind==='lost'?'هذه نسخة مشاركة، لكن بياناتها أُزيلت من الملف أثناء النقل، وغالبًا أزالها برنامج البريد أو الحماية.':'حُفظت هذه الصفحة من المتصفح، فانتقلت الواجهة دون البيانات.'}</p><p>${kind==='lost'?'استوردوا ملف ZIP الأصلي أو ملف «بيانات_النسخة.json» الذي بداخله.':'على الجهاز الأول استخدموا «تصدير نسخة مشاركة كاملة»، ثم انقلوا ملف ZIP الناتج واستوردوه هنا.'}</p>`,impBtn('استيراد نسخة مشاركة','')); }
function doImport(){ const x=V.imp; if(!x) return; const before=isEmpty()?null:D; D=x.d; D.rev=+x.rev||D.rev||0; V.imp=null; V.pend={}; V.f=F0(); V.before=before; D.log.unshift({t:new Date().toISOString(),src:'',a:'استيراد نسخة',f:x.name||'',n:x.k.n,v:x.k.v}); $('#dlg').close(); recompute(); go('dash'); toast(`استُوردت النسخة: ${plural(x.k.n,CL)} بقيمة ${fmtM(x.k.v)} ريال`); }
function undoImport(){ if(!V.before) return; D=V.before; V.before=null; V.f=F0(); recompute(); go('upd'); toast('أُعيدت البيانات التي كانت قبل الاستيراد'); }
/* ===== النسخ المحفوظة على هذا الجهاز ===== */
function otherCopies(){ const a=[]; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if(k.startsWith(KEY0+':')&&k!==KEY){ let o=null; try{ o=JSON.parse(localStorage.getItem(k)); }catch{} a.push({k,name:o?.origin?.name||'نسخة مشاركة',at:o?.updated}); } } }catch{} return a; }
const impBtn=(l,c='ghost')=>`<label class="btn ${c}">${l}<input type="file" accept=".zip,.html,.htm,.json" data-imp></label>`;
/* أزرار الحفظ والمشاركة داخل صفحة تحديث البيانات فقط */
const PRIV=['تتم معالجة البيانات وحفظها محلياً داخل هذا الجهاز والمتصفح فقط، ولا يتم إرسالها إلى الذكاء الاصطناعي أو أي خادم خارجي.','عند نقل البيانات إلى جهاز آخر، يجب استخدام نسخة مشاركة أو نسخة احتياطية؛ لأن التخزين المحلي مرتبط بالجهاز والمتصفح الحالي.'];
function saveBox(){ const o=otherCopies();
  return `<p>${!V.auto?'<b class="bad">تعذر الحفظ التلقائي في هذا المتصفح.</b> صدّروا نسخة مشاركة قبل الإغلاق.':SHARE?`النسخة المفتوحة: <bdi>${esc(SHARE.name)}</bdi>، رقم ${fmtN(+SHARE.rev||1)}، الإصدار ${esc(SHARE.ver)}، أُنشئت ${fmtDT(SHARE.created)}. `:''}${PRIV[0]}</p>
   <div class="tools"><button class="btn" data-act="saveNow">حفظ البيانات</button><button class="btn" data-ask="full">تصدير نسخة مشاركة كاملة</button>${impBtn('استيراد نسخة مشاركة')}<button class="btn ghost" data-ask="new">تصدير نسخة محدثة</button><button class="btn ghost" data-act="bak">تنزيل نسخة احتياطية</button>${V.before?'<button class="btn ghost" data-act="undoImport">التراجع عن الاستيراد</button>':''}<button class="btn ghost danger" data-act="wipe">حذف البيانات المحلية</button></div>
   <p class="muted">${PRIV[1]}</p>
   ${o.length?`<details class="copies"><summary>نسخ مشاركة عُدّلت على هذا الجهاز: ${o.length}</summary><ul class="plain">${o.map(x=>`<li><bdi>${esc(x.name)}</bdi> <button class="btn sm ghost danger" data-rmcopy="${esc(x.k)}">حذف تعديلاتها</button></li>`).join('')}</ul></details>`:''}`; }
/* حفظ صريح: يكتب ثم يقرأ المحفوظ ليتأكد منه */
function saveNow(){ if(noData()) return; base0=null; last=null; if(SHARE) D.origin={name:SHARE.name}; flush(); let ok=false; try{ ok=localStorage.getItem(KEY)===last&&last!==null; }catch{} render(); toast(ok?`حُفظت البيانات على هذا الجهاز: ${plural(M.recs.length,CL)}`:'تعذر حفظ البيانات كاملة على هذا الجهاز. صدّروا نسخة مشاركة قبل الإغلاق.',!ok); }
