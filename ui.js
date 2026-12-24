/* ---------- state ---------- */
const KEY='th-tax-planner-v1';
function blank(year){
  return {year,tab:0,campaign:year===2568,example:false,
    inc:{sal:{amt:0,wht:0},free:{amt:0,wht:0},int:{amt:0,wht:0,incl:false},
      div:{incl:true,rows:[{n:'',rate:20,amt:0}]},fund:{incl:true,rows:[{n:'',amt:0}]},
      rent:{amt:0,wht:0,m:'30',act:0},prof:{amt:0,wht:0,m:'30',act:0},
      contr:{amt:0,wht:0,m:'60',act:0},biz:{amt:0,wht:0,m:'60',act:0}},
    ded:{},don:{edu:0,gen:0}};
}
/* ข้อมูลแยกต่อปีภาษี: YS[ปี] = state ของปีนั้น (KEY เก็บปีที่เปิดอยู่ ใช้ร่วมกับข้อมูลเดิมได้เลย) */
const YKEY='th-tax-planner-v1-years';
const NOW_Y=new Date().getFullYear()+543;
const okS=x=>x&&x.inc&&x.ded&&x.inc.div&&x.inc.fund;
let S,YS={};
try{const t=localStorage.getItem(KEY);S=t?JSON.parse(t):null}catch(e){S=null}
try{const t=localStorage.getItem(YKEY);const o=t?JSON.parse(t):null;if(o&&typeof o==='object')YS=o}catch(e){YS={}}
/* ปีที่เปิดเมื่อเริ่มใช้: ม.ค.–มิ.ย. = ปีที่แล้ว (ช่วงยื่นภาษี) ที่เหลือ = ปีปัจจุบัน (วางแผน)
   เปิดซ้ำในแท็บเดิม (รีเฟรช) ให้คงปีที่เลือกไว้ */
const DEF_Y=new Date().getMonth()<6?NOW_Y-1:NOW_Y;
let sameSession=false;try{sameSession=!!sessionStorage.getItem('tp-sess');sessionStorage.setItem('tp-sess','1')}catch(e){}
if(!okS(S)){S=blank(DEF_Y)}
else if(!sameSession&&S.year!==DEF_Y){YS[S.year]=S;S=okS(YS[DEF_Y])?YS[DEF_Y]:blank(DEF_Y)}
if(!okS(YS[S.year]))YS[S.year]=S;
/* ย้ายข้อมูลเดิมที่เป็นยอดรวมช่องเดียวมาเป็นรายแถว */
if(!S.inc.div.rows)S.inc.div.rows=[{n:'',rate:S.inc.div.rate||20,amt:S.inc.div.amt||0}];
if(!S.inc.fund.rows)S.inc.fund.rows=[{n:'',amt:S.inc.fund.amt||0}];
/* ---------- ประวัติข้อมูล (กู้คืนเมื่อเผลอลบ) ---------- */
const HKEY='th-tax-planner-v1-history';
let memH=[],lastAuto=0;
function loadH(){try{const t=localStorage.getItem(HKEY);if(t){const a=JSON.parse(t);if(Array.isArray(a))return a}}catch(e){}return memH}
function saveH(a){memH=a;try{localStorage.setItem(HKEY,JSON.stringify(a))}catch(e){}}
function hasData(s){
  if(!s||!s.inc||s.example)return false;
  const I=s.inc,n=x=>Number(x)||0;
  if(['sal','free','int','rent','prof','contr','biz'].some(k=>I[k]&&n(I[k].amt)>0))return true;
  if(((I.div&&I.div.rows)||[]).some(r=>n(r.amt)>0)||((I.fund&&I.fund.rows)||[]).some(r=>n(r.amt)>0))return true;
  if(Object.values(s.ded||{}).some(d=>d&&d.on))return true;
  return !!(s.don&&(n(s.don.edu)>0||n(s.don.gen)>0));
}
function pushSnap(label){
  if(!hasData(S))return;
  const cur=JSON.parse(JSON.stringify(S));cur.tab=0;
  const H=loadH().slice();
  if(H[0]&&JSON.stringify(H[0].s)===JSON.stringify(cur))return;
  H.unshift({t:Date.now(),label,s:cur});
  saveH(H.slice(0,12));
}
function autoSnap(){const now=Date.now();if(now-lastAuto<30000)return;lastAuto=now;pushSnap('บันทึกอัตโนมัติ')}
const save=()=>{YS[S.year]=S;try{localStorage.setItem(KEY,JSON.stringify(S));localStorage.setItem(YKEY,JSON.stringify(YS))}catch(e){}autoSnap()};
addEventListener('pagehide',()=>pushSnap('บันทึกก่อนปิดหน้า'));

/* ---------- helpers ---------- */
const $=(q,r=document)=>r.querySelector(q);
function h(tag,a={},...kids){
  const e=document.createElement(tag);
  for(const [k,v] of Object.entries(a)){
    if(k==='class')e.className=v;
    else if(k==='html')e.innerHTML=v;
    else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);
    else if(v===true)e.setAttribute(k,'');
    else if(v!==false&&v!=null)e.setAttribute(k,v);
  }
  for(const c of kids.flat()){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(c))}
  return e;
}
const fmt=x=>(Number(x)||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt0=x=>Math.round(Number(x)||0).toLocaleString('en-US');
const baht=x=>'฿'+fmt(x);
const syncs=[];
let C=null; /* ผลคำนวณล่าสุด */

/* คำนวณนิพจน์ + − × ÷ ( ) แบบ parser เอง ไม่ใช้ eval; ไม่ถูกต้อง → null */
function evalExpr(x){
  const t=x.replace(/,/g,'').replace(/[×*]/g,'*').replace(/[÷/]/g,'/').replace(/[−–]/g,'-').replace(/\s+/g,'');
  if(!/^[0-9.+\-*/()]+$/.test(t))return null;
  let i=0;
  const E=()=>{let v=T();while(t[i]==='+'||t[i]==='-'){const o=t[i++],r=T();v=o==='+'?v+r:v-r}return v};
  const T=()=>{let v=F();while(t[i]==='*'||t[i]==='/'){const o=t[i++],r=F();v=o==='*'?v*r:v/r}return v};
  const F=()=>{
    if(t[i]==='-'){i++;return -F()}
    if(t[i]==='+'){i++;return F()}
    if(t[i]==='('){i++;const v=E();if(t[i]!==')')throw 0;i++;return v}
    const m=/^(\d+\.?\d*|\.\d+)/.exec(t.slice(i));if(!m)throw 0;i+=m[0].length;return parseFloat(m[0]);
  };
  try{const v=E();return i===t.length&&isFinite(v)?v:null}catch(e){return null}
}
function moneyInput(id,get,set,label){
  const inp=h('input',{id,inputmode:'decimal',autocomplete:'off','aria-label':label||undefined});
  const res=h('i',{class:'mres','aria-hidden':'true'});
  const btn=h('button',{type:'button',class:'mcalc','aria-label':'เปิดแป้นพิมพ์เครื่องคิดเลข (บวก ลบ คูณ หาร)'},'+ −');
  const box=h('div',{class:'money'},h('span',{},'฿'),btn,res,inp);
  const show=()=>{const v=get();inp.value=v?Number(v).toLocaleString('en-US',{maximumFractionDigits:2}):'';res.textContent=''};
  let sw=false;
  inp.addEventListener('input',()=>{
    const raw=inp.value;
    if(/[+*\/×÷()]/.test(raw)||/[0-9.]\s*[-−–]/.test(raw)){
      /* โหมดเครื่องคิดเลข: คำนวณสด เก็บผลลัพธ์ ปล่อยข้อความในช่องไว้จนกว่าจะออกจากช่อง */
      const v=evalExpr(raw);
      if(v===null){res.textContent='…';return}
      const r=Math.max(0,Math.round(v*100)/100);
      res.textContent='= '+r.toLocaleString('en-US',{maximumFractionDigits:2});
      S.example=false;set(r);update(inp);return;
    }
    res.textContent='';
    const t=/^\s*[-−–]/.test(raw)?'':raw.replace(/[^0-9.]/g,'');
    S.example=false;set(t===''?0:parseFloat(t)||0);update(inp);
  });
  inp.addEventListener('blur',()=>{if(sw)return;inp.inputMode='decimal';btn.textContent='+ −';show()});
  /* ไม่เลือกทั้งช่องตอนแตะ เพื่อให้แตะแก้เลขเฉพาะหลักได้ (กดค้างเพื่อเลือกทั้งหมดได้) */
  btn.addEventListener('mousedown',e=>e.preventDefault());
  btn.addEventListener('click',()=>{
    const calc=inp.inputMode==='decimal';
    sw=true;inp.inputMode=calc?'text':'decimal';btn.textContent=calc?'123':'+ −';
    inp.blur();inp.focus();sw=false;
  });
  show();
  syncs.push(()=>{if(document.activeElement!==inp)show()});
  return box;
}
const ICONS={
  briefcase:'<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 13h18"/>',
  laptop:'<rect x="5" y="5" width="14" height="10" rx="2"/><path d="M2.5 19h19"/>',
  chart:'<path d="M4 19V5M4 19h16"/><path d="M8 15l3.5-4 3 2.5L19 8"/>',
  store:'<path d="M4 9l1.5-4.5h13L20 9M4 9v10h16V9M4 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3"/>',
  family:'<circle cx="8" cy="8" r="3"/><circle cx="17" cy="10" r="2.3"/><path d="M2.5 19c.5-3.2 2.7-5 5.5-5s5 1.8 5.5 5M14.5 19c.3-2.2 1.8-3.5 3.5-3.5s3.2 1.3 3.5 3.5"/>',
  shield:'<path d="M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
  piggy:'<path d="M5 12a7 6 0 0 1 12.5-3.8L20 8v4l-1.8 1.2A6 6 0 0 1 16 16.5V19h-3v-1.5H9V19H6v-3A7 7 0 0 1 5 12z"/><circle cx="14.5" cy="11" r=".6"/>',
  leaf:'<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19c2-4 5-7 9-9"/>',
  receipt:'<path d="M6 3h12v18l-2.5-1.7L13 21l-2-1.7L8.5 21 6 19.3z"/><path d="M9 8h6M9 12h6"/>',
  gift:'<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M12 9v11M3 9h18M12 9c-3 0-4.5-1-4.5-2.5S9 4 10.3 4.8C11.3 5.4 12 7 12 9zm0 0c3 0 4.5-1 4.5-2.5S15 4 13.7 4.8C12.7 5.4 12 7 12 9z"/>',
  spark:'<path d="M12 3l2 5.5L19.5 10 14 12l-2 5.5L10 12 4.5 10 10 8.5z"/>',
  heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  child:'<circle cx="12" cy="8" r="3.2"/><path d="M6 20c.4-3.6 2.8-5.5 6-5.5s5.6 1.9 6 5.5"/>',
  elder:'<circle cx="10" cy="6" r="2.5"/><path d="M7 20v-6.5a3 3 0 0 1 6 0V20M16.5 11v9"/>',
  wheel:'<circle cx="10" cy="5" r="1.6"/><path d="M10 8v6h5l2 5M10 11h4"/><path d="M7.5 11.5a5 5 0 1 0 6 7"/>',
  baby:'<circle cx="12" cy="9" r="5"/><path d="M10 9h.01M14 9h.01M10.5 11.3c.8.7 2.2.7 3 0M7 20c1-2.2 2.8-3.2 5-3.2s4 1 5 3.2"/>',
  pulse:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  cross:'<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>',
  umbrella:'<path d="M3.5 12a8.5 8.5 0 0 1 17 0z"/><path d="M12 12v6a2 2 0 0 1-4 0"/>',
  hourglass:'<path d="M7 4h10M7 20h10M8 4v3a4 4 0 0 0 2.5 3.7L12 12l1.5-1.3A4 4 0 0 0 16 7V4M8 20v-3a4 4 0 0 1 2.5-3.7L12 12l1.5 1.3A4 4 0 0 1 16 17v3"/>',
  swap:'<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  house:'<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5"/>',
  flag:'<path d="M6 21V4M6 5h11l-2 3.5L17 12H6"/>',
  sprout:'<path d="M12 20v-8M12 12c0-3.5-2.5-5.5-6-5.5 0 3.5 2.5 5.5 6 5.5zM12 14c0-3 2-5 5.5-5 0 3-2 5-5.5 5z"/>',
  building:'<rect x="5" y="4" width="14" height="16" rx="1.5"/><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 20v-4h4v4"/>',
  palette:'<path d="M12 4a8 8 0 1 0 0 16c1.2 0 1.8-.8 1.5-1.8-.3-1 .3-1.7 1.3-1.7H17a3 3 0 0 0 3-3c0-4.7-3.6-9.5-8-9.5z"/><circle cx="8.5" cy="11" r=".8"/><circle cx="12" cy="8" r=".8"/><circle cx="15.5" cy="10" r=".8"/>',
  pin:'<path d="M12 21s6-5.5 6-10a6 6 0 0 0-12 0c0 4.5 6 10 6 10z"/><circle cx="12" cy="11" r="2.2"/>',
  mountain:'<path d="M3 19l6-10 4 6 2-3 6 7z"/>'
};
const ITEM_ICON={spouse:'heart',ch1:'child',ch2:'family',pf:'elder',pm:'elder',sf:'elder',sm:'elder',dis:'wheel',preg:'baby',
  phi:'pulse',life:'umbrella',health:'cross',pen:'hourglass',pvd:'briefcase',nsf:'piggy',rmf:'chart',
  esg:'leaf',esgx1:'leaf',esgx2:'swap',home:'house',sso:'shield',party:'flag',se:'sprout',
  rcpt:'receipt',cons:'building',art:'palette',trv1:'pin',trv2:'mountain'};
const tIco=n=>h('span',{class:'ti','aria-hidden':'true',html:'<svg viewBox="0 0 24 24">'+(ICONS[n]||ICONS.spark)+'</svg>'});
const ico=n=>h('span',{class:'ico','aria-hidden':'true',html:'<svg viewBox="0 0 24 24">'+(ICONS[n]||ICONS.spark)+'</svg>'});
function cardHead(icon,title,tag,sub,extra){
  return h('div',{class:'chead'},ico(icon),h('div',{},h('h2',{},title,tag?h('span',{class:'tag'+(tag.warn?' warn':'')},tag.t||tag):null),sub?h('p',{class:'sub'},sub):null),extra||null);
}
function field(label,ctl,forId){return h('div',{class:'field'},h('label',{for:forId},label),ctl)}

/* ---------- tab 0 : รายได้ ---------- */
function incomeCard(o){
  const k=o.k;
  const calcLine=h('div',{class:'calcline'});
  const kids=[];
  kids.push(h('div',{class:'row2'},
    field(o.amtLabel||'รายได้ทั้งปี (ก่อนหักภาษี)',moneyInput('i-'+k,()=>S.inc[k].amt,v=>S.inc[k].amt=v),'i-'+k),
    o.noWht?null:field('ภาษีที่ถูกหัก ณ ที่จ่ายทั้งปี',moneyInput('w-'+k,()=>S.inc[k].wht,v=>S.inc[k].wht=v),'w-'+k)));
  if(o.methods){
    const sel=h('select',{class:'sel',id:'m-'+k,onchange:e=>{S.inc[k].m=e.target.value;update()}},
      o.methods.map(m=>h('option',{value:m[0]},m[1])));
    const act=moneyInput('a-'+k,()=>S.inc[k].act,v=>S.inc[k].act=v);
    const actWrap=field('ค่าใช้จ่ายจริง (มีหลักฐาน)',act,'a-'+k);
    kids.push(h('div',{class:'row2'},field('วิธีหักค่าใช้จ่าย',sel,'m-'+k),actWrap));
    syncs.push(()=>{sel.value=S.inc[k].m;actWrap.style.display=S.inc[k].m==='act'?'':'none'});
  }
  kids.push(calcLine);
  syncs.push(()=>{
    if(!C)return;
    if(k==='sal'){
      calcLine.innerHTML='<span>ข้อ 1 · หักค่าใช้จ่าย 50% (ไม่เกิน 100,000) ใช้ร่วมกับ 40(2)</span><b>รวมค่าใช้จ่าย '+baht(C.l1_5)+'</b>';
    }else if(k==='free'){
      calcLine.innerHTML='<span>รวมในข้อ 1 ของแบบ</span><b>เงินได้ 40(1)+(2) หลังหัก '+baht(C.l1_6)+'</b>';
    }else{
      const o2=C.oth.find(x=>x.k===k);
      calcLine.innerHTML='<span>หักค่าใช้จ่าย '+baht(o2.e)+'</span><b>คงเหลือ '+baht(o2.net)+'</b>';
    }
  });
  return h('div',{class:o.plain?'sep':'card'},cardHead(o.icon||'briefcase',o.title,o.tag,o.sub),kids);
}
/* นำเข้ารายงานเงินปันผล TSD */
let importMsg=null;
function importBox(){
  const ta=h('textarea',{class:'txt imp-ta',rows:4,placeholder:'วางตารางที่คัดลอกจากไฟล์ Excel ของ TSD ตรงนี้ (รวมแถวหัวตาราง)','aria-label':'วางตารางเงินปันผลจาก TSD'});
  const file=h('input',{type:'file',accept:'.csv,.txt,.tsv,.xlsx,.xls',class:'imp-file','aria-label':'เลือกไฟล์ CSV'});
  const msg=h('div',{class:'imp-msg'});
  const show=m=>{importMsg=m;msg.className='imp-msg'+(m&&m.err?' err':'');msg.innerHTML=m?m.html:''};
  const run=text=>{
    const R=parseTSD(text);
    if(R.error){show({err:1,html:R.error});return}
    if(!R.div.length&&!R.fund.length){show({err:1,html:'ไม่พบแถวหลักทรัพย์ในตารางที่วาง'});return}
    pushSnap('ก่อนนำเข้า TSD');S.divMode='paste';
    S.inc.div.rows=R.div.length?R.div:[{n:'',rate:20,amt:0}];
    S.inc.fund.rows=R.fund.length?R.fund:[{n:'',amt:0}];
    S.example=false;
    const dt=R.div.reduce((a,x)=>a+x.amt,0),ft=R.fund.reduce((a,x)=>a+x.amt,0);
    let html='นำเข้าแล้ว '+R.n+' รายการจ่าย → ปันผล <b>'+R.div.length+'</b> แถว รวม <b>'+baht(dt)+'</b> · กองทุน <b>'+R.fund.length+'</b> แถว รวม <b>'+baht(ft)+'</b>';
    const mine=Math.round((dt+ft)*10)/100;
    html+='<br>ภาษีหัก ณ ที่จ่ายในไฟล์ '+baht(R.fileWht)+(Math.abs(R.fileWht-mine)<1?' ตรงกับที่แอปคิด 10%':' ต่างจากที่แอปคิด 10% ('+baht(mine)+') ตรวจอีกครั้ง');
    if(R.skipped.length)html+='<br><b>ยังไม่ได้นำเข้า '+R.skipped.length+' รายการ</b> ('+[...new Set(R.skipped.map(x=>x.n))].join(', ')+') เพราะเป็นอัตราอื่น ๆ หรือรายได้ประเภทอื่น ดูในหนังสือรับรองแล้วกรอกเอง';
    importMsg={html};
    rebuild();
  };
  const go=h('button',{type:'button',class:'mini',onclick:()=>run(ta.value)},'นำเข้า (แทนที่ตารางเดิม)');
  file.addEventListener('change',()=>{
    const f=file.files[0];if(!f)return;
    const fr=new FileReader();
    fr.onload=()=>{
      const b=new Uint8Array(fr.result);
      const sig=b.slice(0,4).join(',');
      if(sig==='208,207,17,224'){show({err:1,html:'ไฟล์นี้ล็อกด้วยรหัสผ่าน แอปอ่านไม่ได้และไม่ขอรหัสผ่านของคุณ ให้เปิดไฟล์ใน Excel ใส่รหัสในนั้น แล้วเลือกทั้งตาราง (Ctrl+A) คัดลอก (Ctrl+C) มาวางในช่องด้านบน หรือบันทึกเป็น CSV UTF-8 แล้วเลือกไฟล์ CSV นั้น'});file.value='';return}
      if(sig==='80,75,3,4'&&/\.xls/i.test(f.name)){show({err:1,html:'แอปยังอ่านไฟล์ .xlsx ตรง ๆ ไม่ได้ ให้เปิดใน Excel แล้วคัดลอกตารางมาวาง หรือบันทึกเป็น CSV UTF-8 ก่อน'});file.value='';return}
      let t=new TextDecoder('utf-8').decode(b).replace(/^﻿/,'');
      if(!t.includes('ชื่อย่อหลักทรัพย์')){try{const t2=new TextDecoder('windows-874').decode(b);if(t2.includes('ชื่อย่อหลักทรัพย์'))t=t2}catch(e){}}
      run(t);file.value='';
    };
    fr.readAsArrayBuffer(f);
  });
  if(importMsg)show(importMsg);
  const box=h('details',{class:'impbox'},h('summary',{},'นำเข้าจากรายงาน TSD (วางตารางหรือเลือกไฟล์ CSV)'),
    h('div',{class:'note',style:'margin:8px 0',html:'ไฟล์จาก TSD อาจล็อกรหัสผ่าน แอปไม่รับรหัสและอ่านไฟล์ที่ล็อกไม่ได้ จึงให้ Excel เป็นคนเปิดแทน:<ol style="margin:6px 0 6px 18px;padding:0"><li>เปิดไฟล์ใน Excel แล้วใส่รหัสผ่านใน Excel เอง</li><li>กด Ctrl+A เพื่อเลือกทั้งแผ่น แล้ว Ctrl+C (ต้องมีแถวหัวตารางด้วย)</li><li>วางลงช่องด้านล่าง แล้วกด “นำเข้า”</li></ol>หรือใน Excel เลือก บันทึกเป็น → CSV UTF-8 (ไฟล์ที่ได้ไม่มีรหัส) แล้วเลือกไฟล์นั้นด้านล่าง แอปรวมยอดต่อหลักทรัพย์ตามอัตราภาษีให้ตรงกระดาษทำการ ข้อมูลไม่ถูกส่งออกจากเครื่องนี้ ถ้าคัดลอกจากไฟล์ไม่ได้ ใช้ปุ่ม “กรอกเอง” ด้านบน'}),
    ta,h('div',{class:'dctl',style:'margin-top:8px'},go,h('span',{class:'dmsg'},'หรือ'),file),msg);
  if(importMsg||!S.inc.div.rows.some(r=>Number(r.amt)>0))box.open=true;
  return box;
}
function rowsEditor(kind){
  const isDiv=kind==='div',rows=S.inc[kind].rows;
  const wrap=h('div',{class:'rtab'});
  wrap.append(h('div',{class:'rhead'+(isDiv?'':' nr')},h('span',{},isDiv?'ชื่อ/หมายเหตุ':'กองทุน'),...(isDiv?[h('span',{},'อัตราภาษี')]:[]),h('span',{class:'ra'},'จำนวนเงิน'),h('span',{class:'rc'},isDiv?'เครดิตภาษี':'หัก ณ ที่จ่าย'),h('span',{})));
  rows.forEach((r,i)=>{
    const nm=h('input',{class:'txt',type:'text',placeholder:isDiv?'':'เช่น DIF','aria-label':'ชื่อ แถวที่ '+(i+1),value:r.n||''});
    nm.addEventListener('input',()=>{r.n=nm.value;S.example=false;save();if(S.tab===2)renderP2()});
    const del=h('button',{type:'button',class:'x',title:'ลบแถวนี้','aria-label':'ลบแถวที่ '+(i+1),onclick:()=>{pushSnap('ก่อนลบแถว');rows.splice(i,1);if(!rows.length)rows.push(isDiv?{n:'',rate:20,amt:0}:{n:'',amt:0});rebuild()}},'×');
    const amt=moneyInput('r-'+kind+'-'+i,()=>r.amt,v=>r.amt=v,(isDiv?'จำนวนเงินปันผล':'จำนวนเงินกองทุน')+' แถวที่ '+(i+1));
    const line=h('div',{class:'rrow'+(isDiv?'':' nr')});
    line.append(nm);
    if(isDiv){
      const sel=h('select',{class:'sel',title:'อัตราภาษีนิติบุคคลที่บริษัทเสีย (0% = ไม่ได้เครดิต)','aria-label':'อัตราภาษีนิติบุคคล แถวที่ '+(i+1)});
      const opts=[20,23,25,30,15,10,5,3,0];
      const rv=Number(r.rate)||0;if(!opts.includes(rv))opts.push(rv);
      for(const o of opts)sel.append(h('option',{value:o},o+'%'));
      sel.value=String(rv);
      sel.addEventListener('change',()=>{r.rate=Number(sel.value);S.example=false;update()});
      line.append(sel);
    }
    const rc=h('span',{class:'rc'});
    line.append(amt,rc,del);
    syncs.push(()=>{
      if(!C)return;
      const c=(isDiv?C.divRows:C.fundRows)[i];if(!c)return;
      if(isDiv&&c.bad){rc.className='rc bad';rc.textContent='อัตราเกิน 50%';rc.title='อัตราเกิน 50% ไม่ถูกต้อง แอปไม่นับเครดิตแถวนี้ ตรวจอัตราในรายงาน'}
      else{rc.className='rc';rc.title='';rc.textContent=baht(isDiv?c.cr:c.wht)}
    });
    wrap.append(line);
  });
  const tot=h('div',{class:'rtot'});
  syncs.push(()=>{
    if(!C)return;
    tot.innerHTML=isDiv?'<span>รวมเงินปันผล <b>'+baht(C.divTotal)+'</b></span><span>หัก ณ ที่จ่าย <b>'+baht(C.divWhtAll)+'</b></span><span>เครดิตภาษี <b>'+baht(C.divCr)+'</b></span>'
      :'<span>รวมส่วนแบ่งกำไร <b>'+baht(C.fundTotal)+'</b></span><span>หัก ณ ที่จ่าย <b>'+baht(C.fundWhtAll)+'</b></span>';
  });
  const add=h('button',{type:'button',class:'mini',onclick:()=>{rows.push(isDiv?{n:'',rate:20,amt:0}:{n:'',amt:0});rebuild()}},'＋ เพิ่ม'+(isDiv?'แถว':'กองทุน'));
  return h('div',{},wrap,h('div',{class:'rfoot'},add,tot));
}
function seg2(get,set,a,b){
  const ba=h('button',{type:'button',onclick:()=>{set(true);update()}},a),bb=h('button',{type:'button',onclick:()=>{set(false);update()}},b);
  syncs.push(()=>{ba.setAttribute('aria-pressed',get());bb.setAttribute('aria-pressed',!get())});
  return h('div',{class:'sw',role:'group'},ba,bb);
}
/* ปันผล: เลือกวิธีใส่ข้อมูล วางจากไฟล์ หรือ กรอกเอง (ใช้ตารางแถวเดียวกัน ย้ายที่แสดงตามโหมด) */
function divInput(){
  const hasAmt=()=>S.inc.div.rows.some(r=>Number(r.amt)>0);
  if(!S.divMode)S.divMode=(matchMedia('(max-width:640px)').matches||hasAmt())?'manual':'paste';
  const mode=()=>S.divMode;
  const ib=importBox();ib.open=true;
  const re=rowsEditor('div');
  const det=h('details',{class:'impbox'},h('summary',{},'ดู/แก้ไขรายการที่นำเข้า'));
  if(hasAmt())det.open=true;
  const manualNote=h('p',{class:'note',style:'margin:0 0 10px'},'กรอกรวมต่ออัตราได้ หุ้นที่อัตราเดียวกันรวมเป็นแถวเดียว เว้นชื่อว่างได้ ถ้าเอกสารไม่ระบุอัตราให้เลือก 20% และเลือก 0% ถ้าไม่ได้เครดิต กองทุนรวม/REIT ไม่ต้องแยก ใส่รวมในแถว 0% ได้ ผลภาษีเท่ากัน (ใส่ซ้ำทั้งสองที่ไม่ได้)');
  const wrapP=h('div',{},ib,det),wrapM=h('div',{},manualNote);
  const pick=m=>()=>{S.divMode=m;if(m==='paste')det.open=hasAmt();update()};
  const bP=h('button',{type:'button',onclick:pick('paste')},'วางข้อมูลจากไฟล์'),bM=h('button',{type:'button',onclick:pick('manual')},'กรอกเอง');
  syncs.push(()=>{
    const p=mode()==='paste';
    bP.setAttribute('aria-pressed',p);bM.setAttribute('aria-pressed',!p);
    wrapP.style.display=p?'':'none';wrapM.style.display=p?'none':'';
    const t=p?det:wrapM;if(re.parentNode!==t)t.append(re);
  });
  return h('div',{},h('div',{class:'sw',role:'group','aria-label':'วิธีใส่ข้อมูลปันผล',style:'margin:0 0 10px'},bP,bM),wrapP,wrapM);
}
function buildP0(){
  const p=$('#p0');
  p.append(incomeCard({k:'sal',icon:'briefcase',title:'เงินเดือน โบนัส ค่าจ้างประจำ',tag:'ข้อ 1 · มาตรา 40(1)',sub:'รวมทุกรายได้จากงานประจำตลอดปี ดูยอดภาษีที่ถูกหักได้จากหนังสือรับรอง 50 ทวิ'}));
  p.append(incomeCard({k:'free',icon:'laptop',title:'ค่าจ้างทั่วไป ฟรีแลนซ์ ค่านายหน้า',tag:'ข้อ 1 · มาตรา 40(2)',sub:'งานที่ไม่ใช่เงินเดือน เช่น ค่าที่ปรึกษา ค่าวิทยากร ค่านายหน้า'}));
  /* 40(4) */
  const c4=h('div',{class:'card'},cardHead('chart','ดอกเบี้ย เงินปันผล กองทุนรวม','ข้อ 3 · มาตรา 40(4)','เลือกได้ว่าจะนำมารวมคำนวณหรือไม่ ใส่ยอดก่อนหักภาษี แอปจะเทียบให้ว่าแบบไหนจ่ายน้อยกว่า'));
  const hintD=h('div',{class:'hint'});
  c4.append(
    h('div',{class:'sep'},h('h3',{},'เงินปันผลจากหุ้นบริษัทไทย ',h('span',{class:'tag'},'กระดาษทำการ 40(4)(ข)')),
      h('p',{class:'note',style:'margin:0 0 10px'},'หนึ่งแถวต่อหลักทรัพย์ต่ออัตราภาษี (อัตราคือภาษีนิติบุคคลที่บริษัทเสีย ดูในหนังสือรับรอง ถ้าไม่ได้เครดิตให้เลือก 0%) แอปคิดเครดิตและภาษีหัก 10% ให้'),
      divInput(),
      seg2(()=>S.inc.div.incl,v=>S.inc.div.incl=v,'นำมารวมคำนวณ (ขอเครดิต)','ไม่นำมารวม (เสีย 10% จบ)')),
    h('div',{class:'sep'},h('h3',{},'ส่วนแบ่งกำไรจากกองทุนรวม / REIT ',h('span',{class:'tag'},'กระดาษทำการ 40(4)(ข)')),
      h('details',{class:'impbox',open:(S.inc.fund.rows||[]).some(r=>Number(r.amt)>0)},h('summary',{},'กรอกแยกกองทุนรวม (ไม่บังคับ ใส่รวมในแถว 0% ข้างบนได้)'),rowsEditor('fund')),
      seg2(()=>S.inc.fund.incl,v=>S.inc.fund.incl=v,'นำมารวมคำนวณ','ไม่นำมารวม')),
    h('div',{class:'sep'},h('h3',{},'ดอกเบี้ยเงินฝาก'),
      h('div',{class:'row2'},
        field('ดอกเบี้ยรวม',moneyInput('i-int',()=>S.inc.int.amt,v=>S.inc.int.amt=v),'i-int'),
        field('ภาษีที่ถูกหัก 15% (ถ้านำมารวม)',moneyInput('w-int',()=>S.inc.int.wht,v=>S.inc.int.wht=v),'w-int')),
      seg2(()=>S.inc.int.incl,v=>S.inc.int.incl=v,'นำมารวมคำนวณ','ไม่นำมารวม (ส่วนใหญ่เลือกแบบนี้)')),
    hintD);
  syncs.push(()=>{
    const D=C.divTotal,F=C.fundTotal;
    if(!(D+F>0)){hintD.style.display='none';return}
    hintD.style.display='';
    const mk=(inc,fund)=>{const t=JSON.parse(JSON.stringify(S));t.inc.div.incl=inc;t.inc.fund.incl=fund;const r=calc(t);return r.diff+(inc?0:D*.1)+(fund?0:F*.1)};
    const opts=[[true,true],[true,false],[false,true],[false,false]].map(o=>({o,c:mk(o[0],o[1])}));
    const cur=mk(S.inc.div.incl,S.inc.fund.incl),best=opts.reduce((a,b)=>b.c<a.c-.005?b:a);
    const nm=o=>[(D>0?(o[0]?'ปันผล: รวม':'ปันผล: ไม่รวม'):''),(F>0?(o[1]?'กองทุน: รวม':'กองทุน: ไม่รวม'):'')].filter(Boolean).join(' · ');
    hintD.textContent=cur-best.c>.5?'เลือก ['+nm(best.o)+'] จะจ่ายภาษีรวมน้อยกว่าที่เลือกอยู่ '+baht(cur-best.c):'ตัวเลือกที่เลือกอยู่จ่ายภาษีรวมน้อยที่สุดแล้ว';
  });
  p.append(c4);
  /* อื่นๆ */
  const d=h('details',{class:'more'},h('summary',{},ico('store'),'รายได้อื่น ',h('span',{class:'tag'},'ข้อ 4–7 · 40(5)–(8)')),
    h('div',{class:'inner'},
      incomeCard({plain:1,k:'rent',title:'ค่าเช่าทรัพย์สิน',tag:'40(5)',sub:'ค่าเช่าบ้าน คอนโด ที่ดิน ยานพาหนะ',methods:[['30','เหมา 30% บ้าน โรงเรือน สิ่งปลูกสร้าง'],['20','เหมา 20% ที่ดินเกษตร'],['15','เหมา 15% ที่ดินอื่น'],['10','เหมา 10% อื่น ๆ'],['act','จ่ายจริง']]}),
      incomeCard({plain:1,k:'prof',title:'วิชาชีพอิสระ',tag:'40(6)',sub:'กฎหมาย บัญชี วิศวกรรม สถาปัตยกรรม การแพทย์ ประณีตศิลป์',methods:[['30','เหมา 30% กฎหมาย บัญชี วิศวกรรม สถาปัตย์'],['60','เหมา 60% โรคศิลปะ ประณีตศิลป์'],['act','จ่ายจริง']]}),
      incomeCard({plain:1,k:'contr',title:'รับเหมา (ลงทุนจัดหาวัสดุ)',tag:'40(7)',sub:'ผู้รับเหมาที่จัดหาสัมภาระส่วนสำคัญเอง',methods:[['60','เหมา 60%'],['act','จ่ายจริง']]}),
      incomeCard({plain:1,k:'biz',title:'ธุรกิจ พาณิชย์ ขายของออนไลน์',tag:'40(8)',sub:'อัตราเหมาขึ้นกับประเภทกิจการ ตรวจประกาศอีกครั้งก่อนยื่น',methods:[['60','เหมา 60%'],['40','เหมา 40%'],['70','เหมา 70%'],['85','เหมา 85%'],['act','จ่ายจริง']]}))
  );
  p.append(d);
  p.append(h('div',{class:'nav'},h('span'),h('button',{class:'btn',type:'button',onclick:()=>goTab(1)},'ต่อไป: ติ๊กค่าลดหย่อน →')));
}

/* ---------- tab 1 : ลดหย่อน ---------- */
const UI={};
function itemCard(it){
  const st=()=>S.ded[it.id]||(S.ded[it.id]={on:false,v:0});
  const tick=h('input',{type:'checkbox',id:'t-'+it.id});
  const box=h('span',{class:'box','aria-hidden':'true',html:'<svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 4.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'});
  const val=h('span',{class:'dval'},'');
  const head=h('label',{class:'dhead',for:'t-'+it.id},tick,box,tIco(ITEM_ICON[it.id]),
    h('span',{class:'dtxt'},h('b',{},it.t),h('small',{},it.d)),
    h('span',{class:'ln'},'ช่อง '+it.line),RD[it.id]&&RD[it.id][0]==='chk'?h('span',{class:'rd chk',title:RD[it.id][1]},'เงื่อนไขไม่ชัด ตรวจเอง'):null,val);
  const body=h('div',{class:'dbody'});
  const msg=h('div',{class:'dmsg'});
  const rdn=RD[it.id]?h('div',{class:'rdnote'+(RD[it.id][0]==='chk'?' chk':'')},(RD[it.id][0]==='chk'?'เงื่อนไขไม่ชัด ตรวจเอง · ':'ตามคู่มือ RD · ')+RD[it.id][1]):null;
  let meter=null;
  if(it.kind==='count'){
    const out=h('output',{});
    const dec=h('button',{type:'button','aria-label':'ลด',onclick:()=>{const d=st();d.v=Math.max(0,(d.v||0)-1);if(d.v===0)d.on=false;S.example=false;update()}},'−');
    const inc=h('button',{type:'button','aria-label':'เพิ่ม',onclick:()=>{const d=st();d.v=Math.min(it.max,(d.v||0)+1);S.example=false;update()}},'+');
    body.append(h('div',{class:'dctl'},h('span',{class:'step'},dec,out,inc),h('span',{class:'dmsg'},'คน')),msg);
    syncs.push(()=>{out.textContent=st().v||0});
  }else if(it.kind==='amount'){
    const m=moneyInput('d-'+it.id,()=>st().v,v=>{st().v=v},it.t);
    const full=h('button',{type:'button',class:'mini',onclick:()=>{st().v=it.full||C.L[it.id];S.example=false;update()}},'เต็มสิทธิ์');
    meter=h('div',{class:'meter'},h('i'));
    body.append(h('div',{class:'dctl'},m,full),meter,msg);
  }else{
    body.append(msg);
  }
  if(rdn)body.append(rdn);
  tick.addEventListener('change',()=>{
    const d=st();d.on=tick.checked;S.example=false;
    if(d.on){
      if(it.kind==='count'&&!d.v)d.v=1;
      /* ติ๊กแล้วเว้นยอดว่างและโฟกัสช่องกรอก ให้ผู้ใช้ใส่ยอดที่จ่ายจริง (ปุ่ม "เต็มสิทธิ์" ใช้ใส่ยอดสูงสุด) */
      if(it.kind==='amount'&&!d.v){setTimeout(()=>{const e=document.getElementById('d-'+it.id);if(e)e.focus()},0)}
    }
    update();
  });
  const root=h('div',{class:'ditem'},head,body);
  syncs.push(()=>{
    if(!C)return;
    const d=st(),on=!!d.on;
    tick.checked=on;root.classList.toggle('on',on);
    const used=it.id==='pvd'?C.E.pvd:C.E[it.id];
    const emptyAmt=on&&it.kind==='amount'&&!(used>0);
    val.textContent=on?(emptyAmt?'ใส่ยอด':'฿'+fmt0(used)):'';
    val.classList.toggle('empty',emptyAmt);
    const lim=C.L[it.id];
    if(it.kind==='amount'){
      const w=lim>0?Math.min(100,used/lim*100):0;
      meter.firstChild.style.width=w+'%';
      const over=it.id!=='esgx2'&&(Number(d.v)||0)>used+.5;
      meter.classList.toggle('over',over);
      msg.className='dmsg'+(over?' warn':'');
      msg.textContent=it.id==='esgx2'?'หักได้ในปี '+S.year+' ฿'+fmt0(used)+' (ปี 2568 ไม่เกิน 300,000 · ปี 2569–2572 ปีละ (มูลค่า − 300,000) ÷ 4 สูงสุด 50,000)':over?'เกินสิทธิ์ ระบบนับให้ ฿'+fmt0(used)+' (สิทธิ์สูงสุดตอนนี้ ฿'+fmt0(lim)+')':'ใช้แล้ว ฿'+fmt0(used)+' จากสิทธิ์สูงสุด ฿'+fmt0(lim)+(on&&!(Number(d.v)>0)?' · ใส่ยอดที่จ่ายจริงในช่องด้านบน':'');
      if(it.id==='pvd'&&on&&used>0)msg.textContent+=' · ช่อง 8: ฿'+fmt0(C.pvd10)+' · ข้อ 1: ฿'+fmt0(C.pvdOver);
    }else if(it.kind==='count'){
      msg.textContent=on?(d.v||0)+' คน × '+fmt0(it.unit)+' = ฿'+fmt0((d.v||0)*it.unit):'';
    }
    UI[it.id]=root;
  });
  return root;
}
function groupMeter(label,usedFn,cap){
  const fill=h('i'),txt=h('span',{}),box=h('div',{class:'meter'},fill);
  const w=h('div',{class:'gmeter'},h('div',{class:'lab'},h('span',{},label),txt),box);
  syncs.push(()=>{if(!C)return;const u=usedFn(C),cp=typeof cap==='function'?cap(C):cap;fill.style.width=(cp>0?Math.min(100,u/cp*100):0)+'%';txt.textContent='฿'+fmt0(u)+' / ฿'+fmt0(cp)})
  return w;
}
function buildP1(){
  const p=$('#p1');
  p.append(h('div',{class:'card'},h('h2',{},'ติ๊กสิ่งที่ใช้สิทธิ์ได้'),
    h('p',{class:'sub'},'ติ๊กแล้วใส่ยอดที่จ่ายจริงในช่องที่ขึ้นมา (กด "เต็มสิทธิ์" ถ้าจะใช้สิทธิ์สูงสุด) ตัวเลขช่องตรงกับใบแนบ ภ.ง.ด.90 ที่ต้องกรอกจริง'),
    h('div',{class:'ditem on'},h('div',{class:'dhead'},h('span',{class:'box','aria-hidden':'true',html:'<svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3.2L13 4.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'}),tIco('child'),
      h('span',{class:'dtxt'},h('b',{},'ผู้มีเงินได้ (ตัวคุณเอง)'),h('small',{},'ได้ทุกคน อัตโนมัติ')),h('span',{class:'ln'},'ช่อง 1'),h('span',{class:'dval'},'฿60,000')))));
  const nOk=Object.values(RD).filter(v=>v[0]==='ok').length,nChk=Object.values(RD).filter(v=>v[0]==='chk').length;
  p.append(h('div',{class:'card rdcard'},cardHead('shield','เทียบกับกรมสรรพากรแล้ว','14 ธ.ค. 2569','ตามคู่มือ RD '+nOk+' รายการ · เงื่อนไขไม่ชัด '+nChk+' รายการ (ดูป้ายที่แต่ละรายการ)'),
    h('details',{class:'impbox'},h('summary',{},'ดูแหล่งที่เทียบและรายการที่ยังไม่มีในแอป'),h('div',{html:'<p class="note" style="margin:0 0 6px">เทียบกับ <a href="https://www.rd.go.th/fileadmin/tax_pdf/pit/2568/Ins90_241268.pdf" target="_blank" rel="noopener">คู่มือกรอก ภ.ง.ด.90 ปีภาษี 2568</a> และ <a href="https://www.rd.go.th/fileadmin/download/tax_deductions_update280168.pdf" target="_blank" rel="noopener">สรุปค่าลดหย่อนของ RD</a> ส่วนปี 2569 กรมยังไม่ออกคู่มือ จึงถือตามคู่มือปี 2568 และข่าวที่พบ (ปชส. 14, 15/2569) ยังไม่พบประกาศเพิ่ม ยกเลิก หรือเปลี่ยนวงเงินค่าลดหย่อนบุคคลธรรมดา</p>'+
    '<p class="note" style="margin:0">ยังไม่มีในแอป: เบี้ยประกันชีวิตคู่สมรสที่ไม่มีเงินได้ (10,000) · กบข. และกองทุนสงเคราะห์ครูเอกชน · กล้องวงจรปิดในเขตพัฒนาพิเศษ (เฉพาะรายได้ 40(5)–(8)) · ค่าซ่อมแซมทรัพย์สินจากอุทกภัยปี 2568 · ค่าซื้อและติดตั้ง Solar Rooftop ไม่เกิน 200,000 (ยังไม่ยืนยันปีภาษีและวันที่ซื้อ จึงยังไม่ใส่ในแอป)</p>'}))));
  const order=['fam','ins','ret','inv','oth','camp'];
  for(const g of order){
    const items=ITEMS.filter(i=>i.g===g&&vis({...i,camp:0},S));
    const GI={fam:'family',ins:'shield',ret:'piggy',inv:'leaf',oth:'receipt',camp:'gift'};
    const GS={fam:'คู่สมรส บุตร บิดามารดา และผู้อุปการะ',ins:'ประกันชีวิต + ประกันสุขภาพตัวเอง รวมกันไม่เกิน 100,000 บาท',ret:'PVD + RMF + ประกันบำนาญ + กอช. รวมกันไม่เกิน 500,000 บาท',inv:'ตามคู่มือ RD ปี 2568: Thai ESG วงเงิน 300,000 ใช้กับการซื้อถึง 31 ธ.ค. 2569 ปี 2570 เป็นต้นไปเหลือ 100,000',oth:'ดอกเบี้ยบ้าน ประกันสังคม บริจาคพรรคการเมือง งานศิลปะ (ซื้อได้ถึงปี 2570) และอื่น ๆ',camp:'มาตรการชั่วคราวของปี 2568 (Easy E-Receipt, ก่อสร้างบ้าน, ที่พัก/ร้านอาหาร) ปี 2569 ไม่พบประกาศมาตรการทำนองเดียวกันบน rd.go.th'};
    if(!items.length)continue;
    const cnt=h('span',{class:'cnt'});
    syncs.push(()=>{const k=items.filter(i=>S.ded[i.id]&&S.ded[i.id].on).length;cnt.textContent='ติ๊กแล้ว '+k+'/'+items.length;cnt.style.display=k?'':'none'});
    const card=h('div',{class:'card'},cardHead(GI[g],GRP[g],g==='camp'?{t:'เฉพาะปีที่ประกาศ',warn:1}:null,GS[g],cnt));
    if(g==='ret')card.append(groupMeter('วงเงินรวมกลุ่มเกษียณ',c=>c.E.pvd+c.E.rmf+c.E.pen+c.E.nsf,500000));
    if(g==='inv')card.append(groupMeter('วงเงิน Thai ESG + ESGX ซื้อใหม่',c=>c.E.esg+c.E.esgx1,c=>Math.min(.3*c.T,300000)));
    if(g==='camp')card.append(seg2(()=>S.campaign,v=>S.campaign=v,'เปิดมาตรการเฉพาะกิจ','ปิด'));
    const list=h('div',{class:'ditems'},items.map(itemCard));
    card.append(list);
    if(g==='camp')syncs.push(()=>{list.style.display=S.campaign?'':'none'});
    p.append(card);
  }
  /* บริจาค */
  p.append(h('div',{class:'card'},cardHead('gift','เงินบริจาค','ข้อ 11 · บรรทัด 4 และ 6','หักหลังลดหย่อนทั้งหมด ไม่เกิน 10% ของเงินได้ที่เหลือ · หักได้ 2 เท่าต้องบริจาคผ่านระบบ e-Donation ครม. เห็นชอบขยายมาตรการการศึกษา/กีฬาถึง 31 ธ.ค. 2570 (ปชส. 15/2569 ยังเป็นร่างกฎหมาย ตรวจว่าประกาศใช้แล้ว)'),
    h('div',{class:'row2'},
      field('บริจาคการศึกษา/โรงพยาบาล/กีฬา (หักได้ 2 เท่า)',moneyInput('don-edu',()=>S.don.edu,v=>S.don.edu=v),'don-edu'),
      field('บริจาคทั่วไป (หักตามจริง)',moneyInput('don-gen',()=>S.don.gen,v=>S.don.gen=v),'don-gen')),
    h('div',{class:'calcline',id:'donLine'})));
  syncs.push(()=>{if(C)$('#donLine').innerHTML='<span>หักในบรรทัด 4: <b>'+baht(C.edu)+'</b></span><span>หักในบรรทัด 6: <b>'+baht(C.gen)+'</b></span>'});
  p.append(h('div',{class:'nav'},h('button',{class:'btn alt',type:'button',onclick:()=>goTab(0)},'← รายได้'),h('button',{class:'btn',type:'button',onclick:()=>goTab(2)},'ดูสรุปตามแบบ →')));
}

/* ---------- tab 2 : สรุปตามแบบ ---------- */
function buildP2(){
  const p=$('#p2');
  p.append(h('div',{class:'card',id:'sumFinal'}),h('div',{class:'card',id:'sumLines'}),h('div',{class:'card',id:'sumInc'}),h('div',{class:'card',id:'sumWs'}),h('div',{class:'card',id:'sumDed'}),h('div',{class:'card',id:'sumBr'}));
  p.append(h('div',{class:'nav'},h('button',{class:'btn alt',type:'button',onclick:()=>goTab(1)},'← ลดหย่อน'),h('button',{class:'btn',type:'button',onclick:()=>goTab(3)},'วางแผนลดภาษี →')));
}
function renderP2(){
  const c=C,owe=c.diff>0;
  const tr=(k,l,v,cls='')=>'<tr class="'+cls+'"><td class="k">'+k+'</td><td>'+l+'</td><td class="r">'+v+'</td></tr>';
  $('#sumFinal').innerHTML='<h2>ผลตามแบบ ภ.ง.ด.90 ปีภาษี '+S.year+'</h2><p class="sub">ข้อ 11 การคำนวณภาษี</p>'+
   '<div class="final '+(owe?'owe':'')+'"><span>'+(owe?'ภาษีที่ชำระเพิ่มเติม':(c.diff<0?'ภาษีที่ชำระไว้เกิน (ขอคืนได้)':'ไม่มีภาษีต้องชำระเพิ่ม'))+'</span><b>'+baht(Math.abs(c.diff))+'</b></div>';
  $('#sumLines').innerHTML='<h2>ข้อ 11 ทีละบรรทัด</h2><p class="sub">เลขบรรทัดตรงกับแบบกระดาษและแบบออนไลน์</p><div class="scroll"><table class="tbl">'+
   tr('1.','เงินได้หลังหักค่าใช้จ่าย (รวมข้อ 1 ถึง ข้อ 7)',fmt(c.l1))+
   tr('2.','หัก ค่าลดหย่อน (รวมใบแนบ ช่อง 1–23)',fmt(c.ded))+
   tr('3.','คงเหลือ (1. − 2.)',fmt(c.l3))+
   tr('4.','หัก เงินบริจาค 2 เท่า (ไม่เกิน 10% ของ 3.)',fmt(c.edu))+
   tr('5.','คงเหลือ (3. − 4.)',fmt(c.l5))+
   tr('6.','หัก เงินบริจาค (ไม่เกิน 10% ของ 5.)',fmt(c.gen))+
   tr('7.','เงินได้สุทธิ',fmt(c.net),'tot')+
   tr('8.','ภาษีคำนวณจากเงินได้สุทธิ ตาม 7.',fmt(c.tax8))+
   tr('9.','ภาษี 0.5% ของเงินได้พึงประเมินที่ไม่รวม 40(1) '+(c.minBase>=120000?'('+fmt(c.minBase)+' × 0.005)':'(เงินได้ไม่ถึง 120,000 บาท ไม่ต้องคำนวณ)'),c.tax9?fmt(c.tax9):'-','sub')+
   tr('10.','ภาษีที่ต้องชำระ (ค่ามากกว่าระหว่าง 8. กับ 9. เว้นแต่ 9. ไม่เกิน 5,000)',fmt(c.tax10),'tot')+
   tr('15.','หัก ภาษีเงินได้หัก ณ ที่จ่ายและเครดิตภาษี',fmt(c.wht))+
   tr('16.',owe?'ภาษีที่ชำระเพิ่มเติม':'ภาษีที่ชำระไว้เกิน',fmt(Math.abs(c.diff)),'tot')+
   '</table></div>';
  let inc='<h2>ที่มาของบรรทัด 1</h2><p class="sub">สรุปจากข้อ 1 ถึง ข้อ 7 ของแบบ</p><div class="scroll"><table class="tbl">';
  inc+=tr('ข้อ 1','เงินได้ 40(1)+(2) ('+fmt(c.a1+c.a2)+')','');
  if(c.pvdOver>0)inc+=tr('','หัก เงินสะสม PVD ส่วนเกิน 10,000',fmt(c.pvdOver),'sub');
  inc+=tr('','หัก ค่าใช้จ่าย 50% ไม่เกิน 100,000',fmt(c.l1_5),'sub')+tr('','คงเหลือ ยกไปรวมในข้อ 11',fmt(c.l1_6),'tot');
  if(c.inc4>0){
    inc+=tr('ข้อ 3','เงินได้ 40(4)','','');
    if(c.intIn)inc+=tr('','ดอกเบี้ย',fmt(c.intIn),'sub');
    if(c.fundIn)inc+=tr('','ส่วนแบ่งกำไรจากกองทุนรวม',fmt(c.fundIn),'sub');
    if(c.divIn)inc+=tr('','เงินปันผล + เครดิตภาษี',fmt(c.divIn)+'','sub');
    inc+=tr('','รวม 40(4)',fmt(c.inc4),'tot');
  }
  const names={rent:['ข้อ 4','ค่าเช่า 40(5)'],prof:['ข้อ 5','วิชาชีพอิสระ 40(6)'],contr:['ข้อ 6','รับเหมา 40(7)'],biz:['ข้อ 7','ธุรกิจ 40(8)']};
  for(const o of c.oth)if(o.g>0)inc+=tr(names[o.k][0],names[o.k][1]+' คงเหลือหลังหักค่าใช้จ่าย',fmt(o.net),'tot');
  inc+=tr('11.1','รวมเงินได้หลังหักค่าใช้จ่าย',fmt(c.l1),'tot')+'</table></div>';
  $('#sumInc').innerHTML=inc;
  const ws=$('#sumWs');
  const dr=c.divRows.filter(r=>r.amt>0),fr=c.fundRows.filter(r=>r.amt>0);
  ws.style.display=(dr.length||fr.length)?'':'none';
  if(dr.length||fr.length){
    const esc=t=>String(t).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
    let w='<h2>กระดาษทำการเงินได้ 40(4)(ข)</h2><p class="sub">แนบท้ายแบบ ภ.ง.ด.90 '+((dr.length&&!S.inc.div.incl)||(fr.length&&!S.inc.fund.incl)?'· บางส่วนเลือกไม่นำมารวมคำนวณ จึงไม่ถูกนับในผลลัพธ์':'')+'</p>';
    if(dr.length){
      w+='<div class="scroll"><table class="tbl"><tr><th>เงินปันผลจากหุ้น</th><th class="r">อัตรา %</th><th class="r">เงินปันผล</th><th class="r">หัก ณ ที่จ่าย</th><th class="r">เครดิตภาษี</th></tr>';
      for(const r of dr)w+='<tr><td>'+(esc(r.n)||'-')+'</td><td class="r">'+r.rate+'</td><td class="r">'+fmt(r.amt)+'</td><td class="r">'+fmt(r.wht)+'</td><td class="r">'+fmt(r.cr)+'</td></tr>';
      w+='<tr class="tot"><td>รวม</td><td></td><td class="r">'+fmt(c.divTotal)+'</td><td class="r">'+fmt(c.divWhtAll)+'</td><td class="r">'+fmt(c.divCr)+'</td></tr></table></div>';
    }
    if(fr.length){
      w+='<div class="scroll" style="margin-top:14px"><table class="tbl"><tr><th>ส่วนแบ่งกำไรจากกองทุน</th><th class="r">เงินปันผล</th><th class="r">หัก ณ ที่จ่าย</th></tr>';
      for(const r of fr)w+='<tr><td>'+(esc(r.n)||'-')+'</td><td class="r">'+fmt(r.amt)+'</td><td class="r">'+fmt(r.wht)+'</td></tr>';
      w+='<tr class="tot"><td>รวม</td><td class="r">'+fmt(c.fundTotal)+'</td><td class="r">'+fmt(c.fundWhtAll)+'</td></tr></table></div>';
    }
    ws.innerHTML=w;
  }
  let d='<h2>ใบแนบรายการลดหย่อน</h2><p class="sub">รายการที่ใช้สิทธิ์ ยกไปรวมในข้อ 11 บรรทัด 2</p><div class="scroll"><table class="tbl">';
  for(const r of c.dedRows)d+=tr(r.line+'.',r.label,fmt(r.amt));
  d+=tr('24.','รวม',fmt(c.ded),'tot')+'</table></div>';
  $('#sumDed').innerHTML=d;
  let b='<h2>ภาษีแยกตามขั้นเงินได้สุทธิ</h2><p class="sub">เงินได้สุทธิ '+baht(c.net)+' · อัตราขั้นสุดท้าย '+Math.round(c.marg*100)+'%</p>';
  for(const r of c.rows){
    if(r.amt<=0&&r.lo>c.net)continue;
    const lab=r.hi===Infinity?'เกิน '+fmt0(r.lo):fmt0(r.lo+(r.lo?1:0))+' – '+fmt0(r.hi);
    b+='<div class="brow"><span>'+lab+(r.amt>0?'<small class="bamt">เงินได้ในขั้นนี้ '+fmt0(r.amt)+'</small>':'')+'</span><span>'+Math.round(r.rate*100)+'%</span><div class="meter"><i style="width:'+(r.hi===Infinity?Math.min(100,r.amt/Math.max(1,c.net)*100):r.amt/(r.hi-r.lo)*100)+'%"></i></div><span class="r">'+fmt0(r.tax)+'</span></div>';
  }
  $('#sumBr').innerHTML=b+'<p class="note">แถบแสดงสัดส่วนที่เงินได้สุทธิเติมแต่ละขั้น ตัวเลขขวาคือภาษีของขั้นนั้น (บาท) ใต้ช่วงเงินคือเงินได้สุทธิส่วนที่ตกในขั้นนั้น</p>';
  stkP2();
}

/* ---------- tab 3 : วางแผน ---------- */
function buildP3(){
  const p=$('#p3');
  p.append(h('div',{class:'card',id:'planTop'}),h('div',{class:'card',id:'planList'}),
    h('div',{class:'nav'},h('button',{class:'btn alt',type:'button',onclick:()=>goTab(2)},'← สรุปตามแบบ'),h('button',{class:'btn',type:'button',id:'copyBtn',onclick:copySummary},'คัดลอกสรุป')));
}
const PLAN=[['rmf','กองทุน RMF','ซื้อเพิ่มก่อนสิ้นปีภาษี ถือครองตามเงื่อนไขของกองทุน'],['esg','กองทุน Thai ESG','ซื้อเพิ่มภายในวงเงิน 300,000 บาท'],['pen','ประกันชีวิตแบบบำนาญ','เบี้ยต้องจ่ายภายในปีภาษี'],['nsf','ออมเงิน กอช.','แอปใช้เพดาน 30,000 บาท (RD สองเอกสารระบุไม่ตรงกัน)'],['life','ประกันชีวิต','ภายในวงเงิน 100,000 บาท'],['health','ประกันสุขภาพตัวเอง','ภายในวงเงิน 25,000 บาท'],['phi','ประกันสุขภาพบิดามารดา','ภายในวงเงิน 15,000 บาท']];
function simulate(ids,c){
  const t=JSON.parse(JSON.stringify(S));
  let spend=0;
  for(const id of ids){
    const r=calc(t);const room=r.L[id]-r.E[id];
    if(room<=0.5)continue;
    const d=t.ded[id]||(t.ded[id]={on:false,v:0});
    d.on=true;d.v=(r.raw[id]||0)+room;spend+=room;
  }
  const after=calc(t);
  return {spend,save:Math.max(0,c.tax10-after.tax10),after};
}
function renderP3(){
  const c=C;
  const left=S.year===new Date().getFullYear()+543?Math.max(0,Math.ceil((new Date(S.year-543,11,31,23,59,59)-new Date())/86400000)):null;
  const rows=PLAN.filter(x=>vis(ITEM_BY[x[0]],S)).map(x=>{const r=simulate([x[0]],c);return {id:x[0],name:x[1],note:x[2],...r}}).filter(r=>r.spend>0.5).sort((a,b)=>b.save-a.save);
  const all=simulate(PLAN.map(x=>x[0]),c);
  $('#planTop').innerHTML='<h2>วางแผนลดภาษี'+(left!==null?' <span class="tag warn">เหลือ '+left+' วันก่อนสิ้นปีภาษี '+S.year+'</span>':'')+'</h2>'+
    '<p class="sub">แอปคำนวณภาษีใหม่ทั้งฉบับเมื่อเติมสิทธิ์ที่ยังเหลือ ภาษีที่ประหยัดได้จึงตรงกับขั้นภาษีของคุณ</p>'+
    '<div class="mini-table"><div><span>อัตราภาษีขั้นสุดท้ายของคุณ</span><b>'+Math.round(c.marg*100)+'%</b></div>'+
    '<div><span>ภาษีที่ต้องชำระตอนนี้ (บรรทัด 10)</span><b>'+baht(c.tax10)+'</b></div></div>'+
    '<div class="plan-hero"><small>เติมสิทธิ์ที่เหลือทุกช่อง ใช้เงินเพิ่ม '+baht(all.spend)+' ประหยัดภาษีได้</small><b>'+baht(all.save)+'</b></div>'+
    (c.marg===0?'<div class="hint">เงินได้สุทธิยังอยู่ในขั้นยกเว้น 150,000 บาทแรก การลดหย่อนเพิ่มจึงยังไม่ลดภาษี</div>':'')+
    '<p class="note">เงินลงทุนเหล่านี้ไม่ใช่ค่าใช้จ่ายที่หายไป เช่น RMF และ Thai ESG ยังเป็นเงินของคุณในรูปกองทุน แต่ต้องถือตามเงื่อนไข ตรวจก่อนซื้อ</p>';
  let l='<h2>ช่องที่ยังเติมได้</h2><p class="sub">เรียงตามภาษีที่ประหยัดได้มากที่สุด · แต่ละช่องคำนวณแยกกัน</p>';
  if(!rows.length)l+='<p class="sub">ใช้สิทธิ์ครบทุกช่องในรายการนี้แล้ว</p>';
  /* ช่องที่ใช้วงเงินรวมกัน: แต่ละแถวคำนวณแยกกัน เติมพร้อมกันได้ไม่เกินวงเงินรวมที่เหลือ */
  const SHARE=[{ids:['rmf','pen','nsf'],room:500000-(c.E.pvd||0)-c.E.rmf-c.E.pen-c.E.nsf},{ids:['life','health'],room:100000-c.E.life-c.E.health}];
  const SN={rmf:'RMF',pen:'บำนาญ',nsf:'กอช.',life:'ประกันชีวิต',health:'สุขภาพ'};
  for(const r of rows){
    const g=SHARE.find(q=>q.ids.includes(r.id));
    let extra='';
    if(g){const mates=rows.filter(o=>o.id!==r.id&&g.ids.includes(o.id));
      if(mates.length&&mates.reduce((a,o)=>a+o.spend,r.spend)>g.room+0.5)extra='<small class="shr">วงเงินรวมกับ '+mates.map(o=>SN[o.id]).join(' + ')+' · รวมเหลือ '+baht(Math.max(0,g.room))+'</small>'}
    l+='<div class="ins"><div class="t"><b>'+r.name+'</b><small>เติมได้อีก '+baht(r.spend)+' · '+r.note+'</small>'+extra+'</div><div class="s"><b>−'+baht(r.save)+'</b><small>ประหยัด '+(r.spend?Math.round(r.save/r.spend*100):0)+'% ของเงินที่ลง</small></div></div>';
  }
  $('#planList').innerHTML=l;
}
function copySummary(){
  const c=C;
  const t=['ภ.ง.ด.90 ปีภาษี '+S.year+' (ประมาณการ)','เงินได้หลังหักค่าใช้จ่าย '+fmt(c.l1),'ค่าลดหย่อน '+fmt(c.ded),'เงินได้สุทธิ '+fmt(c.net),'ภาษีที่ต้องชำระ '+fmt(c.tax10),'ภาษีหัก ณ ที่จ่ายและเครดิต '+fmt(c.wht),(c.diff>0?'ชำระเพิ่มเติม ':'ชำระไว้เกิน ')+fmt(Math.abs(c.diff))].join('\n');
  const b=$('#copyBtn');
  const done=()=>{b.textContent='คัดลอกแล้ว';setTimeout(()=>b.textContent='คัดลอกสรุป',1600)};
  try{navigator.clipboard.writeText(t).then(done,()=>{b.textContent='คัดลอกไม่ได้ ลองเลือกข้อความเอง'})}catch(e){b.textContent='คัดลอกไม่ได้'}
}

/* ประกาศผลให้ screen reader หลังหยุดกรอกสักพัก (ไม่ประกาศทุกตัวอักษร และไม่ประกาศตอนเปิดหน้า) */
let liveLast=null,liveT=0;
function announce(t){
  if(liveLast===null){liveLast=t;return}
  if(t===liveLast)return;
  liveLast=t;clearTimeout(liveT);
  liveT=setTimeout(()=>{const l=$('#live');if(l)l.textContent=t},900);
}
/* ---------- side + bar ---------- */
function renderSide(){
  const c=C,owe=c.diff>0;
  const label=owe?'ต้องชำระภาษีเพิ่ม':(c.diff<0?'ขอคืนภาษีได้':'ไม่ต้องชำระเพิ่ม');
  const exp=Math.max(0,c.T-c.l1),dedU=Math.min(c.ded,c.l1),don=Math.min(c.edu+c.gen,c.l3),net=c.net;
  const parts=[['ค่าใช้จ่ายและเงินได้ที่ได้รับยกเว้น',exp,'#cfd9d3'],['ค่าลดหย่อน',dedU,'#8fc2b1'],['เงินบริจาค',don,'#dcc08a'],['เงินได้สุทธิ (เสียภาษี)',net,'#4b7d6f']];
  const tot=Math.max(1,parts.reduce((x,p)=>x+p[1],0));
  const stack=parts.filter(p=>p[1]>0).map(p=>'<i style="width:'+(p[1]/tot*100)+'%;background:'+p[2]+'"></i>').join('');
  const legend=parts.map(p=>'<div><i style="background:'+p[2]+'"></i><span>'+p[0]+'</span><b>'+fmt0(p[1])+'</b></div>').join('');
  $('#side').innerHTML='<div class="res '+(owe?'owe':'')+'"><span class="chip">'+label+'</span><div class="big">'+baht(Math.abs(c.diff))+'</div><div class="fm">ภาษีทั้งหมดปีนี้ '+baht(c.tax10)+'</div><div class="fm">ปีภาษี '+S.year+' · ข้อ 11 บรรทัด 16</div></div>'+
   '<div class="sidecard"><div class="mini-table">'+
   '<div><span>เงินได้พึงประเมินรวม</span><b>'+fmt(c.T)+'</b></div>'+
   '<div><span>เงินได้สุทธิ <small>(7.)</small></span><b>'+fmt(c.net)+'</b></div>'+
   '<div><span>ภาษีที่ต้องชำระ <small>(10.)</small></span><b>'+fmt(c.tax10)+'</b></div>'+
   '<div><span>หัก ณ ที่จ่ายและเครดิต <small>(15.)</small></span><b>−'+fmt(c.wht)+'</b></div>'+
   '<div class="em"><span>'+(owe?'ชำระเพิ่มเติม':'ชำระไว้เกิน')+' <small>(16.)</small></span><b>'+fmt(Math.abs(c.diff))+'</b></div></div></div>'+
   '<div class="sidecard"><div style="font-weight:600;font-size:14px">เงินได้ของคุณไปไหนบ้าง</div><div class="stack" aria-hidden="true">'+stack+'</div><div class="legend">'+legend+'</div>'+
   '<div class="pills"><span>อัตราขั้นสุดท้าย <b>'+Math.round(c.marg*100)+'%</b></span><span>เสียภาษีจริง <b>'+(c.T>0?(c.tax10/c.T*100).toFixed(1):'0.0')+'%</b> ของเงินได้</span></div></div>';
  const bar2=$('#bar');
  bar2.className='bar'+(owe?' owe':'');
  bar2.innerHTML='<div><small>'+label+'</small><b>'+baht(Math.abs(c.diff))+'</b><small class="tot">ภาษีทั้งหมด '+baht(c.tax10)+'</small></div><em>ดูสรุป</em>';
  const spoken=label+' '+fmt0(Math.abs(c.diff))+' บาท จากภาษีทั้งหมด '+fmt0(c.tax10)+' บาท';
  bar2.setAttribute('aria-label','ดูสรุปผลภาษี: '+spoken);
  announce(spoken);
}

/* ---------- กู้คืนข้อมูล ---------- */
const fmtT=t=>new Date(t).toLocaleString('th-TH',{day:'numeric',month:'short',year:'2-digit',hour:'2-digit',minute:'2-digit'});
function snapSummary(e){
  const s=e.s,n=x=>Number(x)||0;
  const dv=((s.inc.div.rows)||[]).reduce((a,r)=>a+n(r.amt),0),fd=((s.inc.fund.rows)||[]).reduce((a,r)=>a+n(r.amt),0);
  const dd=Object.values(s.ded||{}).filter(d=>d&&d.on).length;
  return 'ปีภาษี '+s.year+' · เงินเดือน ฿'+fmt0(n(s.inc.sal.amt))+' · ปันผล+กองทุน ฿'+fmt0(dv+fd)+' · ติ๊กลดหย่อน '+dd+' รายการ';
}
function restoreSnap(e){
  pushSnap('ก่อนกู้คืน');
  S=JSON.parse(JSON.stringify(e.s));S.example=false;
  if(!S.inc.div.rows)S.inc.div.rows=[{n:'',rate:20,amt:0}];
  if(!S.inc.fund.rows)S.inc.fund.rows=[{n:'',amt:0}];
  closeHist();hideBar();rebuild();
}
function hideBar(){const b=$('#restoreBar');b.hidden=true;b.innerHTML=''}
function showBar(msg){
  const H=loadH(),b=$('#restoreBar');
  if(!H.length){hideBar();return}
  b.innerHTML='';b.hidden=false;
  b.append(h('span',{},msg+' · ข้อมูลล่าสุดที่เก็บไว้ '+fmtT(H[0].t)+' ('+H[0].label+')'),
    h('button',{type:'button',class:'mini',onclick:()=>restoreSnap(H[0])},'ใช้ข้อมูลล่าสุดนี้'),
    h('button',{type:'button',class:'mini',onclick:openHist},'ดูประวัติ'),
    h('button',{type:'button',class:'ghost',style:'padding:4px 12px;font-size:13px',onclick:hideBar},'ไม่ใช้'));
}
let histOpener=null;
function closeHist(){
  const o=$('#histOv');if(!o)return;
  o.remove();
  const f=histOpener;histOpener=null;
  if(f&&f.isConnected&&f.focus)f.focus({preventScroll:true});
}
function openHist(){
  const was=$('#histOv');
  if(!was)histOpener=document.activeElement;
  if(was)was.remove();
  const H=loadH();
  const box=h('div',{class:'hist',role:'dialog','aria-modal':'true','aria-label':'ประวัติข้อมูล',tabindex:'-1'},
    h('h2',{},'ประวัติข้อมูลที่เก็บไว้'),
    h('p',{class:'sub'},'แอปเก็บสำเนาข้อมูลที่กรอกไว้ให้ในเครื่องนี้ (สูงสุด 12 ชุด) ทุกครั้งที่กดเริ่มใหม่ นำเข้าตารางทับ หรือลบแถว และบันทึกอัตโนมัติระหว่างกรอก เลือกชุดที่ต้องการกู้คืนได้ ข้อมูลอยู่ในเครื่องนี้เท่านั้น'));
  if(!H.length)box.append(h('p',{class:'sub'},'ยังไม่มีข้อมูลที่เก็บไว้'));
  H.forEach((e,i)=>box.append(h('div',{class:'hrow'},
    h('div',{},h('b',{},fmtT(e.t)+' · '+e.label),h('small',{},snapSummary(e))),
    h('div',{class:'hbtns'},
      h('button',{type:'button',class:'mini',onclick:()=>restoreSnap(e)},'กู้คืน'),
      h('button',{type:'button',class:'ghost',style:'padding:4px 12px;font-size:13px',onclick:()=>{const a=loadH().slice();a.splice(i,1);saveH(a);openHist()}},'ลบ')))));
  box.append(xferBox());
  box.append(h('div',{class:'dctl',style:'margin-top:10px;justify-content:space-between'},
    H.length?h('button',{type:'button',class:'ghost',onclick:()=>{saveH([]);openHist()}},'ล้างประวัติทั้งหมด'):h('span'),
    h('button',{type:'button',class:'btn',onclick:closeHist},'ปิด')));
  const ov=h('div',{class:'hist-ov',id:'histOv',onclick:ev=>{if(ev.target===ov)closeHist()}},box);
  ov.addEventListener('keydown',ev=>{
    if(ev.key!=='Tab')return;
    const f=[...box.querySelectorAll('button,summary,textarea,input,select,a[href]')].filter(e=>!e.disabled&&e.offsetParent!==null);
    if(!f.length){ev.preventDefault();box.focus();return}
    const first=f[0],last=f[f.length-1],act=document.activeElement;
    if(ev.shiftKey&&(act===first||act===box)){ev.preventDefault();last.focus()}
    else if(!ev.shiftKey&&act===last){ev.preventDefault();first.focus()}
  });
  document.body.append(ov);
  box.focus({preventScroll:true});
}
addEventListener('keydown',ev=>{if(ev.key==='Escape')closeHist()});

/* ย้ายข้อมูลข้ามเครื่อง: คัดลอกเป็นข้อความ แล้ววางในอีกเครื่อง (ไม่ผ่านเซิร์ฟเวอร์) */
const XP='TAXPLAN1:';
function exportText(){
  YS[S.year]=S;
  const j=JSON.stringify({v:1,cur:S.year,years:YS});
  return XP+btoa(unescape(encodeURIComponent(j)));
}
function importText(t){
  t=String(t).trim();
  if(!t.startsWith(XP))throw new Error('ข้อความไม่ถูกต้อง ต้องขึ้นต้นด้วย '+XP);
  let o;
  try{o=JSON.parse(decodeURIComponent(escape(atob(t.slice(XP.length).replace(/\s+/g,'')))))}catch(e){throw new Error('อ่านข้อความไม่ได้ ข้อความอาจถูกตัดหรือคัดลอกไม่ครบ')}
  if(!o||o.v!==1||!o.years||typeof o.years!=='object')throw new Error('รูปแบบข้อมูลไม่ถูกต้อง');
  const ys=Object.keys(o.years).filter(k=>okS(o.years[k]));
  if(!ys.length)throw new Error('ไม่พบข้อมูลที่ใช้ได้ในข้อความนี้');
  pushSnap('ก่อนนำเข้าข้อมูลข้ามเครื่อง');
  for(const k of ys){const d=o.years[k];d.year=Number(k);if(!d.inc.div.rows)d.inc.div.rows=[{n:'',rate:20,amt:0}];if(!d.inc.fund.rows)d.inc.fund.rows=[{n:'',amt:0}];YS[k]=d}
  const cur=ys.includes(String(o.cur))?String(o.cur):ys[0];
  const tab=S.tab;S=YS[cur];S.tab=tab;S.example=false;
  return ys.length;
}
function xferBox(){
  const out=h('textarea',{class:'txt',rows:3,readonly:true,style:'display:none;width:100%','aria-label':'ข้อมูลที่คัดลอก'});
  const inp=h('textarea',{class:'txt',rows:3,style:'width:100%','aria-label':'วางข้อมูลจากอีกเครื่อง',placeholder:'วางข้อความที่คัดลอกมาจากอีกเครื่องตรงนี้'});
  const msg=h('div',{class:'dmsg',style:'margin-top:6px'});
  const copy=h('button',{type:'button',class:'mini',onclick:()=>{
    const t=exportText();out.value=t;out.style.display='';out.select();
    const ok=()=>{msg.className='dmsg';msg.textContent='คัดลอกแล้ว นำไปวางในอีกเครื่อง'};
    try{navigator.clipboard.writeText(t).then(ok,()=>{msg.textContent='คัดลอกอัตโนมัติไม่ได้ กดคัดลอกข้อความในช่องด้านบนเอง'})}catch(e){msg.textContent='คัดลอกอัตโนมัติไม่ได้ กดคัดลอกข้อความในช่องด้านบนเอง'}
  }},'คัดลอกข้อมูลทั้งหมด');
  const imp=h('button',{type:'button',class:'mini',onclick:()=>{
    if(!inp.value.trim()){msg.className='dmsg warn';msg.textContent='ยังไม่ได้วางข้อความ';return}
    if(!confirm('ข้อมูลปีที่ตรงกันในเครื่องนี้จะถูกแทนที่ (เก็บสำเนาไว้ในประวัติให้กู้คืนได้) ดำเนินการต่อไหม'))return;
    try{const n=importText(inp.value);closeHist();hideBar();rebuild();save()}catch(e){msg.className='dmsg warn';msg.textContent=e.message}
  }},'นำเข้า (แทนที่ปีที่ตรงกัน)');
  return h('details',{class:'impbox',style:'margin-top:12px'},h('summary',{},'ย้ายข้อมูลข้ามเครื่อง (คัดลอก/วาง)'),
    h('p',{class:'note',style:'margin:8px 0'},'ข้อความนี้มีตัวเลขรายได้ของคุณทั้งหมด ส่งผ่านช่องทางส่วนตัวเท่านั้น (เช่น แชทกับตัวเอง) และอย่าโพสต์ในที่สาธารณะ'),
    h('div',{class:'dctl'},copy),out,
    h('div',{style:'margin-top:10px'},inp),h('div',{class:'dctl',style:'margin-top:6px'},imp),msg);
}
/* ---------- shell ---------- */
const TABS=[['รายได้','กรอกตัวเลข'],['ลดหย่อน','ติ๊กเลือก'],['สรุปผล','ตามแบบ ข้อ 11'],['วางแผน','ลดภาษีเพิ่ม']];
function goTab(i){S.tab=i;save();showTab();window.scrollTo({top:0,behavior:'smooth'})}
function showTab(){
  document.querySelectorAll('#tabs button').forEach((b,i)=>b.setAttribute('aria-selected',i===S.tab));
  for(let i=0;i<4;i++)$('#p'+i).classList.toggle('on',i===S.tab);
  if(C){if(S.tab===2)renderP2();if(S.tab===3)renderP3()}
}
function update(focusEl){
  C=calc(S);
  syncs.forEach(f=>f());
  renderSide();
  if(S.tab===2)renderP2();
  if(S.tab===3)renderP3();
  save();
}
/* หัวข้อหมวดลอยค้าง: ตัวหัวการ์ดจริงเลื่อนพ้นจอเมื่อไร แถบชื่อหมวดจะโผล่ด้านบนจนกว่าการ์ดจะหมด */
let stkIO=null;
/* ตำแหน่งบนของแถบ: มือถือชิดขอบจอ คอมต่อจากใต้แท็บที่ลอยอยู่ (วัดจริง ไม่ให้มีช่องว่าง) */
function stkTop(){
  let t=0;
  if(!matchMedia('(max-width:979px)').matches){const tb=$('#tabs');t=tb?Math.round(tb.getBoundingClientRect().height)+10-1:86}
  document.documentElement.style.setProperty('--stk-top',t+'px');
  return t;
}
addEventListener('resize',()=>{stkTop()});
function stkAttach(card,head,title){
  if(!stkIO||!head)return;
  const t=(title||'').trim();if(!t)return;
  const bar=h('div',{class:'stk','aria-hidden':'true'},h('div',{},t));
  card.prepend(bar);head._stk=bar;stkIO.observe(head);
}
function stkP2(){ /* การ์ดแท็บสรุปผลถูกสร้าง innerHTML ใหม่ทุกครั้ง ต้องผูกใหม่ */
  if(!stkIO)return;
  document.querySelectorAll('#p2>.card').forEach(c=>{
    if(c._h){stkIO.unobserve(c._h);c._h=null}
    c.querySelectorAll(':scope>.stk').forEach(x=>x.remove());
    const hd=c.querySelector(':scope>h2');
    if(hd){c._h=hd;stkAttach(c,hd,hd.textContent)}
  });
}
function addStickyTitles(){
  if(stkIO){stkIO.disconnect();stkIO=null}
  if(!('IntersectionObserver' in window))return;
  const top=stkTop();
  stkIO=new IntersectionObserver(es=>{for(const e of es){
    const bar=e.target._stk;if(bar)bar.classList.toggle('show',!e.isIntersecting&&e.boundingClientRect.height>0&&e.boundingClientRect.top<top+1);
  }},{rootMargin:'-'+(top+1)+'px 0px 0px 0px'});
  document.querySelectorAll('#p0>.card,#p1>.card').forEach(card=>{
    const ch=card.querySelector(':scope>.chead'),hd=ch&&ch.querySelector('h2');
    if(hd)stkAttach(card,ch,hd.firstChild&&hd.firstChild.textContent);
  });
  stkP2();
}
function rebuild(){
  const sy=window.scrollY;setTimeout(()=>window.scrollTo(0,sy),0);
  syncs.length=0;
  for(let i=0;i<4;i++)$('#p'+i).innerHTML='';
  buildP0();buildP1();buildP2();buildP3();
  const seg=$('#yearSeg');seg.innerHTML='';
  const go=y=>{
    if(S.year===y)return;
    YS[S.year]=S;const tab=S.tab,dm=S.divMode;
    let n=YS[y];
    if(!okS(n)){n=blank(y)}
    S=n;S.year=y;S.tab=tab;if(dm)S.divMode=dm;
    rebuild();save();
  };
  const main=[NOW_Y,NOW_Y-1];
  /* ปีเก่ากว่านั้นที่มีข้อมูลอยู่ในเครื่อง (หรือกำลังเปิดอยู่) รวมไว้ในตัวเลือก "ปีก่อนหน้า" */
  const older=[...new Set([...Object.keys(YS).map(Number).filter(y=>!main.includes(y)&&hasData(YS[y])),...(main.includes(S.year)?[]:[S.year])])].sort((a,b)=>b-a);
  for(const y of main){
    seg.append(h('button',{type:'button','aria-pressed':String(S.year===y),onclick:()=>go(y)},'ปีภาษี '+y+(y===NOW_Y?' (วางแผน)':'')));
  }
  if(older.length){
    const sel=h('select',{'aria-label':'ปีภาษีก่อนหน้า',class:main.includes(S.year)?'':'on',onchange:e=>{const v=Number(e.target.value);if(v)go(v)}},
      h('option',{value:'',selected:main.includes(S.year)},'ปีก่อนหน้า'),
      older.map(y=>h('option',{value:y,selected:S.year===y},'ปีภาษี '+y)));
    seg.append(sel);
  }
  update();showTab();addStickyTitles();
}
$('#tabs').append(...TABS.map((t,i)=>h('button',{type:'button',role:'tab',id:'tab'+i,'aria-controls':'p'+i,onclick:()=>goTab(i)},h('span',{class:'n'},i+1),h('span',{class:'tt'},h('b',{},t[0]),h('i',{},t[1])))));
$('#bar').addEventListener('click',()=>goTab(2));
$('#resetBtn').addEventListener('click',()=>{pushSnap('ก่อนกดเริ่มใหม่');S=blank(S.year);S.example=false;rebuild();showBar('ล้างข้อมูลแล้ว')});
$('#histBtn').addEventListener('click',openHist);
rebuild();
if(!hasData(S)&&loadH().length)showBar('พบข้อมูลที่เคยกรอกไว้');
/* ติดตั้งเป็นแอป: service worker เก็บไฟล์ไว้ใช้ออฟไลน์ (ทำงานเมื่อเปิดผ่าน https) */
/* เลขเวอร์ชันที่หน้าจอ (ท้ายหน้า) ใช้เช็กว่าแอปที่ติดตั้งโหลดไฟล์ล่าสุดหรือยัง */
const APP_VER='2026-12-27.1';
{const f=document.querySelector('footer');if(f)f.append(h('div',{style:'margin-top:8px;opacity:.8'},'เวอร์ชันแอป '+APP_VER))}
/* ติดตั้งเป็นแอป: service worker เก็บไฟล์ไว้ใช้ออฟไลน์ (ทำงานเมื่อเปิดผ่าน https)
   พอมีเวอร์ชันใหม่เข้ามาแทน จะโหลดหน้าใหม่ให้อัตโนมัติ 1 ครั้ง (ไม่รีโหลดตอนติดตั้งครั้งแรก) */
if('serviceWorker' in navigator&&location.protocol==='https:'){
  const had=!!navigator.serviceWorker.controller;let reloaded=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||reloaded)return;reloaded=true;location.reload()});
  addEventListener('load',()=>navigator.serviceWorker.register('sw.js').then(r=>r.update&&r.update()).catch(()=>{}));
}
