import assert from 'node:assert/strict';
import { tax, quote, schedules } from './src/finance.ts';
import { steps } from './src/guides.ts';
import regions from '../api/app/regions.json' with {type:'json'};
assert.deepEqual(Object.keys(steps).sort(),Object.keys(regions).sort());
assert.equal(tax('IN',1200000),0);
assert.equal(tax('IN',1210000),10400);
assert.equal(tax('IN',2500000),343200);
assert.equal(tax('IN',5000001),null);
assert.equal(tax('DE',12348),0);
assert.equal(tax('DE',100000),30864);
assert.equal(tax('AU',45000),4020);
assert.equal(tax('US',50400),5800);
assert.equal(tax('IE',50000),11200);
assert.equal(tax('FR',30000),2103.99);
assert.equal(tax('PL',120000),10800);
assert.equal(tax('ES',1000),95);
assert.deepEqual(Object.keys(schedules).sort(),Object.keys(regions).sort());
assert.equal(tax('XX',1000,10),100);
for(const [code,s] of Object.entries(schedules)){
  for(const [edge] of s.bands??[[17799],[69878],[277825]]){
    assert.ok(tax(code,edge+1)>=tax(code,edge));
  }
}
const q=quote(1000,90,88,5,1,100);
assert.equal(q.received,86580);
assert.equal(q.fee,15);
assert.ok(Math.abs(q.cost-38)<0.00001);
assert.equal(quote(100,1,1,101,0,0),null);
assert.equal(quote(100,0,1,0,0,0),null);


assert.equal(tax('SE',643000),0);
assert.equal(tax('IT',50000),13700);
assert.equal(tax('HR',70000),15000);
assert.equal(tax('AT',13539),0);
assert.equal(tax('CY',72000),13500);
assert.equal(tax('MT',60000),11600);
assert.equal(tax('GR',60000),16700);
console.log('Finance and guide checks passed');
