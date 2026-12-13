"use strict";
const assert=require("node:assert/strict"),{whiteMargin}=require("../scripts/build-trial-books.cjs");
function ppm(color){const w=100,h=140,head=Buffer.from("P6\n"+w+" "+h+"\n255\n");const pixels=Buffer.alloc(w*h*3);for(let i=0;i<pixels.length;i+=3){pixels[i]=color[0];pixels[i+1]=color[1];pixels[i+2]=color[2];}return Buffer.concat([head,pixels]);}
assert.equal(whiteMargin(ppm([255,255,255])),true);assert.equal(whiteMargin(ppm([237,241,239])),false);assert.throws(()=>whiteMargin(Buffer.from("bad")));
console.log("Print blank margin rule PASS: white paper accepted; v0.91 gray background rejected");
