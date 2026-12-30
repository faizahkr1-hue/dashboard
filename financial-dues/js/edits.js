'use strict';
/* ===== التعديل والإضافة والحذف ===== */
function editsPanel(){ const E=D.edits, rows=[];
  for(const [k,m] of Object.entries(E.mod)){ const r=M.recs.find(x=>x.key===k)||M.gone.find(x=>x.key===k); rows.push({t:m._t,a:'تعديل',k,d:r?`${r.uid}، ${r.contractor}، ${fmtS(r.value)} ر.س`:k,rev:'mod|'+k}); }
  for(const a of E.add){ const r=M.recs.find(x=>x.key===a.key); rows.push({t:a._t,a:'إضافة',k:a.key,d:r?`${r.uid}، ${r.contractor}، ${fmtS(r.value)} ر.س`:a.key,rev:'add|'+a.key}); }
  for(const [k,t] of Object.entries(E.del)){ const r=M.gone.find(x=>x.key===k); rows.push({t,a:'حذف',k,d:r?`${r.uid}، ${r.contractor}، ${fmtS(r.value)} ر.س`:k,rev:'del|'+k}); }
  return panel(`التعديلات اليدوية: ${rows.length}`,rows.length?tbl('eds',[['t','الوقت','txt',x=>x.t,x=>fmtDT(x.t)],['a','العملية','txt'],['d','المطالبة','txt'],['k','المصدر','txt',x=>x.k,x=>{const [s,n]=x.k.split(':');return `${SRCN[s]}، ${n.startsWith('+')?'إضافة يدوية':'صف '+esc(n)}`;}],['rv','','txt',x=>'',x=>`<button class="btn sm ghost" data-rev="${esc(x.rev)}">تراجع</button>`]],rows,{sort:{k:'t',d:-1}})+'<div class="tools more"><button class="btn ghost danger" data-act="clearEdits">إلغاء كل التعديلات</button></div>':none('لا تعديلات. أضيفوا أو عدّلوا أو احذفوا مطالبة من صفحة تفاصيل المطالبات الموحدة.'),'تُحفظ التعديلات طبقةً منفصلة فوق البيانات الأصلية، وتظهر في كل التحليلات والتصدير. عند رفع ملف جديد تُلغى تعديلات ذلك الملف.'); }
function editForm(key,src,typed){ const r=key?M.recs.find(x=>x.key===key):null; src=r?r.src:(src||'A'); const v=k=>esc((r||typed||{})[k]??'');
  const fld=(k,l,req,extra='')=>`<label><span>${l}${req?' <b class="bad">*</b>':''}</span><input name="${k}" value="${v(k)}" ${extra}></label>`;
  $('#dlg').innerHTML=`<header class="dh"><div><h2>${r?`تعديل المطالبة ${esc(r.uid)}`:'إضافة مطالبة'}</h2><p class="muted">${r?(r.added?'مطالبة مضافة يدويًا':`${SRCN[r.src]}، صف ${r.n}. لن يتغير الملف الأصلي.`):'تُضاف إلى التحليل دون تغيير الملفات الأصلية.'}</p></div><button class="btn ghost" data-act="close">إغلاق</button></header>
  <form id="ef" data-key="${esc(key||'')}"><fieldset>${r?`<input type="hidden" name="src" value="${src}">`:`<label><span>نوع المطالبة <b class="bad">*</b></span><select name="src" id="esrc">${['A','B'].filter(s=>D.raw[s]).map(s=>`<option value="${s}" ${s===src?'selected':''}>${TYPES[s]}</option>`).join('')}</select></label>`}
   ${fld('idRaw',src==='A'?'الرقم المرجعي لأمر الصرف':'رقم المطالبة',0,'placeholder="يُنشأ تلقائيًا إن تُرك فارغًا"')}${fld('contract','رقم العقد',1)}${fld('cname','اسم العقد',0)}${fld('ctrRaw','المقاول',1)}${fld('valRaw','القيمة (ر.س)',1,'inputmode="decimal"')}
   ${src==='A'?fld('inNo','رقم البند',0)+fld('inName','اسم البند',0)+fld('order','حالة أمر الصرف',0):fld('inAny','البند (رقم أو اسم)',0)}</fieldset><div id="eerr"></div><div class="tools"><button class="btn" type="submit">حفظ</button><button class="btn ghost" type="button" data-act="close">إلغاء</button></div></form>`;
  if(!$('#dlg').open) $('#dlg').showModal(); }
function saveEdit(f){ const fd=new FormData(f), o={}; for(const [k,x] of fd.entries()) o[k]=String(x); const src=o.src, key=f.dataset.key, E=D.edits, er=[];
  if(!D.raw[src]) er.push('ارفعوا ملف هذا النوع أولًا'); if(money(o.valRaw)===null) er.push('القيمة يجب أن تكون رقمًا'); if(!clean(o.contract)) er.push('رقم العقد مطلوب'); if(!clean(o.ctrRaw)) er.push('اسم المقاول مطلوب');
  if(er.length){ $('#eerr').innerHTML=`<div class="err"><b>لم يُحفظ</b><ul>${er.map(x=>`<li>${x}</li>`).join('')}</ul></div>`; return; }
  const keep=['idRaw','contract','cname','ctrRaw','valRaw',...(src==='A'?['inNo','inName','order']:['inAny'])], rec={}; keep.forEach(k=>rec[k]=k==='valRaw'?String(o[k]).trim():clean(o[k])); rec.conSpell=String(o.contract).trim(); rec._t=new Date().toISOString();
  const r=key?M.recs.find(x=>x.key===key):null;
  if(!r){ E.seq=(E.seq||0)+1; E.add.push({key:src+':+'+E.seq,src,...rec}); D.log.unshift({t:rec._t,src,a:'إضافة مطالبة يدويًا',f:'',n:1,v:money(rec.valRaw)}); }
  else if(r.added){ const i=E.add.findIndex(a=>a.key===key); E.add[i]={...E.add[i],...rec}; D.log.unshift({t:rec._t,src,a:'تعديل مطالبة مضافة',f:r.uid,n:1,v:money(rec.valRaw)}); }
  else { E.mod[key]=rec; D.log.unshift({t:rec._t,src,a:'تعديل مطالبة يدويًا',f:r.uid,n:1,v:money(rec.valRaw)}); }
  $('#dlg').close(); recompute(); render(); toast(r?'حُفظ التعديل وأُعيد الحساب':'أُضيفت المطالبة وأُعيد الحساب'); }
function delRec(key){ const r=M.recs.find(x=>x.key===key); if(!r||!confirm(`حذف المطالبة ${r.uid} (${r.contractor}، ${fmtS(r.value)} ر.س) من التحليل؟ ${r.added?'هذه مطالبة مضافة يدويًا، فتُحذف نهائيًا ولا يمكن التراجع.':'لن يتغير الملف الأصلي، ويمكن التراجع من صفحة تحديث البيانات.'}`)) return;
  const E=D.edits, t=new Date().toISOString(); if(r.added) E.add=E.add.filter(a=>a.key!==key); else E.del[key]=t; D.log.unshift({t,src:r.src,a:'حذف مطالبة يدويًا',f:r.uid,n:1,v:r.value}); recompute(); render(); toast('حُذفت المطالبة من التحليل'); }
