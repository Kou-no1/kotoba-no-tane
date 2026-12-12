"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const D=require("../kotoba-play-data.js"),C=require("../kotoba-play-core.js");
const copy=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(C.validateData(),{items:22,modes:5,rules:5});

// Independent expected examples: the canonical table is not used to count.
const readings={sun:4,moon:2,mountain:2,river:2,fire:1,tree:1,water:2,person:2,eye:1,mouth:2,field:3,rain:2,fish:3,bird:2,horse:2,cow:2,stamp:3,cabbage:3,cucumber:3,train:3,cake:3,trumpet:3};
const fixed=[
 ["きゃべつ",["きゃ","べ","つ"]],["きって",["き","っ","て"]],["きゅうり",["きゅ","う","り"]],
 ["でんしゃ",["で","ん","しゃ"]],["ケーキ",["ケ","ー","キ"]],["らっぱ",["ら","っ","ぱ"]],
 ["りんご",["り","ん","ご"]],["きょう",["きょ","う"]],["おかあさん",["お","か","あ","さ","ん"]],
 ["チョコレート",["チョ","コ","レ","ー","ト"]],["ティッシュ",["ティ","ッ","シュ"]],["ｷｬﾍﾞﾂ",["キャ","ベ","ツ"]]
];
for(const [input,tokens] of fixed)assert.deepEqual(C.splitMorae(input),tokens,input);
for(const invalid of ["",null,3,"ABC","き ゃ","き\nゃ","ゃべつ","ーき","っゃ","んゃ","きゃゅ","あ".repeat(33)])assert.throws(()=>C.splitMorae(invalid),undefined,"invalid reading "+String(invalid));
for(const item of D.items){assert.equal(item.morae.length,readings[item.id],item.id);assert.equal(item.morae.join(""),item.reading);assert.equal(typeof item.homePrompt,"string");assert.ok(item.clues.length>=2);assert.ok(fs.existsSync(path.resolve(__dirname,"..",item.image.src)),item.image.src);}

let activityChecks=0;const covered=new Set(),ruleCoverage=new Set();
const modes=D.modes.map(m=>m.id),positions=["ひだり","まんなか","みぎ"];
for(let seed=0;seed<1000;seed++){
 for(const mode of modes){
  for(const level of mode==="listen"?[1,2]:[1]){
   const a=C.makeActivity(mode,seed,{level});activityChecks++;
   assert.ok(C.isValidActivity(a));assert.deepEqual(a,C.makeActivity(mode,seed,{level}),"seed reproducibility");
   assert.equal(a.primaryId,D.modes.find(m=>m.id===mode).primaryId);
   assert.ok(!a.secondaryIds.includes(a.primaryId));
   assert.ok(Object.isFrozen(a));assert.equal(new Set(a.choiceIds).size,a.choiceIds.length);
   assert.ok(a.choiceIds.every(id=>C.getItem(id)));
   if(mode==="listen"){
    assert.equal(a.choiceIds.length,3);assert.equal(a.answer.length,level);
    assert.ok(!(a.choiceIds.includes("water")&&a.choiceIds.includes("river")),"do not grade ambiguous stream labels against each other");
    assert.equal(new Set(a.answer.map(s=>s.itemId)).size,level);assert.equal(new Set(a.answer.map(s=>s.slot)).size,level);
    // Decode the spoken instruction independently, instead of reusing answer.
    const spoken=a.speech.split(" ").filter(Boolean); // spaces separate words, parse whole sentences below.
    assert.ok(spoken.length);
    const sentences=a.speech.split("。").map(s=>s.trim()).filter(Boolean);
    const reconstructed=sentences.map(sentence=>{
     const match=sentence.replace(/^つぎに、/,"").match(/^(.+)の えを、(ひだり|まんなか|みぎ)に おいてね$/);
     assert.ok(match,sentence);const item=D.items.find(i=>i.name===match[1]);assert.ok(item);
     return {itemId:item.id,slot:positions.indexOf(match[2])};
    });
    assert.deepEqual(reconstructed,a.answer);assert.equal(C.checkAnswer(a,reconstructed).correct,true);
    const wrong=reconstructed.map((s,i)=>i===0?{...s,slot:(s.slot+1)%3}:s);
    assert.equal(C.checkAnswer(a,wrong).correct,false);
    if(level===2)assert.equal(C.checkAnswer(a,reconstructed.slice().reverse()).correct,false,"instruction order matters");
    assert.equal(C.checkAnswer(a,[]).correct,false);
    assert.equal(C.checkAnswer(a,[{itemId:"unknown",slot:0}]).correct,false);
   }else if(mode==="sounds"){
    covered.add(a.targetId);assert.equal(a.answer,readings[a.targetId]);assert.equal(a.tokens.join(""),C.getItem(a.targetId).reading);
    assert.ok(a.speech.startsWith(C.getItem(a.targetId).reading+"。"));assert.equal(C.checkAnswer(a,readings[a.targetId]).correct,true);
    assert.equal(C.checkAnswer(a,a.answer+1).correct,false);assert.equal(C.checkAnswer(a,String(a.answer)).correct,false);
   }else if(mode==="group"){
    ruleCoverage.add(a.ruleId);const rule=D.rules.find(r=>r.id===a.ruleId);
    const expected=a.choiceIds.filter(id=>C.getItem(id).tags.includes(rule.tag));
    assert.equal(a.choiceIds.length,6);assert.ok(expected.length>=1&&expected.length<=3);assert.deepEqual(a.answer,expected);
    assert.equal(a.speech,rule.question);assert.equal(C.checkAnswer(a,expected.slice().reverse()).correct,true,"set order does not matter");
    assert.equal(C.checkAnswer(a,expected.slice(1)).correct,false);assert.equal(C.checkAnswer(a,[...expected,expected[0]]).correct,false,"duplicates are not an answer");
    assert.equal(C.checkAnswer(a,[...expected,a.choiceIds.find(id=>!expected.includes(id))]).correct,false);
    if(rule.id==="animals")assert.ok(!a.choiceIds.some(id=>["person","eye","mouth","cabbage","cucumber"].includes(id)),"ambiguous negative examples excluded");
    if(rule.id==="four-leg-animals"){
     assert.deepEqual(a.answer,["horse"],"only the reviewed full-body animal is used for the leg-count task");
     assert.ok(!a.choiceIds.includes("cow"),"the head-only cow image is neither a positive nor a negative leg-count example");
     assert.ok(a.explanation.includes("うま")&&!a.explanation.includes("うし"),"explanation must match the visible animal");
    }
   }else{
    assert.equal(a.answer,null);assert.equal(C.checkAnswer(a,null).correct,null,"free expression must not be scored");
    if(mode==="story"){
     const [x,y,z]=a.choiceIds;for(const order of [[x,y,z],[x,z,y],[y,x,z],[y,z,x],[z,x,y],[z,y,x]])assert.equal(C.checkAnswer(a,order).correct,null,"all story orders remain open");
     assert.equal(a.choiceIds.length,3);assert.ok(!a.choiceIds.includes("fire"));
    }
   }
  }
 }
}
assert.equal(covered.size,22,"every real vocabulary item occurs");assert.equal(ruleCoverage.size,5,"every classification criterion occurs");
const cow=C.getItem("cow");assert.ok(cow.clues.some(t=>t.includes("つの"))&&cow.clues.some(t=>t.includes("みみ")),"head-only card uses visible head features");
assert.ok(!cow.clues.some(t=>/あし|しっぽ|尾/.test(t))&&!/尾|しっぽ/.test(cow.homePrompt),"do not ask learners to inspect body parts outside the cow image");
for(const seed of [0xffffffff,0x7fffffff])assert.ok(C.isValidActivity(C.makeActivity("listen",seed,{level:2})));
for(const args of [["invalid",0],["listen",-1],["listen",0.2],["listen",0x100000000],["listen",NaN],["listen","4"]])assert.throws(()=>C.makeActivity(...args));
assert.throws(()=>C.makeActivity("listen",1,{level:3}));assert.throws(()=>C.makeActivity("listen",1,{level:1,answer:[]}));
assert.equal(C.getItem("__proto__"),null);assert.equal(C.getItem(null),null);
const sample=C.makeActivity("sounds",12),tamper=copy(sample);tamper.answer++;
assert.equal(C.isValidActivity(tamper),false);assert.throws(()=>C.checkAnswer(tamper,tamper.answer));
const tamperedSpeech=copy(sample);tamperedSpeech.speech="different";assert.equal(C.isValidActivity(tamperedSpeech),false);
const injected=copy(sample);injected.sourceUrl="https://invalid.example";assert.equal(C.isValidActivity(injected),false);

// Save/restore only the new namespace, with explicit preference and no upgrades.
const record={id:"play-sounds-12-1",mode:"sounds",seed:12,level:1,result:"correct",attempts:1,help:{hint:false,caption:false,replay:false,adultRead:false},completedAt:"2026-12-12T03:00:00.000Z"};
const progress=C.createProgress();assert.equal(progress.saveEnabled,false);assert.equal(progress.homeSelection,null);assert.equal(progress.lastActivity,null);
progress.lastActivity={mode:"sounds",seed:12,level:1};progress.homeSelection={stage:"preschool",grade:1};progress.records.push(record);
assert.equal(C.isIndependentRecord(record),true);for(const key of Object.keys(record.help)){const supported=copy(record);supported.help[key]=true;assert.equal(C.isIndependentRecord(supported),false);}
const retry=copy(record);retry.attempts=2;assert.equal(C.isIndependentRecord(retry),false);
const shared={...copy(record),id:"play-story-12-1",mode:"story",result:"shared",attempts:0};assert.equal(C.isIndependentRecord(shared),false);assert.doesNotThrow(()=>C.validateProgress({...progress,records:[shared]}));
const map=new Map([["kotoba-v1","legacy-preserved"],["kotoba-tests-v1","tests-preserved"]]),calls=[];
const storage={getItem(key){calls.push(["get",key]);return map.has(key)?map.get(key):null;},setItem(key,value){calls.push(["set",key]);map.set(key,value);},removeItem(key){calls.push(["remove",key]);map.delete(key);},clear(){throw Error("must never clear the origin");}};
assert.deepEqual(C.readProgress(storage).state,C.createProgress());assert.equal(C.writeProgress(storage,progress).ok,false);assert.equal(map.has(C.STORAGE_KEY),false);
let preference=C.setSavePreference(storage,progress,true);assert.equal(preference.ok,true);assert.equal(preference.state.saveEnabled,true);assert.equal(progress.saveEnabled,false,"do not mutate caller state");
const saved=preference.state;assert.deepEqual(C.readProgress(storage).state,saved);
const exported=C.exportProgress(saved),imported=C.importProgress(exported);assert.deepEqual(imported,saved);assert.notEqual(imported.records,saved.records,"normalized copy");
const before=calls.length;C.importProgress(exported);assert.equal(calls.length,before,"import previews must not write");
assert.equal(C.writeProgress(storage,saved).ok,true);
preference=C.setSavePreference(storage,saved,false);assert.equal(preference.ok,true);assert.deepEqual(preference.state.records,saved.records);assert.deepEqual(preference.state.lastActivity,saved.lastActivity);assert.deepEqual(preference.state.homeSelection,saved.homeSelection);assert.equal(C.readProgress(storage).state.saveEnabled,false);
assert.equal(C.writeProgress(storage,preference.state).ok,false);
assert.equal(C.clearProgress(storage).ok,true);assert.equal(map.has(C.STORAGE_KEY),false);assert.equal(map.get("kotoba-v1"),"legacy-preserved");assert.equal(map.get("kotoba-tests-v1"),"tests-preserved");assert.ok(calls.every(c=>c[1]===C.STORAGE_KEY));
const denied={getItem(){throw Error("denied");},setItem(){throw Error("denied");},removeItem(){throw Error("denied");}};
assert.ok(C.readProgress(denied).warning);assert.equal(C.readProgress(denied).state.saveEnabled,false);assert.equal(C.writeProgress(denied,saved).ok,false);assert.equal(C.clearProgress(denied).ok,false);
const deniedOff=C.setSavePreference(denied,saved,false);assert.equal(deniedOff.ok,false);assert.equal(deniedOff.state.saveEnabled,false,"off applies in memory even when storage is blocked");
map.set(C.STORAGE_KEY,"{broken");assert.ok(C.readProgress(storage).warning);assert.equal(map.get(C.STORAGE_KEY),"{broken");assert.equal(C.setSavePreference(storage,saved,true).ok,false);assert.equal(map.get(C.STORAGE_KEY),"{broken","do not overwrite unknown data");
for(const mutate of [
 p=>{p.schemaVersion=2;},p=>{p.appId="kotoba-v1";},p=>{p.saveEnabled="yes";},p=>{p.url="https://invalid.example";},
 p=>{p.lastActivity.mode="unknown";},p=>{p.lastActivity.seed=-1;},p=>{p.lastActivity.answer=[1];},p=>{p.lastActivity.level=2;},
 p=>{p.homeSelection.stage="adult";},p=>{p.homeSelection.grade=0;},p=>{p.homeSelection.url="https://invalid.example";},
 p=>{p.records[0].id="unknown";},p=>{p.records[0].result="mastered";},p=>{p.records[0].result="shared";},p=>{p.records[0].attempts=0;},p=>{p.records[0].attempts=101;},
 p=>{p.records[0].help.caption="false";},p=>{p.records[0].help.diagnosis="low";},p=>{p.records[0].completedAt="2026-02-30T00:00:00.000Z";},p=>{p.records[0].childName="private";},
 p=>{p.records=Array.from({length:101},()=>copy(record));}
]){const bad=copy(saved);mutate(bad);assert.throws(()=>C.validateProgress(bad));assert.throws(()=>C.importProgress(JSON.stringify(bad)));}
assert.throws(()=>C.importProgress(" ".repeat(C.MAX_BACKUP_BYTES+1)));assert.throws(()=>C.importProgress("あ".repeat(70000)));assert.throws(()=>C.importProgress("<script>"));
assert.throws(()=>C.importProgress('{"__proto__":{},"schemaVersion":1,"appId":"kotoba-play","saveEnabled":false,"lastActivity":null,"records":[]}'));
const oldShape=copy(saved);delete oldShape.homeSelection;assert.equal(C.validateProgress(oldShape).homeSelection,null,"compatible addition of home preference");
const max=copy(saved);max.records=Array.from({length:100},()=>copy(record));assert.equal(C.importProgress(C.exportProgress(max)).records.length,100);

// Browser globals are available without CommonJS or network APIs.
const sandbox=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(__dirname,"../kotoba-play-data.js"),"utf8"),sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,"../kotoba-play-core.js"),"utf8"),sandbox);
assert.equal(vm.runInContext('KotobaPlayCore.makeActivity("sounds",12).mode',sandbox),"sounds");
assert.equal(vm.runInContext('KotobaPlayCore.validateData().items',sandbox),22);
console.log(JSON.stringify({ok:true,activityChecks,seedsPerMode:1000,vocabulary:covered.size,classificationRules:ruleCoverage.size,moraExamples:fixed.length,saveNamespace:C.STORAGE_KEY,legacyStorage:"unchanged",freeExpression:"unscored"},null,2));
