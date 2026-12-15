import {createRequire} from 'module';
import assert from 'assert';
const {calc,prog}=createRequire(import.meta.url)('./calc.js');
assert.equal(prog(824314.84).tax,79862.97);
const base=()=>({year:2569,campaign:false,ded:{},don:{edu:0,gen:0},inc:{sal:{amt:0,wht:0},free:{amt:0,wht:0},int:{amt:0,wht:0,incl:false},
 div:{incl:true,rows:[]},fund:{incl:true,rows:[]},rent:{amt:0,wht:0,m:'30',act:0},prof:{amt:0,wht:0,m:'30',act:0},contr:{amt:0,wht:0,m:'60',act:0},biz:{amt:0,wht:0,m:'60',act:0}}});
let s=base();s.inc.div.rows=[{rate:20,amt:10000}];
assert.equal(calc(s).divCr,2500);
s=base();s.inc.div.rows=[[20,10000],[25,1000],[0,500]].map(([rate,amt])=>({rate,amt}));
assert.equal(calc(s).divCr,2833.33);
assert.equal(calc(base()).diff,0);
console.log('ok');
