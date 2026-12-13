"use strict";
const a=require("node:assert/strict"),{validateRecord,reviewSummary}=require("../scripts/rc-review-console.cjs");
const commit="a".repeat(40),hash="b".repeat(64);
const model={evidenceSha256:hash,evidence:{sourceCommit:commit,manualGates:[{id:"app-device",scope:"app"},{id:"music",scope:"app and books"},{id:"book-review",scope:"books"},{id:"book-approval",scope:"books"}]},visual:{sourceCommit:commit,pages:[{id:"full:reading:1",sha256:hash},{id:"trial:reading:1",sha256:hash}]}};
const blank=()=>({schemaVersion:1,sourceCommit:commit,evidenceSha256:hash,reviewOnly:true,decisions:[],visualReview:null});
const gate={id:"app-device",status:"checked",reviewer:"確認者",note:"端末で確認した記録"};
const page={id:"full:reading:1",sha256:hash,status:"checked",reviewer:"確認者",note:""};
const v=decisions=>({schemaVersion:1,sourceCommit:commit,reviewOnly:true,decisions});
a.equal(reviewSummary(model,blank()).page.pending,2);
a.equal(reviewSummary(model,{...blank(),decisions:[gate]}).groups.app.checked,1);
a.equal(reviewSummary(model,{...blank(),visualReview:v([page])}).statuses["book-review"],"pending");
const all={...blank(),decisions:[gate,{...gate,id:"music"},{...gate,id:"book-approval"}],visualReview:v([page,{...page,id:"trial:reading:1"}])};
const s=reviewSummary(model,all);a.equal(s.groups.books.checked,2);a.equal(s.appPublication,"not-approved");a.equal(s.salesPublication,"not-approved");
a.equal(reviewSummary(model,{...blank(),visualReview:v([{...page,status:"fix",note:"文字が重なる"}])}).statuses["book-review"],"fix");
for(const record of [
 {...blank(),sourceCommit:"c".repeat(40)},{...blank(),evidenceSha256:"c".repeat(64)},{...blank(),reviewOnly:false},{...blank(),approved:true},
 {...blank(),decisions:[{...gate,id:"book-review"}]},{...blank(),decisions:[gate,gate]},{...blank(),decisions:[{...gate,note:" "}]},{...blank(),decisions:[{...gate,reviewer:""}]},
 {...blank(),visualReview:v([{...page,sha256:"c".repeat(64)}])},{...blank(),visualReview:v([page,page])},{...blank(),visualReview:v([{...page,status:"fix"}])},{...blank(),visualReview:{...v([page]),sourceCommit:"c".repeat(40)}}
])a.throws(()=>validateRecord(model,record));
console.log("RC review record PASS: partial/full/fix summaries, 12 rejected records, approval remains disabled.");
