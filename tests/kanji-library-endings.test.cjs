"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const E=require("../kanji-study-endings.js");
const data=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/kanjivg/strokes.json"),"utf8"));
const totals={stop:11,hook:10,sweep:13};
let chars=0,rows=0;
for(const [k,r] of Object.entries(data.characters)){
 const v=E.examples(k,r);
 if(v.length)chars++;
 rows+=v.length;
 assert.equal(new Set(v.map(e=>e.stroke)).size,v.length);
 for(const e of v){assert.equal(e.kanji,k);assert.ok(e.stroke>=1&&e.stroke<=r.strokeCount);assert.ok(Object.hasOwn(totals,e.kind));assert.ok(e.hint.length>0);}
}
assert.equal(chars,18);assert.equal(rows,34);
for(const [kind,n] of Object.entries(totals))assert.equal(E.byKind(data,kind).length,n);
assert.deepEqual(E.examples("木",data.characters["木"]).map(v=>[v.stroke,v.kind]),[[2,"stop"],[3,"sweep"],[4,"sweep"]]);
assert.match(E.variation("木"),/はねる書き方も認め/);
assert.equal(E.variation("人"),"");
assert.deepEqual(E.examples("海",data.characters["海"]),[]);
assert.deepEqual(E.examples("木",null),[]);
const wrong=structuredClone(data.characters["木"]);wrong.strokes[1].kind="unexpected";
assert.equal(E.examples("木",wrong).some(v=>v.stroke===2),false);
assert.deepEqual(E.byKind(null,"hook"),[]);
assert.deepEqual(E.byKind(data,"toString"),[]);
assert.deepEqual(E.examples("toString",data.characters["一"]),[]);
console.log(JSON.stringify({selectedCharacters:chars,selectedStrokes:rows,types:totals,status:"passed"}));
