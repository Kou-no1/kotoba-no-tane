"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),A=require("../scripts/release-audit.cjs"),T=require("../scripts/build-trial-books.cjs");
const cat=A.catalogue(path.resolve(__dirname,"..")),p=T.plans(cat.sheets);
assert.equal(p.length,3);assert.deepEqual(p.map(x=>x.fullCount),[20,13,64]);assert.equal(p.reduce((n,x)=>n+x.plan.items.length,0),6);assert.equal(p.reduce((n,x)=>n+x.plan.totalPages,0),24);
for(const {product,plan,fullCount,sample} of p){assert.equal(product.count,2);assert.ok(product.title.includes("体験版"));assert.ok(product.notes.at(-1).includes("本編"+fullCount+"種類"));assert.deepEqual(plan.items.map(s=>s.id),sample.ids);assert.deepEqual(plan.items.map(s=>s.studentPage),[4,5]);assert.deepEqual(plan.items.map(s=>s.answerPage),[7,8]);}
assert.throws(()=>T.plans(cat.sheets.filter(s=>s.id!=="story:park")));
console.log("Trial plans PASS: 3 sample books / 6 forms / 24 planned pages; exact selected worksheet IDs");
