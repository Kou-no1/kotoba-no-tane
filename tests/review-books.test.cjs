"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),A=require("../scripts/release-audit.cjs"),B=require("../scripts/build-review-books.cjs"),products=require("../scripts/review-book-data.cjs");
const cat=A.catalogue(path.resolve(__dirname,"..")),plans=products.map(p=>B.plan(cat.sheets,p));
assert.deepEqual(plans.map(p=>p.totalPages),[44,30,135]);assert.equal(plans.reduce((n,p)=>n+p.totalPages,0),209);
for(const [i,p] of plans.entries()){assert.equal(p.items[0].studentPage,p.studentStart);assert.equal(p.items.at(-1).studentPage,p.divider-1);assert.equal(p.items[0].answerPage,p.answerStart);assert.equal(p.items.at(-1).answerPage,p.totalPages);const html=B.frontHtml(products[i],p);assert.equal((html.match(/class="sheet"/g)||[]).length,p.frontPages+1);assert.ok(html.includes("販売未承認"));assert.ok(html.includes("解答・指導編"));assert.ok(html.includes("cover-stats"));assert.ok(html.includes("声かけの ヒント"));assert.ok(html.includes(products[i].example[0]));}
assert.throws(()=>B.plan([],products[0]));console.log("Review book plan PASS: 3 volumes / 97 forms / 209 planned pages; separated student and answer sections");
