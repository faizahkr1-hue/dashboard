'use strict';
/* ===== قراءة وكتابة إكسل داخل المتصفح دون مكتبات ===== */
const CRC=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[i]=c>>>0;}return b=>{let c=~0;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return ~c>>>0;};})();
function zip(files,mime='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'){
  const te=new TextEncoder(), out=[], cd=[]; let off=0;
  for(const [name,txt] of files){
    const n=te.encode(name), d=te.encode(txt), crc=CRC(d), h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,0x21,true);h.setUint32(14,crc,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,n.length,true);
    const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x800,true);c.setUint16(14,0x21,true);c.setUint32(16,crc,true);c.setUint32(20,d.length,true);c.setUint32(24,d.length,true);c.setUint16(28,n.length,true);c.setUint32(42,off,true);
    out.push(new Uint8Array(h.buffer),n,d); cd.push(new Uint8Array(c.buffer),n); off+=30+n.length+d.length;
  }
  const cl=cd.reduce((s,x)=>s+x.length,0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cl,true);e.setUint32(16,off,true);
  return new Blob([...out,...cd,new Uint8Array(e.buffer)],{type:mime});
}
async function unzip(buf,want=/\.(xml|rels)$/){
  const v=new DataView(buf), u=new Uint8Array(buf), td=new TextDecoder(); let e=buf.byteLength-22;
  while(e>=0 && v.getUint32(e,true)!==0x06054b50) e--;
  if(e<0) throw Error('الملف ليس ملفًا صالحًا أو أنه ناقص');
  const n=v.getUint16(e+10,true), m={}; let p=v.getUint32(e+16,true), total=0;
  for(let i=0;i<n;i++){
    const me=v.getUint16(p+10,true), cs=v.getUint32(p+20,true), us=v.getUint32(p+24,true), nl=v.getUint16(p+28,true), xl=v.getUint16(p+30,true), kl=v.getUint16(p+32,true), lo=v.getUint32(p+42,true);
    const name=td.decode(u.subarray(p+46,p+46+nl)); p+=46+nl+xl+kl;
    if(!want.test(name)) continue;
    total+=us; if(total>60e6) throw Error('الملف أكبر من الحد المسموح');
    const st=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true), raw=u.subarray(st,st+cs);
    m[name]= me===0 ? td.decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  }
  return m;
}
const colL=i=>{let s='';i++;while(i){s=String.fromCharCode(65+(i-1)%26)+s;i=Math.floor((i-1)/26);}return s;};
const xe=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function writeXlsx(sheets){
  const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main', rn='http://schemas.openxmlformats.org/officeDocument/2006/relationships', pk='http://schemas.openxmlformats.org/package/2006';
  const f=[['[Content_Types].xml',H+`<Types xmlns="${pk}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels',H+`<Relationships xmlns="${pk}/relationships"><Relationship Id="rId1" Type="${rn}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ['xl/workbook.xml',H+`<workbook xmlns="${ns}" xmlns:r="${rn}"><sheets>${sheets.map((s,i)=>`<sheet name="${xe(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
  ['xl/_rels/workbook.xml.rels',H+`<Relationships xmlns="${pk}/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${rn}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId99" Type="${rn}/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml',H+`<styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF04764A"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="49" applyNumberFormat="1"/><xf xfId="0" numFmtId="4" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`]];
  sheets.forEach((s,i)=>{
    const cell=(v,r,c,h)=> v===''||v==null ? '' : typeof v==='number' ? `<c r="${colL(c)}${r}"${s.money&&s.money.includes(c)?' s="3"':''}><v>${v}</v></c>` : `<c r="${colL(c)}${r}" t="inlineStr" s="${h?1:2}"><is><t xml:space="preserve">${xe(v)}</t></is></c>`;
    const last=Math.max(200,s.rows.length+200);
    const dv=(s.lists||[]).map(([c,ref])=>`<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="${colL(c)}2:${colL(c)}${last}"><formula1>${xe(ref)}</formula1></dataValidation>`);
    f.push([`xl/worksheets/sheet${i+1}.xml`,H+`<worksheet xmlns="${ns}"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.head.map((h,c)=>`<col min="${c+1}" max="${c+1}" width="${Math.max(14,String(h).length+4)}" customWidth="1"/>`).join('')}</cols><sheetData>${[s.head,...s.rows].map((r,k)=>`<row r="${k+1}">${r.map((v,c)=>cell(v,k+1,c,!k)).join('')}</row>`).join('')}</sheetData>${s.rows.length?`<autoFilter ref="A1:${colL(Math.max(0,s.head.length-1))}${s.rows.length+1}"/>`:''}${dv.length?`<dataValidations count="${dv.length}">${dv.join('')}</dataValidations>`:''}</worksheet>`]);
  });
  return zip(f);
}
async function readXlsx(buf){
  const z=await unzip(buf), px=s=>{const d=new DOMParser().parseFromString(s,'application/xml'); if(d.getElementsByTagName('parsererror').length) throw Error('محتوى الملف غير قابل للقراءة'); return d;}, tag=(d,n)=>[...d.getElementsByTagNameNS('*',n)];
  if(!z['xl/workbook.xml']) throw Error('الملف ليس ملف إكسل صالحًا (xlsx)');
  const txt=n=>tag(n,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
  const ss=z['xl/sharedStrings.xml']?tag(px(z['xl/sharedStrings.xml']),'si').map(txt):[];
  const rel={}; tag(px(z['xl/_rels/workbook.xml.rels']),'Relationship').forEach(r=>rel[r.getAttribute('Id')]=r.getAttribute('Target'));
  const out={};
  for(const s of tag(px(z['xl/workbook.xml']),'sheet')){
    const id=s.getAttribute('r:id')||s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'); let t=rel[id]; if(!t) continue;
    t=t.startsWith('/')?t.slice(1):'xl/'+t; if(!z[t]) continue;
    out[s.getAttribute('name').trim()]=tag(px(z[t]),'row').map((r,ri)=>{ const a=[]; let k=0; a.n=+r.getAttribute('r')||ri+1;
      for(const c of tag(r,'c')){ const rf=c.getAttribute('r'); if(rf){k=0;for(const ch of rf.replace(/\d/g,''))k=k*26+ch.charCodeAt(0)-64;k--;}
        const ty=c.getAttribute('t'), v=tag(c,'v')[0]; a[k++]= ty==='s'?ss[+v?.textContent]: ty==='inlineStr'?txt(c): ty==='str'||ty==='e'?(v?.textContent??''): v&&v.textContent!==''?+v.textContent:''; }
      return a; });
  }
  return out;
}

