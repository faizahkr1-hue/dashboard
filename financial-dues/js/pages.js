'use strict';
/* الحالة، والتصفية، والجداول، والرسوم، والصفحات */
/* ===== الحالة ===== */
/* نسخة المشاركة تحمل بياناتها داخل الملف، ولها خانة حفظ مستقلة فلا تمس بيانات أخرى على الجهاز */
const KEY0='financial_dues_v1', SHEL=document.getElementById('share'), SHARE=(()=>{ try{ const o=JSON.parse(SHEL.textContent); return o.kind==='share'&&/^[0-9a-f]+$/.test(o.id)?o:null; }catch{ return null; } })();
const KEY=KEY0+(SHARE?':'+SHARE.id:'');
let D=null, M=null;
const F0=()=>({type:'',ctr:'',con:'',itm:'',ord:'',pri:'',q:''});
const isEmpty=()=>!D.raw.A&&!D.raw.B;
const V={tab:'dash',f:F0(),sort:{},more:{},pend:{},auto:true,fopen:false};
let T=[]; /* جداول الصفحة المعروضة، ومنها يُبنى تصدير الصفحة */
const $=s=>document.querySelector(s), J=o=>esc(JSON.stringify(o));
const fmtN=n=>n===null||n===undefined?'—':Number(n).toLocaleString('en-US');
const fmtS=v=>v===null||v===undefined?'—':Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
/* الرقم الكبير ووحدته منفصلان */
const short=v=>Math.abs(v)>=1e9?[(v/1e9).toLocaleString('en-US',{maximumFractionDigits:2}),'مليار ر.س']:Math.abs(v)>=1e6?[(v/1e6).toLocaleString('en-US',{maximumFractionDigits:2}),'مليون ر.س']:[Math.round(v).toLocaleString('en-US'),'ر.س'];
const fmtM=v=>short(v).join(' ');
const pc=(a,b)=>b?Math.round(a/b*1000)/10:0;
const MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const fmtD=iso=>{ if(!iso) return '—'; const d=new Date(iso); return isNaN(d)?'—':`${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const fmtDT=iso=>{ if(!iso) return '—'; const d=new Date(iso); return isNaN(d)?'—':`${fmtD(iso)}، ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
const chip=(p,n)=>`<span class="chip ${PRIK[p]}">${p}${n===undefined?'':` <b>${fmtN(n)}</b>`}</span>`;
const tchip=s=>`<span class="tchip t${s}">${s==='A'?'بلا سيولة':'بلا أمر صرف'}</span>`;
const none=t=>`<p class="muted">${t}</p>`;
const panel=(t,b,sub='',c='')=>`<section class="panel ${c}"><header><h2>${t}</h2>${sub?`<p>${sub}</p>`:''}</header>${b}</section>`;
const plural=(n,w)=>{ const [one,two,few,many]=w; return n===1?one:n===2?two:n%100>=3&&n%100<=10?`${fmtN(n)} ${few}`:`${fmtN(n)} ${many}`; };
const CL=['مستحق واحد','مستحقان','مستحقات','مستحقًا'], CN=['عقد واحد','عقدان','عقود','عقدًا'], CT=['مقاول واحد','مقاولان','مقاولين','مقاولًا'], CI=['بند واحد','بندان','بنود','بندًا'], CR=['صف واحد','صفان','صفوف','صفًا'], CO=['عمود واحد','عمودان','أعمدة','عمودًا'];
const whyT=r=>r.why||NOWHY, isHigh=r=>r.pri==='حرجة'||r.pri==='عالية', byPri=(a,b)=>PRI.indexOf(a.pri)-PRI.indexOf(b.pri);
const sumOf=rs=>rs.reduce((s,r)=>s+(r.value??0),0);
function counts(rs){ const u=k=>new Set(rs.filter(r=>r[k]!=='∅').map(r=>r[k])).size; return {n:rs.length,v:sumOf(rs),con:u('ck'),ctr:u('xk'),it:u('ik')}; }
const factsLine=k=>`${plural(k.n,CL)} بقيمة ${fmtM(k.v)}`;

/* ===== التصفية ===== */
/* تصفية بقيمة لم تعد موجودة بعد رفع أو حذف أو تعديل تُزال، حتى لا تظهر الصفحات فارغة */
function pruneF(){ for(const [k,key] of [['ctr','xk'],['con','ck'],['itm','ik'],['ord','order']]) if(V.f[k]&&!M.recs.some(r=>r[key]===V.f[k])) V.f[k]=''; }
function scoped(fix){ const f={...V.f,...(fix||{})}, q=f.q?keyName(f.q).toLowerCase():'', qn=f.q?keyNo(f.q):'';
  return M.recs.filter(r=>(!f.type||r.src===f.type)&&(!f.ctr||r.xk===f.ctr)&&(!f.con||r.ck===f.con)&&(!f.itm||r.ik===f.itm)&&(!f.ord||r.order===f.ord)&&(!f.pri||(f.pri==='high'?isHigh(r):r.pri===f.pri))
    &&(!q||[r.uid,r.idRaw,r.conNo,r.contract,r.itNo,r.itemNo].some(x=>x&&keyNo(x).includes(qn))||[r.conName,r.contractor,r.itName,r.itemName,r.inAny,r.why].some(x=>x&&keyName(x).toLowerCase().includes(q)))); }
function filters(fixType,fold){ const all=M.recs, f=V.f;
  const opts=(k,lab,list,cur)=>`<label><span>${lab}</span><select data-f="${k}"><option value="">الكل</option>${list.map(([v,t])=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const u=(key,lab)=>[...new Map(all.map(r=>[r[key],r[lab]])).entries()].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),'ar',{numeric:true}));
  const cn=new Map(all.map(r=>[r.ck,r.conName])), on=Object.entries(f).filter(([k,v])=>v&&!(fixType&&k==='type')).length;
  const body=`<div class="fl"><label class="grow"><span>بحث برقم أو اسم</span><input id="q" type="search" value="${esc(f.q)}" placeholder="المستحق، العقد، المقاول، البند"></label>${fixType?'':opts('type','نوع المستحق',[['A',TYPES.A],['B',TYPES.B]],f.type)}${opts('ctr','المقاول',u('xk','contractor'),f.ctr)}${opts('con','العقد',u('ck','conNo').map(([k,v])=>[k,k==='∅'?v:`${v} ${cn.get(k)}`]),f.con)}${opts('itm','البند المالي',u('ik','itLabel'),f.itm)}${opts('ord','حالة أمر الصرف',[...new Set([...all.filter(r=>!fixType||r.src===fixType).map(r=>r.order),...(f.ord?[f.ord]:[])])].sort().map(x=>[x,x]),f.ord)}${opts('pri','أولوية الصرف',[...PRI.map(p=>[p,p]),['high','حرجة أو عالية']],f.pri)}${on?`<button class="btn ghost" data-act="clear">مسح التصفية (${on})</button>`:''}</div>`;
  return fold?`<details class="filters" id="ff" ${on||V.fopen?'open':''}><summary>تصفية البيانات${on?` <b>(${on})</b>`:''}</summary>${body}</details>`:`<section class="filters" aria-label="أدوات التصفية">${body}</section>`; }

/* ===== الجداول =====
   العمود: k المفتاح، l العنوان، t النوع (txt أو num أو money)، get القيمة للفرز، html العرض، exp قيمة التصدير، c الصنف، x:0 لا يُصدَّر */
const colV=(c,r)=>c.get?c.get(r):r[c.k], isNum=c=>c.t==='money'||c.t==='num';
function sortRows(id,cols,rows,def){ const s=V.sort[id]||def; if(!s) return rows; const c=cols.find(c=>c.k===s.k); if(!c) return rows;
  return [...rows].sort((a,b)=>{ const x=colV(c,a), y=colV(c,b); return s.d*(isNum(c)||typeof x==='number'&&typeof y==='number'?(x??-Infinity)-(y??-Infinity)||0:String(x??'').localeCompare(String(y??''),'ar',{numeric:true})); }); }
function tbl(id,title,cols,rows,opt={}){ cols=cols.filter(Boolean); const s=V.sort[id]||opt.sort, rs=sortRows(id,cols,rows,opt.sort), show=V.more[id]?rs:rs.slice(0,opt.lim||200);
  const fv=(c,v)=>c.t==='money'?fmtS(v):c.t==='num'?fmtN(v):esc(v===''||v===null||v===undefined?'—':v);
  if(!opt.noExp) T.push({id,name:title,cols:cols.filter(c=>c.x!==0),rows:rs});
  const foot=opt.foot?`<tfoot><tr>${cols.map((c,i)=>`<td class="${isNum(c)?'n':''} ${c.c||''}">${i===0?'<b>الإجمالي</b>':opt.foot[c.k]!==undefined?`<b>${fv(c,opt.foot[c.k])}</b>`:''}</td>`).join('')}</tr></tfoot>`:'';
  const th=c=>c.x===0&&!c.get?`<th scope="col" class="${c.c||''}">${c.l}</th>`:`<th scope="col" class="${isNum(c)?'n':''} ${c.c||''}" ${s&&s.k===c.k?`aria-sort="${s.d>0?'ascending':'descending'}"`:''}><button class="sh" data-sort="${id}|${c.k}" ${isNum(c)?'data-num':''}>${c.l}<i>${s&&s.k===c.k?(s.d>0?'▲':'▼'):'↕'}</i></button><span class="po">${c.l}</span></th>`;
  return `<div class="tw ${opt.cls||''}" data-tw="${id}"><table><thead><tr>${cols.map(th).join('')}</tr></thead>
  <tbody>${show.map(r=>`<tr>${cols.map(c=>`<td class="${isNum(c)?'n':''} ${c.c||''}">${c.html?c.html(r):fv(c,colV(c,r))}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length}" class="muted">لا نتائج ضمن التصفية الحالية.</td></tr>`}</tbody>${foot}</table></div>${rs.length>show.length?`<button class="btn ghost more" data-more="${id}">عرض كل الصفوف (${fmtN(rs.length)})</button>`:''}`; }

/* حقلا الأولوية اليدوية: يُكتبان في D.pri وحده، وتقرأ منه كل الصفحات */
const priSel=(r,name='')=>`<select class="ps ${PRIK[r.pri]}" ${name?`name="${name}"`:`data-pri="${esc(r.key)}"`} aria-label="أولوية الصرف">${PRI.map(p=>`<option ${p===r.pri?'selected':''}>${p}</option>`).join('')}</select>`;
const C={
  uid:{k:'uid',l:'رقم المستحق أو المعرف',t:'txt',html:r=>`<bdi>${esc(r.uid)}</bdi>${r.gen?'<small>معرف تلقائي</small>':''}`,c:'nw id'},
  pri:{k:'pri',l:'أولوية الصرف',t:'txt',get:r=>PRI.indexOf(r.pri),exp:r=>r.pri,html:r=>`${priSel(r)}<span class="po">${chip(r.pri)}</span>`,c:'nw'},
  why:{k:'why',l:'سبب الأولوية',t:'txt',exp:whyT,html:r=>`<input class="wi" data-why="${esc(r.key)}" value="${esc(r.why)}" placeholder="${NOWHY}" maxlength="300" aria-label="سبب الأولوية"><span class="po">${esc(whyT(r))}</span>`,c:'wy'},
  priV:{k:'pri',l:'أولوية الصرف',t:'txt',get:r=>PRI.indexOf(r.pri),exp:r=>r.pri,html:r=>chip(r.pri),c:'nw'},
  whyV:{k:'why',l:'سبب الأولوية',t:'txt',get:whyT},
  type:{k:'type',l:'نوع المستحق',t:'txt',html:r=>tchip(r.src),c:'nw'}, ctr:{k:'contractor',l:'اسم المقاول',t:'txt'}, conNo:{k:'conNo',l:'رقم العقد',t:'txt',html:r=>`<bdi>${esc(r.conNo)}</bdi>`,c:'nw'},
  conRef:{k:'conRef',l:'الرقم المرجعي للعقد',t:'txt',html:r=>`<bdi>${esc(r.conRef||'—')}</bdi>`,c:'nw'}, conName:{k:'conName',l:'اسم العقد',t:'txt'}, item:{k:'itLabel',l:'البند المالي',t:'txt'},
  value:{k:'value',l:'قيمة المستحق (ر.س)',t:'money'}, ord:{k:'order',l:'حالة أمر الصرف',t:'txt'}, date:{k:'date',l:'تاريخ الاعتماد',t:'txt',html:r=>`<bdi>${esc(r.date||'—')}</bdi>`,c:'nw'},
  src:{k:'n',l:'المصدر',t:'txt',get:r=>r.src+(r.added?'~':'')+String(r.added?r.key.split('+')[1]:r.n).padStart(7,'0'),exp:r=>r.added?`${SRCN[r.src]}، إضافة يدوية`:`${SRCN[r.src]}، صف ${r.n}${r.edited?'، معدّل يدويًا':''}`,html:r=>`${SRCN[r.src]}، ${r.added?'إضافة يدوية':'صف '+r.n}${r.edited&&!r.added?'<small>معدّل يدويًا</small>':''}`,c:'nw'},
  act:{k:'act',l:'إجراءات',t:'txt',x:0,html:r=>`<span class="acts"><button class="btn sm ghost" data-ed="${esc(r.key)}">تعديل</button><button class="btn sm ghost danger" data-del="${esc(r.key)}">حذف</button></span>`,c:'nw np'}};
const dateCol=()=>M.recs.some(r=>r.date)&&C.date;
const detailCols=t=>[C.uid,C.pri,C.why,t&&C.type,C.ctr,C.conNo,C.conName,C.item,C.value,C.ord,dateCol(),C.src,C.act];
const claims=(id,title,rs,opt={})=>tbl(id,title,opt.cols||detailCols(1),rs,{foot:{value:sumOf(rs)},cls:'wide',...opt});
/* ملخص الأولوية اليدوية وأسبابها لأي مجموعة (مقاول أو عقد أو بند) */
const grpPri=x=>PRI.map(p=>[p,x.recs.filter(r=>r.pri===p).length]).filter(a=>a[1]);
const grpWhy=x=>[...new Set(x.recs.map(r=>r.why).filter(Boolean))];
const PRC={k:'gp',l:'أولوية الصرف',t:'txt',get:x=>Math.min(...x.recs.map(r=>PRI.indexOf(r.pri))),exp:x=>grpPri(x).map(a=>`${a[0]}: ${a[1]}`).join('، '),html:x=>`<span class="chips">${grpPri(x).map(a=>chip(a[0],a[1])).join('')}</span>`};
const WYC={k:'gw',l:'سبب الأولوية',t:'txt',get:x=>grpWhy(x).join('، ')||NOWHY,html:x=>{ const w=grpWhy(x); return w.length?esc(w.slice(0,3).join('، '))+(w.length>3?`<small>و${w.length-3} غيرها</small>`:''):`<span class="muted">${NOWHY}</span>`; }};
const lnk=(go,t,b)=>`<button class="link" data-go="${J(go)}">${b?`<bdi>${esc(t)}</bdi>`:esc(t)}</button>`;
const nAB=[{k:'nA',l:'بلا سيولة',t:'num'},{k:'nB',l:'بلا أمر صرف',t:'num'}], cN={k:'n',l:'عدد المستحقات',t:'num'}, cS={k:'sum',l:'إجمالي القيمة (ر.س)',t:'money'}, cC={k:'c',l:'عدد العقود',t:'num',get:x=>x.con.size};
const footG=rs=>({n:rs.length,nA:rs.filter(r=>r.src==='A').length,nB:rs.filter(r=>r.src==='B').length,sum:sumOf(rs)}), SUMD={k:'sum',d:-1};
/* من صفحة ملف واحد ينتقل الرابط إلى مستحقات ذلك الملف فقط، حتى يطابق الرقم المعروض */
const goF=(f,src)=>({f:src?{...f,type:src}:f});
const ctrTable=(id,rs,src)=>tbl(id,'تحليل المقاولين',[{k:'l',l:'المقاول',t:'txt',get:x=>x.r0.contractor,html:x=>lnk(goF({ctr:x.k},src),x.r0.contractor)},cC,cN,...(src?[]:nAB),cS,PRC,WYC],agg(rs,'xk'),{sort:SUMD,foot:{...footG(rs),c:counts(rs).con}});
const conTable=(id,rs,src)=>tbl(id,'تحليل العقود',[{k:'l',l:'رقم العقد',t:'txt',get:x=>x.r0.conNo,html:x=>lnk(goF({con:x.k},src),x.r0.conNo,1),c:'nw'},{k:'nm',l:'اسم العقد',t:'txt',get:x=>x.r0.conName},{k:'ct',l:'المقاول',t:'txt',get:x=>[...new Set(x.recs.map(r=>r.contractor))].join('، ')},{k:'it',l:'البند المالي',t:'txt',get:x=>[...new Set(x.recs.map(r=>r.itLabel))].join('، ')},cN,...(src?[]:nAB),cS,{k:'or',l:'حالة أمر الصرف',t:'txt',get:x=>[...x.ord].join('، ')},PRC,WYC],agg(rs,'ck'),{sort:SUMD,foot:footG(rs)});
const itmTable=(id,rs,src)=>tbl(id,'تحليل البنود المالية',[{k:'no',l:'رقم البند',t:'txt',get:x=>x.r0.itNo,html:x=>`<bdi>${esc(x.r0.itNo||'—')}</bdi>`,c:'nw'},{k:'nm',l:'اسم البند',t:'txt',get:x=>x.r0.itName||(x.k==='∅'?'بند غير محدد':'بلا اسم'),html:x=>lnk(goF({itm:x.k},src),x.r0.itName||(x.k==='∅'?'بند غير محدد':'بلا اسم'))},cC,cN,...(src?[]:nAB),cS,PRC,WYC],agg(rs,'ik'),{sort:SUMD,foot:footG(rs)});
const ordTable=(id,rs)=>tbl(id,'حسب حالة أمر الصرف',[{k:'k',l:'حالة أمر الصرف',t:'txt'},cN,cS,PRC],agg(rs,'order'),{sort:SUMD,foot:footG(rs)});
/* قائمة ما حدده المستخدم حرجًا أو عاليًا */
const highList=(id,rs)=>{ const h=rs.filter(isHigh).sort(byPri); return h.length?tbl(id,'محددة يدويًا حرجة أو عالية',[C.priV,C.whyV,C.uid,C.type,C.ctr,C.conNo,C.value],h,{lim:10,foot:{value:sumOf(h)}}):none('لم تُحدد مستحقات بأولوية حرجة أو عالية.'); };

/* ===== الرسوم: HTML وCSS فقط ===== */
function hbars(rows,w=170){ const mx=Math.max(1e-9,...rows.map(r=>r.v)); return rows.length?`<div class="bars" style="--lw:${w}px">${rows.map(r=>`<button class="bar" data-go="${J(r.go||{})}" data-tip="${esc(r.tip)}"><span>${r.lh||esc(r.l)}</span><i>${r.seg.filter(s=>s[0]>0).map(([v,c])=>`<em class="${c}" style="width:${v/mx*100}%"></em>`).join('')}</i><b>${r.t}</b></button>`).join('')}</div>`:none('لا نتائج ضمن التصفية الحالية.'); }
const legendT=()=>`<div class="legend"><span><i class="sw tA"></i>${TYPES.A}</span><span><i class="sw tB"></i>${TYPES.B}</span></div>`;
const grpBar=(x,l,go)=>({l,v:x.sum,t:`${fmtM(x.sum)}`,seg:[[x.A,'tA'],[x.B,'tB']],go,tip:`${l}: ${fmtS(x.sum)} ر.س في ${plural(x.n,CL)}`});
const topBy=(rs,key,n)=>agg(rs,key).filter(x=>x.k!=='∅').sort((a,b)=>b.sum-a.sum).slice(0,n);
function typeChart(rs){ const g=['A','B'].map(s=>{ const a=rs.filter(r=>r.src===s); return {s,n:a.length,v:Math.max(0,sumOf(a))}; }), t=g[0].v+g[1].v||1;
  return `<div class="split" role="img" aria-label="توزيع القيمة حسب النوع">${g.filter(x=>x.v>0).map(x=>`<i class="t${x.s}" style="flex:${x.v/t}" data-tip="${esc(`${TYPES[x.s]}: ${fmtS(x.v)} ر.س`)}"></i>`).join('')}</div><div class="two">${g.map(x=>`<button class="tcard" data-go="${J({f:{type:x.s}})}"><span><i class="sw t${x.s}"></i>${TYPES[x.s]}</span><b>${fmtM(x.v)}</b><small>${plural(x.n,CL)}</small></button>`).join('')}</div>`; }
function priChart(rs){ return hbars(PRI.map(p=>{ const a=rs.filter(r=>r.pri===p), v=sumOf(a); return {lh:chip(p),v:Math.max(0,v),t:`${fmtN(a.length)} <small>${fmtM(v)}</small>`,seg:[[v,'b'+PRIK[p]]],go:{f:{pri:p}},tip:`${p}: ${fmtS(v)} ر.س في ${plural(a.length,CL)}`}; }),110); }
function itemChart(rs){ const g=agg(rs,'ik').sort((a,b)=>b.sum-a.sum), a=g.slice(0,10).map(x=>grpBar(x,x.r0.itLabel,{f:{itm:x.k}})), rest=g.slice(10);
  if(rest.length){ const s=k=>rest.reduce((t,x)=>t+x[k],0); a.push({...grpBar({sum:s('sum'),A:s('A'),B:s('B'),n:s('n')},`بنود أخرى (${rest.length})`,{tab:'itm'})}); } return hbars(a,200); }

/* ===== الصفحات ===== */
const kpi=(l,[n,u],lines,go,c='')=>`<button class="kpi ${c}" data-go="${J(go)}"><span>${l}</span><b>${n} <small>${u}</small></b>${lines.filter(Boolean).map(x=>`<em>${x}</em>`).join('')}<u>عرض التفاصيل</u></button>`;
const dataState=()=>D.raw.A&&D.raw.B?'الملفان مرفوعان':D.raw.A?'الملف الأول فقط':D.raw.B?'الملف الثاني فقط':'لا توجد بيانات';
const pageTools=()=>`<button class="btn ghost" data-act="expPage">تصدير Excel</button><button class="btn ghost" data-act="csvPage">تصدير CSV</button><button class="btn ghost" data-act="print">طباعة</button>`;
/* قبل رفع أي ملف: دعوة إلى الرفع، دون أي بيانات افتراضية */
const NEEDS=['dash','sum','all','fa','fb','ctr','con','itm','pri'];
const emptyBody=t=>`<section class="panel empty"><h2>${t}</h2><p>ارفعوا ملفي المستحقات لتظهر المؤشرات والرسوم والجداول.</p><div class="tools"><button class="btn" data-tab="upd">تحديث البيانات</button>${impBtn('استيراد نسخة مشاركة')}</div></section>`;
function filePage(src){ if(!D.raw[src]) return {h1:TITLE[src==='A'?'fa':'fb'],body:emptyBody(`لم يُرفع ${SRCN[src]} بعد`)};
  const rs=scoped({type:src}), k=counts(rs), id=src;
  return {h1:TITLE[src==='A'?'fa':'fb'],sub:`${FILEN[src]}: ${factsLine(k)}`,tools:pageTools(),
   body:filters(src)+`<div class="strip">${[[fmtM(k.v),'إجمالي القيمة'],[fmtN(k.n),'عدد المستحقات'],[fmtN(k.con),'العقود'],[fmtN(k.ctr),'المقاولون'],[fmtN(k.it),'البنود المالية']].map(x=>`<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>`+
    panel('الكشف التفصيلي',claims('d'+id,TITLE[src==='A'?'fa':'fb'],rs,{cols:detailCols(0)}),'حددوا أولوية الصرف واكتبوا سببها من الجدول مباشرة.')+
    `<div class="g2">${panel('حسب أولوية الصرف اليدوية',priChart(rs))}${panel('حسب حالة أمر الصرف',ordTable('o'+id,rs))}</div>`+panel('حسب المقاول',ctrTable('c'+id,rs,src))+panel('حسب العقد',conTable('k'+id,rs,src))+panel('حسب البند المالي',itmTable('i'+id,rs,src))}; }
const PAGES={
dash(){ const rs=scoped(), k=counts(rs), a=rs.filter(r=>r.src==='A'), b=rs.filter(r=>r.src==='B'), h=rs.filter(isHigh), pctOf=v=>k.v>0?`${pc(v,k.v)}% من إجمالي القيمة`:'';
  const vk=(l,x,go,c)=>kpi(l,short(sumOf(x)),[plural(x.length,CL),pctOf(sumOf(x))],go,c);
  const tl=(key,lab,fk)=>`<ol class="tl">${topBy(rs,key,5).map(x=>`<li>${lnk({f:{[fk]:x.k}},lab(x))}<b>${fmtM(x.sum)}</b></li>`).join('')||'<li class="muted">لا نتائج</li>'}</ol>`;
  const facts=[['إجمالي قيمة المستحقات',fmtS(k.v)+' ر.س'],['إجمالي عدد المستحقات',plural(k.n,CL)],['أوامر صرف بلا سيولة',fmtS(sumOf(a))+' ر.س'],['مستحقات معتمدة بلا أوامر صرف',fmtS(sumOf(b))+' ر.س'],['أولوية حرجة وعالية (تحديد يدوي)',fmtS(sumOf(h))+' ر.س']];
  return {h1:'لوحة المعلومات التنفيذية للمستحقات المالية',meta:1,tools:`<button class="btn" data-tab="upd">تحديث البيانات</button><button class="btn ghost" data-act="expAll">تصدير التقرير</button><button class="btn ghost" data-act="print">طباعة التقرير</button>`,
   body:filters('',1)+`<div class="kpis">${kpi('إجمالي قيمة المستحقات',short(k.v),[fmtS(k.v)+' ر.س'],{tab:'all'},'hero')}${kpi('إجمالي عدد المستحقات',[fmtN(k.n),'مستحق'],[`${fmtN(a.length)} بلا سيولة، ${fmtN(b.length)} بلا أمر صرف`],{tab:'all'})}${kpi('عدد العقود',[fmtN(k.con),'عقد'],[plural(k.n,CL)],{tab:'con'})}${kpi('عدد المقاولين',[fmtN(k.ctr),'مقاول'],[plural(k.n,CL)],{tab:'ctr'})}
     ${vk('أوامر صرف بلا سيولة',a,{tab:'fa'},'w tAb')}${vk('مستحقات معتمدة بلا أوامر صرف',b,{tab:'fb'},'w tBb')}${vk('أولوية حرجة أو عالية',h,{tab:'pri',f:{pri:'high'}},'w hi')}</div>`+
   panel('الملخص التنفيذي',`<div class="exec"><dl>${facts.map(f=>`<div><dt>${f[0]}</dt><dd>${f[1]}</dd></div>`).join('')}</dl><div><h3>أعلى المقاولين حسب القيمة</h3>${tl('xk',x=>x.r0.contractor,'ctr')}</div><div><h3>أعلى العقود حسب القيمة</h3>${tl('ck',x=>`${x.r0.conNo} ${x.r0.conName}`,'con')}</div></div><h3>مستحقات حددها المستخدم حرجة أو عالية</h3>${highList('hd',rs)}`)+
   `<div class="g2">${panel('توزيع المستحقات حسب النوع',typeChart(rs))}${panel('توزيع المستحقات حسب أولوية الصرف اليدوية',priChart(rs),'العدد ثم القيمة، وطول الشريط يمثل القيمة.')}
   ${panel('أعلى عشرة مقاولين حسب القيمة',legendT()+hbars(topBy(rs,'xk',10).map(x=>grpBar(x,x.r0.contractor,{f:{ctr:x.k}}))))}${panel('أعلى عشرة عقود حسب القيمة',legendT()+hbars(topBy(rs,'ck',10).map(x=>grpBar(x,`${x.r0.conNo} ${x.r0.conName}`,{f:{con:x.k}})),200))}</div>`+
   panel('توزيع المستحقات حسب البند المالي',legendT()+itemChart(rs),'','nb')}; },
sum(){ const rs=scoped(), k=counts(rs), byT=['A','B'].map(s=>({s,recs:rs.filter(r=>r.src===s),...counts(rs.filter(r=>r.src===s))}));
  const pt=PRI.map(p=>{ const a=rs.filter(r=>r.pri===p), A=a.filter(r=>r.src==='A'), B=a.filter(r=>r.src==='B'); return {p,recs:a,nA:A.length,vA:sumOf(A),nB:B.length,vB:sumOf(B),n:a.length,v:sumOf(a)}; });
  return {h1:TITLE.sum,sub:`${factsLine(k)} لدى ${plural(k.ctr,CT)} في ${plural(k.con,CN)}`,tools:pageTools(),
   body:filters()+panel('حسب نوع المستحق',tbl('st','حسب نوع المستحق',[{k:'s',l:'نوع المستحق',t:'txt',get:x=>TYPES[x.s],html:x=>lnk({f:{type:x.s}},TYPES[x.s])},{k:'n',l:'عدد المستحقات',t:'num'},{k:'con',l:'العقود',t:'num'},{k:'ctr',l:'المقاولون',t:'num'},{k:'it',l:'البنود',t:'num'},{k:'v',l:'إجمالي القيمة (ر.س)',t:'money'},{...PRC,get:x=>x.s}],byT,{foot:k}),'العقد أو المقاول الموجود في الملفين يُعد مرة واحدة في الإجمالي.')+
   panel('أولوية الصرف اليدوية حسب نوع المستحق',tbl('sp','أولوية الصرف حسب النوع',[{k:'p',l:'أولوية الصرف',t:'txt',get:x=>PRI.indexOf(x.p),exp:x=>x.p,html:x=>chip(x.p)},{k:'nA',l:'عدد بلا سيولة',t:'num'},{k:'vA',l:'قيمة بلا سيولة (ر.س)',t:'money'},{k:'nB',l:'عدد بلا أمر صرف',t:'num'},{k:'vB',l:'قيمة بلا أمر صرف (ر.س)',t:'money'},{k:'n',l:'إجمالي العدد',t:'num'},{k:'v',l:'إجمالي القيمة (ر.س)',t:'money'},WYC],pt,{foot:{nA:byT[0].n,vA:byT[0].v,nB:byT[1].n,vB:byT[1].v,n:k.n,v:k.v}}))+
   panel('مستحقات حددها المستخدم حرجة أو عالية',highList('hs',rs))+panel('حسب حالة أمر الصرف',ordTable('so',rs))}; },
all(){ const rs=scoped(); return {h1:'تفاصيل المستحقات',sub:factsLine(counts(rs)),tools:`<button class="btn" data-act="addClaim">إضافة مستحق</button>`+pageTools(),
   body:filters()+panel('الكشف الموحد',claims('all','تفاصيل المستحقات',rs),'حددوا أولوية الصرف واكتبوا سببها من الجدول مباشرة، ويُحفظان فورًا. زر «تعديل» يفتح بقية الحقول مع حفظ وإلغاء.')}; },
fa(){ return filePage('A'); }, fb(){ return filePage('B'); },
ctr(){ const rs=scoped(); return {h1:TITLE.ctr,sub:`${plural(counts(rs).ctr,CT)}، ${factsLine(counts(rs))}`,tools:pageTools(),body:filters()+panel('المقاولون',ctrTable('ctr',rs),'اضغطوا اسم المقاول لعرض مستحقاته.')}; },
con(){ const rs=scoped(); return {h1:TITLE.con,sub:`${plural(counts(rs).con,CN)}، ${factsLine(counts(rs))}`,tools:pageTools(),body:filters()+panel('العقود',conTable('con',rs),'اضغطوا رقم العقد لعرض مستحقاته.')}; },
itm(){ const rs=scoped(); return {h1:TITLE.itm,sub:`${plural(counts(rs).it,CI)}، ${factsLine(counts(rs))}`,tools:pageTools(),body:filters()+panel('البنود المالية',itmTable('itm',rs),'اضغطوا اسم البند لعرض مستحقاته.')}; },
pri(){ const rs=scoped().sort(byPri); return {h1:TITLE.pri,sub:'ترتيب للعرض حسب التصنيف الذي يحدده المستخدم يدويًا.',tools:pageTools(),
   body:filters()+`<div class="strip">${PRI.map(p=>{ const a=rs.filter(r=>r.pri===p); return `<button data-go="${J({tab:'pri',f:{pri:p}})}">${chip(p)}<b>${fmtN(a.length)}</b><span>${fmtM(sumOf(a))}</span></button>`; }).join('')}</div>`+
   panel('المستحقات حسب الأولوية',claims('pri','ترتيب أولوية الصرف',rs,{cols:[C.pri,C.why,C.uid,C.type,C.ctr,C.conNo,C.conRef,C.item,C.value,dateCol()]}))}; },
upd(){ const card=src=>{ const R=D.raw[src], rs=M.recs.filter(r=>r.src===src);
    return `<section class="panel up"><header><h2>${SRCN[src]}</h2><p>${FILEN[src]}</p></header>${R?`<dl class="facts"><div class="full"><dt>اسم الملف</dt><dd>${esc(R.file)}</dd></div><div><dt>الصفوف</dt><dd>${fmtN(R.rows.length)}</dd></div><div><dt>الأعمدة</dt><dd>${fmtN(R.head.length)}</dd></div><div><dt>الإجمالي (ر.س)</dt><dd>${fmtS(sumOf(rs))}</dd></div><div><dt>وقت الرفع</dt><dd>${fmtDT(R.at)}</dd></div></dl>${M.skip[src]?none(`${plural(M.skip[src],CR)} إجمالي في الملف لا يُحسب مستحقًا.`):''}`:'<p class="flag">لم يُرفع هذا الملف بعد.</p>'}
     <div class="tools"><label class="btn">رفع ${SRCN[src]}<input type="file" accept=".xlsx" data-up="${src}"></label>${R?`<button class="btn ghost" data-tab="${src==='A'?'ra':'rb'}">معاينة البيانات</button>`:''}<button class="btn ghost" data-tpl="${src}">تنزيل قالب فارغ</button>${D.prev[src]!==undefined?`<button class="btn ghost" data-undo="${src}">إلغاء آخر تحديث</button>`:''}</div></section>`; };
  const ps=['A','B'].filter(s=>V.pend[s]), miss=s=>FIELDS[s].filter(f=>f[2]&&!(V.pend[s].map[f[0]]>=0));
  const pv=ps.map(s=>{ const {raw:R,map}=V.pend[s], P=planSwap(D,s,R,map), ms=miss(s), pn=P.kept+P.lost.length, nn=P.news.filter(r=>r.fp!==NOPRI).length, sk=R.rows.length-P.news.length;
    const pairT=ms.length?`<div class="flag">أعمدة لم يُتعرف عليها. اختاروا العمود المقابل:<div class="tools">${ms.map(([k,l])=>`<label class="fld">${l}<select data-pmap="${s}|${k}"><option value="-1">اختاروا العمود</option>${R.head.map((h,i)=>`<option value="${i}">${esc(h||`عمود ${i+1}`)}</option>`).join('')}</select></label>`).join('')}</div></div>`:'';
    const notes=[sk?`${plural(sk,CR)} إجمالي لا يُحسب مستحقًا.`:'',pn?`تُنقل الأولوية اليدوية إلى ${plural(P.kept,CL)} من ${fmtN(pn)}.`:'',P.lost.length?`لم يُعثر في الملف الجديد على: ${P.lost.slice(0,15).map(r=>`<bdi>${esc(r.uid)}</bdi>`).join('، ')}${P.lost.length>15?'…':''}.`:'',P.add.length?`تبقى ${plural(P.add.length,CL)} مضافة يدويًا.`:'',nn?`في الملف أولوية مكتوبة لعدد ${plural(nn,CL)}.`:''].filter(Boolean);
    return `<div class="pv"><h3>${SRCN[s]}: <bdi>${esc(R.file)}</bdi></h3><p>${plural(R.rows.length,CR)}، ${plural(R.head.length,CO)}، بإجمالي ${fmtS(sumOf(P.news))} ر.س</p>${pairT}${notes.length?`<ul class="plain">${notes.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}<div class="tw"><table><thead><tr>${R.head.map((h,i)=>`<th scope="col">${esc(h||`عمود ${i+1}`)}</th>`).join('')}</tr></thead><tbody>${R.rows.slice(0,8).map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${R.rows.length>8?none(`أول 8 صفوف من ${fmtN(R.rows.length)}.`):''}</div>`; }).join('');
  return {h1:TITLE.upd,sub:isEmpty()?'ارفعوا الملفين ثم اعتمدوا المعاينة. تُقرأ الملفات داخل المتصفح ولا تُرسل إلى أي مكان.':`آخر تحديث: ${fmtDT(D.updated)}. تُقرأ الملفات داخل المتصفح ولا تُرسل إلى أي مكان.`,
   body:(ps.length?panel('معاينة قبل الاعتماد',pv+`<div class="tools"><button class="btn" data-act="approve" ${ps.some(s=>miss(s).length)?'disabled':''}>اعتماد وتحديث التحليل</button><button class="btn ghost" data-act="cancelPend">إلغاء</button></div>`,'لم تتغير البيانات الحالية بعد.','pend'):'')+
   `<div class="g2">${card('A')}${card('B')}</div>`+sharePanel()+editsPanel()+
   `<div class="g2">${panel('التصدير والطباعة',`<div class="tools"><button class="btn" data-act="expAll">تصدير المصنف الكامل (Excel)</button><button class="btn ghost" data-act="csvAll">تصدير الكشف الموحد (CSV)</button><button class="btn ghost" data-act="printDash">طباعة لوحة المعلومات أو حفظها PDF</button></div>`,'يشمل التصدير أولوية الصرف اليدوية وسببها.')}${panel('النسخ الاحتياطي والحفظ المحلي',`<div class="tools"><button class="btn ghost" data-act="bak">تصدير نسخة احتياطية</button>${impBtn('استيراد نسخة احتياطية')}<button class="btn ghost danger" data-act="wipe">${SHARE?'إلغاء تعديلات هذا الجهاز':'مسح البيانات المحلية'}</button></div>`,V.auto?'تُحفظ البيانات والتعديلات تلقائيًا في متصفح هذا الجهاز فقط.':'<b class="bad">تعذر الحفظ التلقائي في هذا المتصفح. صدّروا نسخة احتياطية قبل الإغلاق.</b>')}</div>`}; },
raw(src){ const R=D.raw[src], t=TITLE[src==='A'?'ra':'rb']; if(!R) return {h1:t,body:emptyBody(`لم يُرفع ${SRCN[src]} بعد`)};
  const rows=R.rows.map((r,j)=>({n:R.rn[j],r,m:M.byKey.get(src+':'+R.rn[j])}));
  return {h1:t,sub:`<bdi>${esc(R.file)}</bdi>، ${plural(R.rows.length,CR)}، ${plural(R.head.length,CO)}`,tools:pageTools(),
   body:panel('الصفوف كما وردت في الملف',tbl('raw'+src,t,[{k:'n',l:'صف الملف',t:'num'},...R.head.map((h,i)=>({k:'c'+i,l:esc(h||`عمود ${i+1}`),le:h||`عمود ${i+1}`,t:'txt',get:x=>x.r[i]})),{k:'mp',l:'أولوية الصرف (يدوية)',t:'txt',get:x=>x.m?PRI.indexOf(x.m.pri):9,exp:x=>x.m?x.m.pri:'',html:x=>x.m?chip(x.m.pri):'—',c:'sep'},{k:'mw',l:'سبب الأولوية (يدوي)',t:'txt',get:x=>x.m?whyT(x.m):''}],rows),'للعرض فقط ولا تتغير. آخر عمودين من تحديد المستخدم وليسا من الملف.')}; },
ra(){ return PAGES.raw('A'); }, rb(){ return PAGES.raw('B'); },
set(){ const mapT=src=>{ const R=D.raw[src]; if(!R) return none('ارفعوا الملف أولًا لربط أعمدته.'); const m=D.map[src]||{};
    return `<div class="tw"><table><thead><tr><th scope="col">الحقل المعتمد</th><th scope="col">العمود في الملف</th><th scope="col">مثال من أول صف</th></tr></thead><tbody>${FIELDS[src].map(([k,l,req])=>`<tr><td><b>${l}</b>${req?' <small>إلزامي</small>':''}</td><td><select data-map="${src}|${k}"><option value="-1">غير مربوط</option>${R.head.map((h,i)=>`<option value="${i}" ${m[k]===i?'selected':''}>${esc(h||`عمود ${i+1}`)}</option>`).join('')}</select></td><td><bdi>${m[k]>=0?esc(R.rows[0]?.[m[k]]):'—'}</bdi></td></tr>`).join('')}</tbody></table></div><div class="tools"><button class="btn ghost" data-remap="${src}">إعادة الربط التلقائي</button></div>`; };
  return {h1:TITLE.set,sub:'تُطبق الإعدادات فورًا على كل الصفحات وتُحفظ على هذا الجهاز.',
   body:`<div class="g2">${panel(`ربط أعمدة ${SRCN.A}`,mapT('A'),FILEN.A)}${panel(`ربط أعمدة ${SRCN.B}`,mapT('B'),FILEN.B)}</div>`+
   panel('قاموس البنود المالية',`<textarea id="dict" rows="5" placeholder="رقم البند | اسم البند">${esc((D.set.items||[]).map(p=>`${p.no} | ${p.name}`).join('\n'))}</textarea><div class="tools"><button class="btn" data-act="dict">حفظ القاموس</button></div>`,'يُبنى تلقائيًا من الملف الأول. أضيفوا هنا ما لا يظهر فيه، سطرًا لكل بند: الرقم | الاسم.')}; },
ver(){ return {h1:TITLE.ver,sub:`الإصدار ${VER}، بتاريخ ${fmtD(VDATE)}`,body:panel('الإصدارات',tbl('ver','الإصدارات',[{k:'v',l:'الإصدار',t:'txt',get:x=>x[0]},{k:'d',l:'التاريخ',t:'txt',get:x=>x[1],html:x=>fmtD(x[1]),c:'nw'},{k:'t',l:'المحتوى',t:'txt',get:x=>x[2]}],VERSIONS))+panel('سجل تحديث البيانات',D.log.length?tbl('log','سجل التحديث',[{k:'t',l:'الوقت',t:'txt',html:x=>fmtDT(x.t),c:'nw'},{k:'src',l:'الملف',t:'txt',get:x=>SRCN[x.src]||'—'},{k:'a',l:'العملية',t:'txt'},{k:'f',l:'التفاصيل',t:'txt'},{k:'n',l:'الصفوف',t:'num'},{k:'v',l:'الإجمالي (ر.س)',t:'money',get:x=>x.v===''?null:x.v}],D.log,{sort:{k:'t',d:-1}}):none('لا عمليات بعد.'))}; },
guide(){ const ol=a=>`<ol class="steps">${a.map(x=>`<li>${x}</li>`).join('')}</ol>`; return {h1:TITLE.guide,body:`<div class="g2">${panel('رفع الملفين وتحديث البيانات',ol(['افتحوا <b>تحديث بيانات المستحقات</b>.','ارفعوا كل ملف في خانته بصيغة <b>xlsx</b>.','راجعوا المعاينة. إن لم يُتعرف على عمود إلزامي، اختاروه من القائمة.','اضغطوا <b>اعتماد وتحديث التحليل</b>.','للرجوع عن ملف: <b>إلغاء آخر تحديث</b>.']))}${panel('تحديد أولوية الصرف يدويًا',ol(['افتحوا <b>تفاصيل المستحقات</b> أو صفحة أي من الملفين أو صفحة ترتيب الأولوية.','اختاروا الأولوية من القائمة في صف المستحق.','اكتبوا السبب في الحقل المجاور ثم اضغطوا Enter.','تُحفظ القيمة فورًا وتظهر في كل الصفحات والتصدير.','للمسح: اختاروا «غير محددة» وامسحوا السبب، أو استخدموا «تراجع» من صفحة التحديث.']))}
   ${panel('نقل النظام والبيانات إلى جهاز آخر',ol(['من <b>تحديث بيانات المستحقات</b> اضغطوا <b>تصدير نسخة مشاركة كاملة</b>.','انقلوا الملف إلى الجهاز الآخر وافتحوه بنقرة مزدوجة. تظهر البيانات والأولويات فورًا.','واصلوا التعديل هناك، ثم اضغطوا <b>تصدير نسخة محدثة</b> وأرسلوا الملف الجديد.','لمن يعمل على نسخته الحالية: <b>استيراد نسخة مشاركة</b>. الاستيراد يستبدل البيانات ولا يدمجها.']))}${panel('الإضافة والتعديل والحذف',ol(['من <b>تفاصيل المستحقات</b> استخدموا «إضافة مستحق» أو «تعديل» أو «حذف».','«حفظ» يعتمد التعديل، و«إلغاء» يتركه.','الملف الأصلي لا يتغير، ويمكن التراجع من صفحة التحديث.']))}${panel('التصدير والطباعة',ol(['<b>تصدير التقرير</b> ينشئ مصنف Excel كاملًا.','أزرار أعلى كل صفحة تصدّر جداولها إلى Excel أو CSV حسب التصفية الحالية.','لملف PDF: اضغطوا «طباعة» ثم اختاروا «حفظ كـ PDF».']))}</div>`+
   panel('عند رفع نسخة أحدث من الملف',`<ul class="plain"><li>تنتقل الأولوية وسببها إلى المستحق نفسه بمطابقة رقمه، وإن لم يوجد رقم فبالعقد والمقاول والقيمة معًا.</li><li>ما تعذرت مطابقته تظهر أرقامه في المعاينة قبل الاعتماد.</li><li>إن كانت الأولوية مكتوبة في الملف ومحددة هنا أيضًا، يُعتمد ما حُدد هنا.</li></ul>`)+
   panel('الخصوصية والحفظ',`<ul class="plain"><li>تعمل الصفحة دون إنترنت، ولا تُرسل أي بيانات خارج الجهاز.</li><li>تُحفظ البيانات في متصفح هذا الجهاز. صدّروا نسخة احتياطية قبل نقل الملف أو مسح بيانات المتصفح.</li><li>نسخة المشاركة تحمل البيانات داخل الملف، ومن يحصل عليه يستطيع قراءتها.</li></ul>`)}; }
};
