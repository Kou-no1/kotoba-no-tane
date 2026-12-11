"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,".."),W=require("../kanji-study-writing.js");
assert.deepEqual(W.point(-2,110),[0,109]);
assert.deepEqual(W.point(18.234,4.566),[18.23,4.57]);
assert.equal(W.point(NaN,0),null);
assert.equal(W.point(0,Infinity),null);
assert.equal(W.linePath([]),"");
assert.equal(W.linePath([[0,0]]),"M0,0L0,0.01");
assert.equal(W.linePath([[109,109]]),"M109,109L109,108.99");
assert.equal(W.linePath([[0,0],[4,5],[109,109]]),"M0,0L4,5L109,109");
const data=JSON.parse(fs.readFileSync(path.join(root,"data/kanjivg/strokes.json"),"utf8"));
let checked=0;
for(const r of Object.values(data.characters)){
 assert.equal(r.strokeCount,r.strokes.length);
 for(const s of r.strokes){assert.match(s.d,/^[Mm]/);checked++;}
}
assert.equal(Object.keys(data.characters).length,1026);
assert.equal(checked,9662);
console.log(JSON.stringify({geometry:"passed",modelCharacters:1026,modelStrokes:checked}));
