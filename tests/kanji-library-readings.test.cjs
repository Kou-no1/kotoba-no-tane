"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),C=require("../kanji-library-core.js");
const {gradeMap}=vm.runInNewContext(fs.readFileSync(path.join(root,"kotoba-core.js"),"utf8")+"\n({gradeMap})");
const data=JSON.parse(fs.readFileSync(process.argv[2]||path.join(root,"data/joyo/readings.json"),"utf8"));
assert.equal(C.validateReadings(data,gradeMap),data);
assert.deepEqual(data.characters["海"],{grade:2,on:["カイ"],kun:["うみ"]});
assert.deepEqual(data.characters["学"],{grade:1,on:["ガク"],kun:["まなぶ"]});
for(const q of ["うみ","ウミ","ｳﾐ"])assert.ok(C.readingLookup(data,q).has("海"));
assert.ok(C.readingLookup(data,"カイ","on").has("海"));
assert.ok(!C.readingLookup(data,"カイ","kun").has("海"));
assert.ok(C.readingLookup(data,"ガク").has("学"));
assert.equal(C.readingLookup(data,"かいがん").size,0);
assert.equal(C.readingLookup(data,"").size,0);
assert.equal(C.readingLookup(null,"うみ").size,0);
let on=0,kun=0;
for(const [k,g] of gradeMap){
 const r=data.characters[k];assert.equal(r.grade,g);
 for(const v of r.on){assert.ok(C.readingLookup(data,v,"on").has(k));on++;}
 for(const v of r.kun){assert.ok(C.readingLookup(data,v,"kun").has(k));kun++;}
}
for(const bad of [
 {...data,source:{...data.source,stage:"elementary"}},
 {...data,expectedCount:1025},
 {...data,characters:{...data.characters,海:{grade:2,on:["うみ"],kun:["カイ"]}}},
 {...data,characters:{...data.characters,海:{grade:1,on:["カイ"],kun:["うみ"]}}},
 {...data,characters:{...data.characters,海:{grade:2,on:["カイ","カイ"],kun:["うみ"]}}}
])assert.throws(()=>C.validateReadings(bad,gradeMap));
const missing={...data,characters:{...data.characters}};delete missing.characters["海"];
assert.throws(()=>C.validateReadings(missing,gradeMap));
console.log(JSON.stringify({characters:gradeMap.size,on,kun,status:"passed"}));
