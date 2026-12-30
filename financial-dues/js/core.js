'use strict';
/* التوحيد، وقراءة الأوراق، والحساب الكامل */
/* ===== تنظيف وتوحيد ===== */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const AD=s=>String(s??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
const clean=s=>AD(s).replace(/\u0640/g,'').replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\u00a0]/g,' ').replace(/\s+/g,' ').trim();
const HK=s=>clean(s).replace(/[\s:]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const keyNo=s=>clean(s).replace(/\s/g,'').replace(/[–—_\\\/]/g,'-').replace(/\.0+$/,'').toUpperCase();
const keyName=s=>clean(s).replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة(?=\s|$)/g,'ه').replace(/[«»"'().،,\-]/g,' ').replace(/\s+/g,' ').trim();
const BLANK=new Set(['','-','—','لا يوجد','غير معروف','غيرمعروف','n/a','na','null','0']);
const isBlankName=s=>BLANK.has(clean(s).toLowerCase());
function money(v){ if(typeof v==='number') return isFinite(v)?v:null; let s=AD(v).replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').replace(/[٬،,\s]/g,'').replace('٫','.').replace('−','-').replace(/ر\.?س\.?|ريال|SAR|\u20c1/gi,''); if(/^\(.*\)$/.test(s)) s='-'+s.slice(1,-1); if(s===''||!/^-?\d*\.?\d+$/.test(s)) return null; return Number(s); }
const r2=x=>Math.round(x*100)/100;

/* ===== قراءة الورقة الخام ===== */
function headScore(row){ const all=Object.values(FIELDS).flat().flatMap(f=>f[3]).map(HK); return (row||[]).filter(c=>clean(c)&&all.includes(HK(c))).length; }
function findHeader(rows){ let best=-1,bs=0; for(let i=0;i<Math.min(25,rows.length);i++){ const s=headScore(rows[i]); if(s>bs){bs=s;best=i;} } if(bs>=3) return best; return rows.findIndex(r=>r&&r.some(c=>clean(c))); }
function detectType(head){ const h=head.map(HK), has=x=>h.includes(HK(x)); const a=['الرقم المرجعي لأمر الصرف','قيمة أمر الصرف','حالة أمر الصرف','المقاول المستفيد','الرقم المرجعي للعقد'].filter(has).length, b=['رقم المطالبة','قيمة المطالبة','اسم الجهة المستفيدة','البند','رقم العقد'].filter(has).length; return a>b?'A':b>a?'B':''; }
function autoMap(head,src){ const m={}; FIELDS[src].forEach(([k,,,syn])=>{ m[k]=head.findIndex(h=>clean(h)&&syn.some(s=>HK(s)===HK(h))); }); return m; }
function rawFrom(book,fileName){
  let best=null;
  for(const [name,rows] of Object.entries(book)){ const hr=findHeader(rows); if(hr<0) continue; const sc=headScore(rows[hr]); if(!best||sc>best.sc) best={name,rows,hr,sc}; }
  if(!best) throw Error('لم يُعثر على صف عناوين في الملف');
  const {name,rows,hr}=best, w=Math.max(...rows.slice(hr,hr+50).map(r=>r.length),0);
  const head=Array.from({length:w},(_,i)=>clean(rows[hr][i]));
  const data=rows.slice(hr+1).filter(r=>r.some(c=>clean(c)!==''));
  return {file:fileName,sheet:name,title:rows.slice(0,hr).map(r=>r.map(clean).filter(Boolean).join(' ')).filter(Boolean),head,hrow:rows[hr].n||hr+1,
    rows:data.map(r=>Array.from({length:w},(_,i)=>r[i]??'')),rn:data.map(r=>r.n),at:new Date().toISOString()};
}

/* قراءة أولوية مكتوبة في الملف: تُقبل القيم المعتمدة فقط، وغيرها «غير محددة» */
const readPri=s=>{ const k=HK(s); return PRI.find(p=>HK(p)===k)||NOPRI; };
const readWhy=s=>{ const t=clean(s); return HK(t)===HK(NOWHY)||t==='-'||t==='—'?'':t; };
/* تاريخ الاعتماد للعرض فقط: رقم إكسل التسلسلي يتحول إلى تاريخ، والنص يبقى كما هو */
function readDate(v){ const n=typeof v==='number'?v:/^\d{5}(\.\d+)?$/.test(clean(v))?+clean(v):NaN; if(n>=20000&&n<80000) return new Date(Math.round((Math.floor(n)-25569)*864e5)).toISOString().slice(0,10); return clean(v); }
/* صف الإجمالي في آخر الملف ليس مستحقًا: لا عقد ولا مقاول، وفيه كلمة إجمالي أو قيمة وحيدة */
const TOTAL=/^(ال)?(اجمالي(?!ه)|مجموع(?!ه))|^(grand)?total/i;
function isTotalRow(row,m){ const at=k=>m[k]>=0?clean(row[m[k]]):''; if(at('contract')||at('contractor')) { if(!TOTAL.test(HK(at('contract')||at('contractor')))) return false; return !(at('contract')&&at('contractor')); }
  const full=row.map((c,i)=>[clean(c),i]).filter(x=>x[0]); return full.some(x=>TOTAL.test(HK(x[0])))||(full.length===1&&full[0][1]===m.value); }

/* ===== الحساب الكامل ===== */
function compute(D){
  const E=D.edits, P=D.pri; let recs=[]; const skip={A:0,B:0};
  for(const src of ['A','B']){ const R=D.raw[src]; if(!R) continue; const m=D.map[src]||{}, g=(r,k)=>m[k]>=0?r[m[k]]:'';
    R.rows.forEach((r,j)=>{ if(isTotalRow(r,m)){ skip[src]++; return; }
      const o={src,type:TYPES[src],n:R.rn[j],key:src+':'+R.rn[j],idRaw:clean(g(r,'id')),contract:clean(g(r,'contract')),cname:clean(g(r,'cname')),ctrRaw:clean(g(r,'contractor')),valRaw:g(r,'value'),date:readDate(g(r,'date')),fp:readPri(g(r,'pri')),fw:readWhy(g(r,'why')),
      order:src==='A'?(clean(g(r,'order'))||'غير مذكورة'):'لم يصدر أمر صرف'};
      if(src==='A'){o.inNo=clean(g(r,'itemNo'));o.inName=clean(g(r,'itemName'));} else o.inAny=clean(g(r,'item'));
      recs.push(o); }); }
  /* التعديلات اليدوية: طبقة فوق البيانات الأصلية دون تغييرها */
  for(const r of recs){ const m=E.mod[r.key]; if(m){ for(const k in m) if(k[0]!=='_') r[k]=m[k]; r.edited=true; } }
  E.add.forEach(a=>{ if(D.raw[a.src]) recs.push({date:'',...a,type:TYPES[a.src],n:'إضافة',added:true,edited:true,fp:NOPRI,fw:''}); });
  /* الأولوية وسببها: المصدر الوحيد هو D.pri، ثم ما كُتب في الملف نفسه */
  recs.forEach(r=>{ r.value=money(r.valRaw); if(r.src==='A'&&!r.order) r.order='غير مذكورة'; if(r.src==='B') r.order='لم يصدر أمر صرف'; const p=P[r.key]; r.pri=p?p.p:r.fp; r.why=p?p.w:r.fw; });
  const gone=recs.filter(r=>E.del[r.key]); recs=recs.filter(r=>!E.del[r.key]);
  /* قاموس البنود: رقم ↔ اسم */
  const n2t=new Map(), t2n=new Map(), addPair=(no,name)=>{ if(!no||!name) return; const a=keyNo(no),b=keyName(name); if(!n2t.has(a)) n2t.set(a,name); if(!t2n.has(b)) t2n.set(b,no); };
  (D.set.items||[]).forEach(p=>addPair(clean(p.no),clean(p.name)));
  recs.filter(r=>r.src==='A').forEach(r=>addPair(r.inNo,r.inName));
  const looksNo=s=>/^[\d\-\.\/\s]+$/.test(AD(s));
  for(const r of [...recs,...gone]){ let no=r.src==='A'?r.inNo:'', nm=r.src==='A'?r.inName:'';
    if(r.src==='B'||!no||!nm){ const x=r.src==='B'?r.inAny:(no||nm);
      if(x){ if(n2t.has(keyNo(x))&&looksNo(x)){no=x;nm=n2t.get(keyNo(x));} else if(t2n.has(keyName(x))){nm=x;no=t2n.get(keyName(x));} else if(n2t.has(keyNo(x))){no=x;nm=n2t.get(keyNo(x));} else if(looksNo(x)){no=x;} else nm=x; } }
    r.itemNo=no; r.itemName=nm; r.ik=no?'N:'+keyNo(no):nm?'T:'+keyName(nm):'∅';
    r.xk=isBlankName(r.ctrRaw)?'∅':keyName(r.ctrRaw); r.ck=r.contract&&!isBlankName(r.contract)?keyNo(r.contract):'∅'; }
  /* أسماء العرض الأكثر تكرارًا */
  const pick=(key,val)=>{ const c=new Map(); recs.forEach(r=>{ const k=key(r),v=val(r); if(!v) return; const m=c.get(k)||new Map(); m.set(v,(m.get(v)||0)+1); c.set(k,m); }); const o=new Map(); c.forEach((m,k)=>o.set(k,[...m.entries()].sort((a,b)=>b[1]-a[1])[0][0])); return o; };
  const ctrName=pick(r=>r.xk,r=>r.xk==='∅'?'':r.ctrRaw), conNo=pick(r=>r.ck,r=>r.ck==='∅'?'':r.contract), conName=pick(r=>r.ck,r=>r.cname), itName=pick(r=>r.ik,r=>r.itemName), itNo=pick(r=>r.ik,r=>r.itemNo), refNo=pick(r=>r.ck,r=>r.src==='A'&&r.ck!=='∅'?r.contract:'');
  [...recs,...gone].forEach(r=>{ r.contractor=r.xk==='∅'?'غير مذكور':ctrName.get(r.xk)||r.ctrRaw; r.conNo=r.ck==='∅'?'بدون رقم عقد':conNo.get(r.ck)||r.contract; r.conRef=refNo.get(r.ck)||''; r.conName=conName.get(r.ck)||r.cname||'—';
    r.itNo=itNo.get(r.ik)||r.itemNo||''; r.itName=itName.get(r.ik)||r.itemName||''; r.itLabel=r.ik==='∅'?'بند غير محدد':[r.itNo,r.itName].filter(Boolean).join(' — '); });
  /* المعرف الفريد */
  for(const src of ['A','B']){ const seen=new Map(), f=src==='A'?'F1':'F2';
    [...recs,...gone].filter(r=>r.src===src).forEach(r=>{ const k=r.idRaw?keyNo(r.idRaw):''; if(!k){ r.uid=r.added?`${f}-ADD-${r.key.split('+')[1]}`:`${f}-${String(r.n).padStart(4,'0')}`; r.gen=true; return; }
      const i=(seen.get(k)||0)+1; seen.set(k,i); r.uid=i>1?`${r.idRaw}·${i}`:r.idRaw; r.gen=i>1; }); }
  return {recs,gone,skip,byKey:new Map([...recs,...gone].map(r=>[r.key,r]))};
}
/* تجميع حسب مفتاح */
function agg(recs,key){ const m=new Map(); for(const r of recs){ const k=r[key]; let g=m.get(k); if(!g){g={k,recs:[],n:0,sum:0,A:0,B:0,nA:0,nB:0,con:new Set(),ctr:new Set(),it:new Set(),ord:new Set()}; m.set(k,g);} g.recs.push(r); g.n++; g.sum+=r.value??0; g[r.src]+=r.value??0; g['n'+r.src]++; if(r.ck!=='∅')g.con.add(r.ck); if(r.xk!=='∅')g.ctr.add(r.xk); if(r.ik!=='∅')g.it.add(r.ik); g.ord.add(r.order); }
  return [...m.values()].map(g=>({...g,r0:g.recs[0]})); }

/* ===== مطابقة المستحقات بين نسختين من الملف نفسه، لنقل الأولوية اليدوية =====
   المطابقة بالرقم المرجعي إن كان فريدًا في النسختين، وإلا بالعقد والمقاول والقيمة معًا إن كانت فريدة */
function matchRecs(olds,news){
  const idk=r=>r.idRaw?keyNo(r.idRaw):'', fk=r=>r.ck!=='∅'&&r.xk!=='∅'&&r.value!==null?[r.ck,r.xk,r.value].join('|'):'';
  const uniq=(a,f)=>{ const m=new Map(); a.forEach(r=>{ const k=f(r); if(k) m.set(k,m.has(k)?null:r); }); return m; }, pairs=new Map(), used=new Set();
  for(const f of [idk,fk]){ const o=uniq(olds,f), n=uniq(news,f); o.forEach((r,k)=>{ const t=n.get(k); if(r&&t&&!pairs.has(r.key)&&!used.has(t.key)){ if(f===fk&&idk(r)&&idk(t)&&idk(r)!==idk(t)) return; pairs.set(r.key,t.key); used.add(t.key); } }); }
  return pairs; }
/* خطة استبدال ملف: ماذا يحدث للأولويات والإضافات اليدوية */
function planSwap(D,src,raw,map){
  const cur=compute(D), olds=[...cur.recs,...cur.gone].filter(r=>r.src===src);
  const only=x=>({A:null,B:null,[src]:x}), none={add:[],mod:{},del:{}}, view=(rw,mp)=>compute({raw:only(rw),map:{[src]:mp},edits:none,pri:{},set:D.set}).recs;
  const news=raw?view(raw,map):[], pairs=matchRecs(olds,news);
  if(D.raw[src]){ const orig=view(D.raw[src],D.map[src]).filter(r=>!pairs.has(r.key)), taken=new Set(pairs.values()); matchRecs(orig,news.filter(r=>!taken.has(r.key))).forEach((v,k)=>pairs.set(k,v)); }
  const pri={}, add=[], lost=[], cleared=[]; let kept=0;
  for(const r of olds){ const t=pairs.get(r.key), p=D.pri[r.key]; if(t){ if(p){ pri[t]=p; kept++; } else cleared.push(t); } else if(r.added){ add.push(D.edits.add.find(a=>a.key===r.key)); if(p){ pri[r.key]=p; kept++; } } else if(p) lost.push(r); }
  return {pri,add,lost,kept,cleared,news}; }
