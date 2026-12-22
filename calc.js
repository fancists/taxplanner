/*CALC-START*/
const BRACKETS=[[150000,0],[150000,.05],[200000,.10],[250000,.15],[250000,.20],[1000000,.25],[3000000,.30],[Infinity,.35]];
const r2=x=>(x<0?-1:1)*Math.round(Number((Math.abs(x)*100).toPrecision(12)))/100+0;
function prog(net){
  let rem=net,lo=0,tax=0,marg=0;const rows=[];
  for(const [w,r] of BRACKETS){
    const a=Math.max(0,Math.min(rem,w));
    rows.push({lo,hi:lo+w,rate:r,amt:a,tax:a*r});
    tax+=a*r; if(a>0)marg=r; rem-=a; lo+=w;
  }
  return {tax:r2(tax),rows,marg};
}
/* kind: fixed | count | amount ; g = กลุ่มที่แสดง ; line = ช่องในใบแนบ */
const GRP={fam:'ครอบครัวและผู้อุปการะ',ins:'เบี้ยประกัน',ret:'กองทุนเพื่อการเกษียณ',inv:'กองทุนไทยเพื่อความยั่งยืน',oth:'ลดหย่อนอื่น ๆ',camp:'มาตรการเฉพาะกิจ'};
const ITEMS=[
 {id:'spouse',g:'fam',line:'2',t:'คู่สมรสที่ไม่มีเงินได้',d:'ลดหย่อนได้ 60,000 บาท',kind:'fixed',val:60000},
 {id:'ch1',g:'fam',line:'3',t:'บุตร คนละ 30,000',d:'บุตรคนแรก และบุตรที่เกิดก่อนปี 2561',kind:'count',unit:30000,max:10},
 {id:'ch2',g:'fam',line:'3',t:'บุตรคนที่ 2 เป็นต้นไป เกิดปี 2561 ขึ้นไป',d:'คนละ 60,000 บาท (ช่องแยกของบุตรในแบบ)',kind:'count',unit:60000,max:10},
 {id:'pf',g:'fam',line:'4',t:'บิดาของฉัน',d:'อายุ 60 ปีขึ้นไป เงินได้ไม่ถึง 30,000 บาท/ปี · 30,000 บาท',kind:'fixed',val:30000},
 {id:'pm',g:'fam',line:'4',t:'มารดาของฉัน',d:'เงื่อนไขเดียวกัน · 30,000 บาท',kind:'fixed',val:30000},
 {id:'sf',g:'fam',line:'4',t:'บิดาของคู่สมรส',d:'ใช้ได้เมื่อคู่สมรสไม่มีเงินได้หรือรวมคำนวณภาษี · 30,000 บาท',kind:'fixed',val:30000},
 {id:'sm',g:'fam',line:'4',t:'มารดาของคู่สมรส',d:'เงื่อนไขเดียวกัน · 30,000 บาท',kind:'fixed',val:30000},
 {id:'dis',g:'fam',line:'5',t:'อุปการะคนพิการ/ทุพพลภาพ',d:'คนละ 60,000 บาท (ต้องมีแบบ ล.ย.04)',kind:'count',unit:60000,max:6},
 {id:'preg',g:'fam',line:'14',t:'ค่าฝากครรภ์และค่าคลอดบุตร',d:'จ่ายจริง ไม่เกิน 60,000 บาทต่อครรภ์',kind:'amount',cap:60000},
 {id:'phi',g:'ins',line:'6',t:'เบี้ยประกันสุขภาพบิดามารดา',d:'ของฉันและคู่สมรส จ่ายจริง ไม่เกิน 15,000 บาท',kind:'amount',cap:15000},
 {id:'life',g:'ins',line:'7',t:'เบี้ยประกันชีวิต',d:'ไม่เกิน 100,000 บาท (รวมกับประกันสุขภาพของตัวเอง)',kind:'amount',cap:100000},
 {id:'health',g:'ins',line:'7',t:'เบี้ยประกันสุขภาพตัวเอง',d:'ไม่เกิน 25,000 บาท',kind:'amount',cap:25000},
 {id:'pen',g:'ret',line:'7',t:'เบี้ยประกันชีวิตแบบบำนาญ',d:'ไม่เกิน 15% ของเงินได้ และไม่เกิน 200,000 บาท',kind:'amount'},
 {id:'pvd',g:'ret',line:'8 + ข้อ 1',t:'เงินสะสมกองทุนสำรองเลี้ยงชีพ (PVD)',d:'ใส่ยอดสะสมทั้งปี ระบบแยก 10,000 แรกไปช่อง 8 และส่วนเกินไปหักในข้อ 1 ให้เหมือนแบบ',kind:'amount'},
 {id:'nsf',g:'ret',line:'9',t:'เงินสะสมกองทุนการออมแห่งชาติ (กอช.)',d:'ไม่เกิน 30,000 บาท',kind:'amount'},
 {id:'rmf',g:'ret',line:'10',t:'กองทุนรวมเพื่อการเลี้ยงชีพ (RMF)',d:'ไม่เกิน 30% ของเงินได้ และไม่เกิน 500,000 บาท',kind:'amount'},
 {id:'esg',g:'inv',line:'18',t:'กองทุน Thai ESG',d:'ไม่เกิน 30% ของเงินได้ และไม่เกิน 300,000 บาท (รวมกับ Thai ESGX ที่ซื้อใหม่)',kind:'amount'},
 {id:'esgx1',g:'inv',only:[2568],line:'19.1',t:'กองทุน Thai ESGX ซื้อใหม่',d:'ซื้อได้ถึง 30 มิ.ย. 2568 เท่านั้น นับรวมในวงเงินเดียวกับ Thai ESG',kind:'amount'},
 {id:'esgx2',g:'inv',line:'19.2',t:'Thai ESGX จากการสับเปลี่ยน LTF',d:'ใส่มูลค่าที่สับเปลี่ยนทั้งหมด (ไม่เกิน 500,000) แอปแบ่งงวดให้ตามปี',kind:'amount',cap:500000,full:500000},
 {id:'home',g:'oth',line:'11',t:'ดอกเบี้ยเงินกู้ซื้อ/สร้างที่อยู่อาศัย',d:'จ่ายจริง ไม่เกิน 100,000 บาท',kind:'amount',cap:100000},
 {id:'sso',g:'oth',line:'12',t:'เงินสมทบกองทุนประกันสังคม',d:'จ่ายจริง ปี 2568 ไม่เกิน 9,000 · ปี 2569 เป็นต้นไป ไม่เกิน 10,500 บาท (เพดานค่าจ้าง 17,500 × 5% × 12)',kind:'amount',cap:10500},
 {id:'party',g:'oth',line:'15',t:'เงินบริจาคแก่พรรคการเมือง',d:'ไม่เกิน 10,000 บาท',kind:'amount',cap:10000},
 {id:'se',g:'oth',line:'16',t:'ลงทุนในวิสาหกิจเพื่อสังคม',d:'ไม่เกิน 100,000 บาท',kind:'amount',cap:100000},
 {id:'rcpt',g:'camp',camp:1,only:[2568],line:'17',t:'Easy E-Receipt 2.0',d:'ซื้อ 16 ม.ค. – 28 ก.พ. 2568 ไม่เกิน 50,000 บาท (สินค้าทั่วไป 30,000 + OTOP/วิสาหกิจชุมชน 20,000)',kind:'amount',cap:50000},
 {id:'cons',g:'camp',camp:1,only:[2568],line:'20',t:'ค่าจ้างก่อสร้างอาคารอยู่อาศัยใหม่',d:'10,000 ต่อทุก 1 ล้านบาท ไม่เกิน 100,000 · สัญญา 9 เม.ย. 2567 – 31 ธ.ค. 2568 · ผู้รับจ้างจดทะเบียน VAT',kind:'amount',cap:100000},
 {id:'art',g:'oth',from:2568,upto:2570,line:'21',t:'ค่าซื้องานศิลปะ',d:'ทัศนศิลป์จากศิลปินที่ขึ้นทะเบียน ซื้อ 1 ม.ค. 2568 – 31 ธ.ค. 2570 ไม่เกิน 100,000 บาท',kind:'amount',cap:100000},
 {id:'trv1',g:'camp',camp:1,only:[2568],line:'22.1',t:'ที่พัก/ร้านอาหาร เมืองหลัก',d:'ซื้อ 29 ต.ค. – 15 ธ.ค. 2568 ใบกำกับภาษีเต็มรูป ไม่เกิน 10,000 และส่วนเกินด้วย e-Tax อีกไม่เกิน 10,000',kind:'amount',cap:20000},
 {id:'trv2',g:'camp',camp:1,only:[2568],line:'22.2',t:'ที่พัก/ร้านอาหาร เมืองรอง',d:'ช่วงเดียวกัน หักได้ 1.5 เท่าของ 10,000 บาทแรก (แอปใช้เพดาน 15,000 และรวมสองช่องไม่เกิน 25,000)',kind:'amount',cap:15000}
];
const ITEM_BY=Object.fromEntries(ITEMS.map(i=>[i.id,i]));
const vis=(it,s)=>(!it.camp||s.campaign)&&(!it.only||it.only.includes(s.year))&&(!it.from||s.year>=it.from)&&(!it.upto||s.year<=it.upto);
/* ok = ตรงกับคู่มือ ภ.ง.ด.90 ปี 2568 · chk = เอกสาร RD ไม่ตรงกันหรือยังไม่ชัด */
const RD={
 spouse:['ok','คู่มือ ภ.ง.ด.90 ปี 2568 ข้อ 2: คู่สมรสที่ไม่มีเงินได้ 60,000 บาท ถ้ามีเงินได้ทั้งสองฝ่าย ต่างฝ่ายต่างหักส่วนของตัวเอง'],
 ch1:['ok','ข้อ 3: บุตรชอบด้วยกฎหมายคนละ 30,000 บุตรบุญธรรมนับรวมไม่เกิน 3 คน อายุไม่เกิน 25 ปีและเรียนอยู่ หรือเป็นผู้เยาว์ และมีเงินได้ไม่ถึง 30,000'],
 ch2:['ok','ข้อ 3: บุตรคนที่ 2 เป็นต้นไปที่เกิดตั้งแต่ปี 2561 หักเพิ่มอีก 30,000 รวมคนละ 60,000'],
 pf:['ok','ข้อ 4: อายุ 60 ปีขึ้นไป เงินได้ไม่ถึง 30,000 บาท คนละ 30,000'],
 pm:['ok','ข้อ 4: อายุ 60 ปีขึ้นไป เงินได้ไม่ถึง 30,000 บาท คนละ 30,000'],
 sf:['ok','ข้อ 4.3: บิดามารดาของคู่สมรสหักได้เมื่อคู่สมรสไม่มีเงินได้ คนละ 30,000'],
 sm:['ok','ข้อ 4.3: บิดามารดาของคู่สมรสหักได้เมื่อคู่สมรสไม่มีเงินได้ คนละ 30,000'],
 dis:['ok','ข้อ 5: คนละ 60,000 ต้องมีบัตรคนพิการและเป็นผู้ดูแล หรือใบรับรองแพทย์กรณีทุพพลภาพ ผู้ถูกอุปการะมีเงินได้ไม่เกิน 30,000'],
 preg:['ok','ข้อ 14: จ่ายจริงไม่เกิน 60,000 บาทต่อครรภ์'],
 phi:['ok','ข้อ 6: จ่ายจริงไม่เกิน 15,000 บาท บิดามารดามีเงินได้ไม่ถึง 30,000'],
 life:['ok','ข้อ 7: ไม่เกิน 100,000 กรมธรรม์ตั้งแต่ 10 ปี รวมกับประกันสุขภาพตัวเองไม่เกิน 100,000 (คู่สมรสไม่มีเงินได้หักเพิ่มอีก 10,000 แอปยังไม่มีช่องนี้)'],
 health:['ok','ข้อ 7: ไม่เกิน 25,000 และรวมกับประกันชีวิตไม่เกิน 100,000'],
 pen:['chk','คู่มือปี 2568 ข้อ 7.6 เขียนว่ายกเว้นจริงไม่เกิน 90,000 แล้วเพิ่มอีก 15% ของเงินได้ไม่เกิน 200,000 แต่เอกสารสรุปลดหย่อนของ RD ระบุ 15% ไม่เกิน 200,000 แอปใช้แบบหลัง ตรวจกับใบรับรองจากบริษัทประกัน'],
 pvd:['ok','ข้อ 8: 10,000 บาทแรกลงใบแนบ ส่วนเกินไม่เกิน 490,000 และไม่เกิน 15% ของค่าจ้างหักในข้อ 1'],
 nsf:['chk','คู่มือปี 2568 ข้อ 9 ระบุไม่เกิน 500,000 (อยู่ในวงเงินกลุ่มเกษียณ 500,000) แต่เอกสารสรุปลดหย่อนของ RD ระบุไม่เกิน 30,000 แอปใช้ 30,000 ซึ่งเข้มกว่า'],
 rmf:['ok','ข้อ 10: ไม่เกิน 30% ของเงินได้และไม่เกิน 500,000 รวมกลุ่มเกษียณ ต้องถือครบ 5 ปีและไถ่ถอนเมื่ออายุ 55 ปีขึ้นไป'],
 esg:['ok','ข้อ 18: ซื้อระหว่าง 1 ม.ค. 2567 – 31 ธ.ค. 2569 หักได้ 30% ไม่เกิน 300,000 ถือ 5 ปี ตั้งแต่ปี 2570 เหลือไม่เกิน 100,000 ถือ 8 ปี'],
 esgx1:['ok','ข้อ 19.1: ใช้ได้กับการซื้อภายใน 2 เดือนนับจากเปิดขายครั้งแรก แต่ไม่เกิน 30 มิ.ย. 2568 จึงไม่มีให้ใช้ในปี 2569'],
 esgx2:['ok','ข้อ 19.2: มูลค่าสับเปลี่ยนไม่เกิน 500,000 ปี 2568 หักไม่เกิน 300,000 ปี 2569–2572 หักส่วนที่เกิน 300,000 ปีละเท่า ๆ กัน (สูงสุด 50,000 ต่อปี)'],
 home:['ok','ข้อ 11: ดอกเบี้ยจ่ายจริงไม่เกิน 100,000 ต้องจำนองเป็นประกันและใช้อยู่อาศัย'],
 sso:['ok','ข้อ 12: จ่ายจริงตามกฎหมายประกันสังคม (ปี 2569 เพดานค่าจ้างเพิ่มเป็น 17,500 → สูงสุด 10,500 ยืนยันจากบทความ ไม่ใช่เอกสาร RD ตรวจเองอีกครั้ง)'],
 party:['chk','ข้อ 15: ไม่เกิน 10,000 ใช้ใบเสร็จ พ.ก. 11 · หน้าข่าว RD (14 ธ.ค. 2569) มีหัวข้อว่าต้องบริจาคผ่าน e-Donation จึงใช้สิทธิได้ ตรวจรายละเอียดที่ rd.go.th'],
 se:['chk','ข้อ 16: ไม่เกิน 100,000 ต่อกรณี · ปชส. 17/2569 (21 ก.ค. 2569) ปรับปรุงมาตรการวิสาหกิจเพื่อสังคม ตรวจเนื้อหาที่ rd.go.th'],
 art:['ok','ข้อ 21: ซื้อ 1 ม.ค. 2568 – 31 ธ.ค. 2570 (กฎกระทรวง 400) ต้องซื้อจากศิลปินหรือผู้จำหน่ายตามที่กำหนดและมีใบกำกับภาษีเต็มรูป'],
 rcpt:['ok','ข้อ 17: ซื้อ 16 ม.ค. – 28 ก.พ. 2568 ต้องมี e-Tax Invoice/e-Receipt ข้อ 17.1 ไม่เกิน 30,000 ข้อ 17.2 OTOP/วิสาหกิจชุมชน/วิสาหกิจเพื่อสังคมอีกไม่เกิน 20,000'],
 cons:['ok','ข้อ 20: 10,000 ต่อทุก 1 ล้านบาท ไม่เกิน 100,000 และไม่เกินหนึ่งหลัง สัญญาและเริ่มก่อสร้าง 9 เม.ย. 2567 – 31 ธ.ค. 2568'],
 trv1:['chk','ข้อ 22: เข้าพัก/ใช้บริการ 29 ต.ค. – 15 ธ.ค. 2568 เมืองหลักจ่ายจริงไม่เกิน 10,000 และส่วนเกินด้วย e-Tax อีกไม่เกิน 10,000 คู่มือไม่ระบุเพดานรวมสองช่อง (แอปใช้ 25,000) ตรวจกับประกาศ ฉบับที่ 463'],
 trv2:['chk','ข้อ 22.2: เมืองรองหักได้ 1.5 เท่า (10,000 บาทแรกเป็น 15,000) และส่วนเกิน 10,000 ด้วย e-Tax ก็หัก 1.5 เท่า คู่มือไม่ระบุเพดานรวม แอปใช้ 15,000 ต่อช่องและรวมไม่เกิน 25,000 ตรวจกับประกาศ ฉบับที่ 463']
};

function calc(s){
  const n=x=>Math.max(0,Number(x)||0),I=s.inc;
  const a1=n(I.sal.amt),a2=n(I.free.amt);
  const intIn=I.int.incl?n(I.int.amt):0;
  /* กระดาษทำการ 40(4)(ข): เครดิต = ปันผล × อัตรา/(100−อัตรา) ต่อแถว, หัก ณ ที่จ่าย 10% */
  const divRows=(I.div.rows||[]).map(r=>{const a=n(r.amt),rt0=n(r.rate),bad=rt0>50,rt=bad?0:rt0;return {n:r.n||'',rate:rt,bad,amt:a,cr:r2(a*rt/(100-rt)),wht:r2(a*.10)}});
  const fundRows=(I.fund.rows||[]).map(r=>{const a=n(r.amt);return {n:r.n||'',amt:a,wht:r2(a*.10)}});
  const sum=(arr,k)=>r2(arr.reduce((x,r)=>x+r[k],0));
  const D=sum(divRows,'amt'),cr=sum(divRows,'cr'),F=sum(fundRows,'amt');
  const divCredit=I.div.incl?cr:0,divIn=I.div.incl?D+cr:0,divWht=I.div.incl?sum(divRows,'wht'):0;
  const fundIn=I.fund.incl?F:0,fundWht=I.fund.incl?sum(fundRows,'wht'):0;
  const oth=['rent','prof','contr','biz'].map(k=>{
    const g=n(I[k].amt);
    const e=I[k].m==='act'?Math.min(n(I[k].act),g):g*Number(I[k].m)/100;
    return {k,g,e,net:g-e,wht:n(I[k].wht)};
  });
  const othG=oth.reduce((x,o)=>x+o.g,0),othNet=oth.reduce((x,o)=>x+o.net,0),othWht=oth.reduce((x,o)=>x+o.wht,0);
  const T=a1+a2+intIn+divIn+fundIn+othG;           /* เงินได้พึงประเมินรวม (ฐานคำนวณวงเงิน) */

  const raw=id=>{
    const d=s.ded[id],it=ITEM_BY[id];
    if(!d||!d.on||!vis(it,s))return 0;
    return it.kind==='fixed'?it.val:it.kind==='count'?Math.min(n(d.v),it.max||1e9)*it.unit:n(d.v);
  };
  const E={},L={};
  /* กลุ่มเกษียณ รวมกันไม่เกิน 500,000 (ลำดับ: PVD → RMF → ประกันบำนาญ → กอช.) */
  const pvdCap=Math.min(.15*a1,500000),rmfCap=Math.min(.3*T,500000),penCap=Math.min(.15*T,200000);
  const pvdE=Math.min(raw('pvd'),pvdCap);
  let rem=500000-pvdE;
  const rmfE=Math.min(raw('rmf'),rmfCap,Math.max(0,rem));rem-=rmfE;
  const penE=Math.min(raw('pen'),penCap,Math.max(0,rem));rem-=penE;
  const nsfE=Math.min(raw('nsf'),30000,Math.max(0,rem));
  Object.assign(E,{pvd:pvdE,rmf:rmfE,pen:penE,nsf:nsfE});
  L.pvd=Math.max(0,Math.min(pvdCap,500000-rmfE-penE-nsfE));
  L.rmf=Math.max(0,Math.min(rmfCap,500000-pvdE-penE-nsfE));
  L.pen=Math.max(0,Math.min(penCap,500000-pvdE-rmfE-nsfE));
  L.nsf=Math.max(0,Math.min(30000,500000-pvdE-rmfE-penE));
  /* ประกันชีวิต + สุขภาพ รวมกันไม่เกิน 100,000 */
  const hE=Math.min(raw('health'),25000),lE=Math.min(raw('life'),100000,100000-hE);
  E.health=hE;E.life=lE;L.health=Math.min(25000,100000-lE);L.life=100000-hE;
  /* Thai ESG + ESGX ซื้อใหม่ */
  const esgCap=Math.min(.3*T,300000),gE=Math.min(raw('esg'),esgCap),xE=Math.min(raw('esgx1'),esgCap-gE);
  E.esg=gE;E.esgx1=xE;L.esg=esgCap-xE;L.esgx1=esgCap-gE;
  const swV=Math.min(raw('esgx2'),500000);E.esgx2=s.year<=2568?Math.min(swV,300000):Math.max(0,swV-300000)/4;L.esgx2=s.year<=2568?300000:50000;
  /* ท่องเที่ยว เมืองหลัก + เมืองรอง รวมไม่เกิน 25,000 */
  const t1=Math.min(raw('trv1'),20000),t2=Math.min(raw('trv2'),15000,25000-t1);
  E.trv1=t1;E.trv2=t2;L.trv1=Math.min(20000,25000-t2);L.trv2=Math.min(15000,25000-t1);
  /* ประกันสังคม: เพดานค่าจ้างปรับเป็น 17,500 ตั้งแต่ปี 2569 (875×12=10,500) ปีก่อนหน้า 9,000 */
  const ssoCap=s.year>=2569?10500:9000;E.sso=Math.min(raw('sso'),ssoCap);L.sso=ssoCap;
  for(const it of ITEMS){
    if(E[it.id]!==undefined)continue;
    const r=raw(it.id);
    E[it.id]=it.kind==='amount'?Math.min(r,it.cap):r;
    L[it.id]=it.kind==='amount'?it.cap:E[it.id];
  }
  for(const k in L)L[k]=Math.max(0,L[k]);

  /* ข้อ 1 : 40(1) และ 40(2) */
  const pvd10=Math.min(E.pvd,10000),pvdOver=E.pvd-pvd10;
  const l1_4=Math.max(0,a1+a2-pvdOver),l1_5=Math.min(l1_4*.5,100000),l1_6=l1_4-l1_5;
  /* ข้อ 11 */
  const inc4=intIn+divIn+fundIn;
  const l1=l1_6+inc4+othNet;
  let ded=60000;const dedRows=[{line:'1',label:'ผู้มีเงินได้',amt:60000}];
  for(const it of ITEMS){
    if(!vis(it,s))continue;
    const a=it.id==='pvd'?pvd10:E[it.id];
    if(a>0)dedRows.push({line:it.line.replace(' + ข้อ 1',''),label:it.t,amt:a});
  }
  ded=dedRows.reduce((x,r)=>x+r.amt,0);
  const l3=Math.max(0,l1-ded);
  const edu=Math.min(2*n(s.don.edu),.1*l3),l5=l3-edu;
  const gen=Math.min(n(s.don.gen),.1*l5),net=Math.max(0,l5-gen);
  const p=prog(net);
  const minBase=a2+intIn+divIn+fundIn+othG;
  const tax9=minBase>=120000?r2(minBase*.005):0;
  const tax10=(tax9>5000&&tax9>p.tax)?tax9:p.tax;
  const wht=n(I.sal.wht)+n(I.free.wht)+(I.int.incl?n(I.int.wht):0)+divWht+divCredit+fundWht+othWht;
  const diff=r2(tax10-wht);
  return {T,a1,a2,intIn,divIn,divCredit,divWht,fundIn,fundWht,oth,othG,othNet,othWht,
    divRows,fundRows,divTotal:D,divCr:cr,divWhtAll:sum(divRows,'wht'),fundTotal:F,fundWhtAll:sum(fundRows,'wht'),
    pvd10,pvdOver,l1_4,l1_5,l1_6,inc4,l1,ded,dedRows,l3,edu,l5,gen,net,rows:p.rows,marg:p.marg,tax8:p.tax,tax9,minBase,
    tax10,wht,diff,E,L,raw:Object.fromEntries(ITEMS.map(i=>[i.id,raw(i.id)]))};
}
/*CALC-END*/

/*IMPORT-START*/
/* อ่านตาราง TSD ที่วางมาแบบเซลล์กระจัดกระจาย: หัวตาราง = โทเค็นก่อนแถวข้อมูลแรก, แถวข้อมูล = เลขประเภท 2 หลัก + ชื่อ + เลขผู้เสียภาษี 13 หลัก + วันที่ + เลขทะเบียน แล้วตามด้วยตัวเลข/ข้อความ */
function flatTSD(text){
  const T=text.split(/[\t\n\r]+/).map(x=>x.trim()).filter(x=>x!=='');
  const ns=x=>x.replace(/\s+/g,'');
  const si=T.findIndex(x=>ns(x)==='ประเภทหลักทรัพย์');if(si<0)return null;
  const isStart=i=>/^\d{1,2}$/.test(T[i]||'')&&T[i+1]&&!/^[\d.,]+$/.test(T[i+1])&&/^\d{13}$/.test(T[i+2]||'');
  let first=-1;for(let i=si;i<T.length;i++)if(isStart(i)){first=i;break}
  if(first<0)return null;
  const H=T.slice(si,first).map(ns);
  const iType=H.indexOf('ประเภทหลักทรัพย์'),iName=H.findIndex(c=>c.includes('ชื่อย่อหลักทรัพย์'));
  if(iType<0||iName<0)return null;
  const NC=[],TC=[];H.forEach((c,i)=>{if(/^(จำนวน|ภาษีของ)/.test(c))NC.push(i);else if(/^ข้อความ/.test(c))TC.push(i)});
  const out=[H.slice()];
  const isNum=x=>/^-?[\d,]*\.?\d+$/.test(x);
  for(let i=first;i<T.length;){
    if(!isStart(i))break;
    const r=new Array(H.length).fill('');r[iType]=T[i];r[iName]=T[i+1];
    let j=i+3,k=0,last=-1;
    for(;j<T.length;j++){
      if(isStart(j)||T[j].startsWith('หมายเหตุ'))break;
      if(j===i+3||j===i+4){ /* วันที่จ่าย, เลขทะเบียนผู้ถือหุ้น */
        if(/^\d{2}\/\d{2}\/\d{4}$/.test(T[j])||(/^\d{6,}$/.test(T[j])&&j===i+4))continue}
      if(isNum(T[j])){if(k<NC.length){r[NC[k]]=T[j];last=NC[k];k++}}
      else{const t=TC.find(x=>x>last&&r[x]==='');if(t!==undefined)r[t]=T[j]}
    }
    out.push(r);i=j;
    if(T[i]&&T[i].startsWith('หมายเหตุ'))break;
  }
  return out;
}
/* อ่านตารางรายงานเงินปันผลของ TSD (คัดลอกจาก Excel เป็นแท็บ หรือไฟล์ CSV) หาคอลัมน์จากหัวตาราง */
function parseTSD(text){
  const delim=text.includes('\t')?'\t':',';
  /* แยกเซลล์ทั้งก้อน เพื่อให้เซลล์ที่อยู่ในเครื่องหมายคำพูดและขึ้นบรรทัดใหม่ (หัวตารางที่ Excel ตัดบรรทัด) ยังอยู่เซลล์เดียวกัน */
  const rows=[];{
    const t=text.replace(/\r\n?/g,'\n');let row=[],cur='',q=false,st=true;
    for(let i=0;i<t.length;i++){const c=t[i];
      if(q){if(c==='"'){if(t[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c;continue}
      if(c==='"'&&st){q=true;st=false;continue}
      if(c===delim){row.push(cur.trim());cur='';st=true;continue}
      if(c==='\n'){row.push(cur.trim());rows.push(row);row=[];cur='';st=true;continue}
      cur+=c;st=false}
    row.push(cur.trim());rows.push(row);
  }
  const data=rows.filter(r=>r.some(x=>x!==''));
  rows.length=0;rows.push(...data);
  let hi=rows.findIndex(r=>r.some(c=>c.replace(/\s+/g,'').includes('ชื่อย่อหลักทรัพย์')));
  if(hi>=0&&!rows[hi].some(c=>c.replace(/\s+/g,'').includes('ประเภทหลักทรัพย์'))){
    /* วางจาก iPhone/มือถือ: เซลล์ถูกแยกด้วยแท็บและขึ้นบรรทัดปนกัน จึงอ่านเป็นลำดับโทเค็นแทน */
    const F=flatTSD(text);if(F){rows.length=0;rows.push(...F);hi=0}
  }
  if(hi<0)return {error:'ไม่พบหัวตาราง "ชื่อย่อหลักทรัพย์" ตรวจว่าคัดลอกแถวหัวตารางมาด้วย'};
  const H=rows[hi].map(c=>c.replace(/\s+/g,'')),iName=H.findIndex(c=>c.includes('ชื่อย่อหลักทรัพย์')),iType=H.findIndex(c=>c.includes('ประเภทหลักทรัพย์'));
  if(iType<0)return {error:'ไม่พบคอลัมน์ "ประเภทหลักทรัพย์" ในหัวตาราง ต้องมีคอลัมน์นี้เพื่อแยกกองทุนออกจากหุ้น ถ้าคัดลอกจาก Excel บน iPhone ตารางมักไม่คั่นเป็นคอลัมน์ ให้นำเข้าบนคอมแล้วใช้ "ย้ายข้อมูลข้ามเครื่อง" ใน "ประวัติข้อมูล" หรือใช้ปุ่ม "กรอกเอง"'};
  const FUND=new Set(['07','14','17','18','20']);
  const cols=[];
  H.forEach((h,i)=>{
    if(!/^จำนวนเงินปันผล/.test(h)&&!/^จำนวน/.test(h))return;
    let kind,rate=0;
    const m=h.match(/เสียภาษีร้อยละ\s*([\d.]+)/);
    if(!/^จำนวนเงินปันผล/.test(h))kind='other';
    else if(m){rate=parseFloat(m[1]);kind=rate>50?'unknown':'rate'}
    else if(/ไม่ได้รับเครดิต|ไม่ได้รับเครติต|ยกเว้นภาษี|BOI|ส่วนแบ่ง|กำไร|ปันผลอื่น/.test(h))kind='zero';
    else if(/อัตราอื่น/.test(h))kind='unknown';
    else kind='other';
    cols.push({i,kind,rate,h,tax:/^ภาษีของ/.test(H[i+1]||'')?i+1:-1,txt:(/อัตราอื่น/.test(h)&&/^ข้อความ/.test(H[i+2]||''))?i+2:-1});
  });
  const num=x=>{const v=parseFloat(String(x||'').replace(/,/g,''));return isFinite(v)?v:0};
  const div=new Map(),fund=new Map(),skipped=[];let fileWht=0,n=0;
  for(const r of rows.slice(hi+1)){
    if((r[0]||'').startsWith('หมายเหตุ'))break;
    const name=(r[iName]||'').trim(),type=(r[iType]||'').trim();
    if(!name||!/^\d{1,2}$/.test(type))continue;
    if(!cols.some(c=>String(r[c.i]||'').trim()!==''))continue;
    n++;
    const isFund=FUND.has(type.padStart(2,'0'));
    for(const c of cols){
      const a=num(r[c.i]);if(!a)continue;
      let kind=c.kind,rate=c.rate;
      /* คอลัมน์ "อัตราอื่นๆ" มีข้อความกำกับ เช่น "ร้อยละ 5" ใช้เป็นอัตราเครดิตได้ ถ้าไม่มีข้อความจะข้ามและแจ้ง */
      if(kind==='unknown'&&c.txt>=0){const m2=String(r[c.txt]||'').match(/ร้อยละ\s*([\d.]+)/);if(m2&&parseFloat(m2[1])>0&&parseFloat(m2[1])<=50){kind='rate';rate=parseFloat(m2[1])}}
      if(kind==='unknown'||kind==='other'){skipped.push({n:name,col:c.h,amt:a});continue}
      if(c.tax>=0)fileWht+=num(r[c.tax]);
      if(isFund){fund.set(name,(fund.get(name)||0)+a)}
      else{const k=name+'|'+(kind==='rate'?rate:0);const o=div.get(k)||{n:name,rate:kind==='rate'?rate:0,amt:0};o.amt+=a;div.set(k,o)}
    }
  }
  const r2=x=>(x<0?-1:1)*Math.round(Number((Math.abs(x)*100).toPrecision(12)))/100+0;
  return {n,div:[...div.values()].map(o=>({n:o.n,rate:o.rate,amt:r2(o.amt)})),
    fund:[...fund].map(([k,v])=>({n:k,amt:r2(v)})),skipped,fileWht:r2(fileWht)};
}
/*IMPORT-END*/
if(typeof module!=='undefined'){module.exports={calc,prog,parseTSD,ITEMS,r2};}
