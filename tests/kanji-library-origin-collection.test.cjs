"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),O=require("../kanji-study-origins.js");
const {gradeMap}=vm.runInNewContext(fs.readFileSync(path.join(root,"kotoba-core.js"),"utf8")+"\n({gradeMap})");
const first=JSON.parse(fs.readFileSync(path.join(root,"data/origins/catalogue.json"),"utf8")),second=JSON.parse(fs.readFileSync(path.join(root,"data/origins/collection-02.json"),"utf8"));
assert.equal(O.validate(first,gradeMap),first);assert.equal(O.validateSecond(second,gradeMap),second);
assert.equal(second.entries.map(r=>r.kanji).join(""),"木水人目口");
assert.equal(new Set([...first.entries,...second.entries].map(r=>r.kanji)).size,10);
assert.equal(new Set([...first.entries,...second.entries].map(r=>r.id)).size,10);
assert.equal(O.find(second,"木").asset.author,"Yug");assert.equal(O.find(second,"海"),null);
const bad=fn=>{const copy=structuredClone(second);fn(copy);assert.throws(()=>O.validateSecond(copy,gradeMap));};
bad(d=>d.entries.pop());bad(d=>d.entries[0].id="sun");bad(d=>d.entries[0].grade=2);
bad(d=>d.entries[0].asset.author="Wargaz");bad(d=>d.entries[0].asset.page="javascript:alert(1)");
bad(d=>d.entries[0].asset.url="https://other.example/wood.svg");bad(d=>d.entries[1].source="https://example.com/");
bad(d=>d.entries[0].asset.revision="not a date");bad(d=>d.entries[0].asset.sha1="not-a-digest");
bad(d=>d.status="published");
console.log(JSON.stringify({first:5,second:5,totalExplanations:10,completeImages:5,sourceValidation:"passed"}));

const sets=[{pack:"01",data:first},{pack:"02",data:second}];
for(let seed=1;seed<=100;seed++){
 let n=seed;const rng=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 const questions=O.makeQuizQuestions(sets,rng);assert.equal(questions.length,10);assert.equal(new Set(questions.map(q=>q.entry.kanji)).size,10);
 for(const q of questions){assert.ok(sets.find(s=>s.pack===q.pack).data.entries.includes(q.entry));assert.equal(q.choices.length,5);assert.equal(new Set(q.choices.map(r=>r.kanji)).size,5);assert.ok(q.choices.includes(q.entry));}
 assert.equal(O.makeQuizQuestions([sets[0]],rng).length,5);
}
assert.throws(()=>O.makeQuizQuestions([sets[0],sets[0]]));
console.log("Mixed quiz: 100 deterministic shuffles, 10 unique questions, exact source pack and five unique options.");

const signs=O.signExamples(gradeMap);assert.equal(signs.map(r=>r.kanji).join(""),"一二三上下本末");assert.deepEqual(signs.map(r=>r.value),[1,2,3,"above","below","root","tip"]);assert.deepEqual(signs.map(r=>r.kind),["count","count","count","position","position","tree","tree"]);assert.deepEqual(signs.map(r=>r.grade||1),[1,1,1,1,1,1,4]);assert.ok(signs.every(r=>Object.isFrozen(r)&&r.label&&r.explanation));assert.throws(()=>O.signExamples(new Map()));console.log("Seven conceptual sign models: grade, unique meanings and type validated.");

const compounds=O.compoundExamples(gradeMap);assert.equal(compounds.map(r=>r.kanji).join(""),"林森休岩畑男明鳴品信好意");assert.deepEqual(compounds.map(r=>r.grade),[1,1,1,2,3,1,2,2,3,4,4,3]);assert.deepEqual(compounds.map(r=>r.parts.join("")),["木木","木木木","亻木","山石","火田","田力","日月","口鳥","口口口","亻言","女子","音心"]);assert.ok(compounds.every(r=>Object.isFrozen(r)&&Object.isFrozen(r.parts)&&r.source.startsWith("https://www.kanjipedia.jp/kanji/")));assert.throws(()=>O.compoundExamples(new Map()));for(const r of compounds){let placed=[];for(const part of r.parts){assert.equal(O.addCompoundPart(r,placed,"※"),null);const after=O.addCompoundPart(r,placed,part);assert.equal(after.length,placed.length+1);placed=after;}assert.deepEqual(placed,r.parts);assert.equal(O.addCompoundPart(r,placed,"木"),null);assert.equal(O.addCompoundPart(r,["※"],r.parts[1]),null);const opts=O.compoundOptions(r,()=>0.4);assert.equal(opts.length,6);assert.equal(new Set(opts).size,6);assert.ok(r.parts.every(p=>opts.includes(p)));}console.log("Twelve component builders: grade, arrangement, correct next part, rejection and no overflow validated.");

const phonetics=O.phoneticExamples(gradeMap);assert.equal(phonetics.map(r=>r.kanji).join(""),"町晴語清銅精情時詩待持校洋油宙");assert.deepEqual(phonetics.map(r=>r.grade),[1,2,2,4,5,5,5,2,3,3,3,1,3,3,6]);assert.deepEqual(phonetics.map(r=>r.meaning+r.sound),["田丁","日青","言吾","氵青","金同","米青","忄青","日寺","言寺","彳寺","扌寺","木交","氵羊","氵由","宀由"]);assert.deepEqual(phonetics.map(r=>r.reading),["チョウ","セイ","ゴ","セイ","ドウ","セイ","ジョウ","ジ","シ","タイ","ジ","コウ","ヨウ","ユ","チュウ"]);const joyo=JSON.parse(fs.readFileSync(path.join(root,"data/joyo/readings.json"),"utf8"));for(const r of phonetics){assert.equal(joyo.characters[r.kanji].grade,r.grade);assert.ok(joyo.characters[r.kanji].on.includes(r.reading));}assert.deepEqual(O.phoneticFamilies(phonetics).map(g=>[g.sound,g.entries.map(r=>r.kanji).join("")]),[["青","晴清精情"],["寺","時詩待持"],["由","油宙"]]);assert.ok(phonetics.every(r=>Object.isFrozen(r)&&r.source.startsWith("https://www.kanjipedia.jp/kanji/")));assert.throws(()=>O.phoneticExamples(new Map()));for(let seed=1;seed<=100;seed++){let n=seed;const rng=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);for(const r of phonetics){const choices=O.phoneticOptions(r,rng);assert.equal(choices.length,4);assert.equal(new Set(choices).size,4);assert.ok(choices.includes(r.meaning)&&choices.includes(r.sound));assert.ok(O.matchesPhoneticRole(r,"meaning",r.meaning));assert.ok(O.matchesPhoneticRole(r,"sound",r.sound));assert.equal(O.matchesPhoneticRole(r,"meaning",r.sound),false);assert.equal(O.matchesPhoneticRole(r,"sound",r.meaning),false);assert.equal(O.matchesPhoneticRole(r,"done",r.sound),false);}}console.log("Fifteen phonetic models: grades, roles, official readings, three sound families and 1500 four-choice combinations validated.");

const masterRows=O.masterExamples(first,second,gradeMap);assert.equal(masterRows.length,44);assert.equal(new Set(masterRows.map(r=>r.kanji)).size,44);assert.ok(Object.isFrozen(masterRows)&&masterRows.every(Object.isFrozen));assert.deepEqual(O.MASTER_KINDS.map(k=>masterRows.filter(r=>r.kind===k.id).length),[10,7,12,15]);assert.match(masterRows.find(r=>r.kanji==="一").explanation,/象形とする見方/);for(let seed=1;seed<=100;seed++){let n=seed;const rng=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);const quick=O.masterQuestions(masterRows,"quick",rng),full=O.masterQuestions(masterRows,"full",rng);assert.equal(quick.length,8);assert.equal(new Set(quick.map(r=>r.kanji)).size,8);assert.ok(O.MASTER_KINDS.every(k=>quick.filter(r=>r.kind===k.id).length===2));assert.equal(new Set(full.map(r=>r.kanji)).size,44);}assert.deepEqual(O.masterWorksheetRows(masterRows).map(r=>r.kanji),["山","二","林","語","上","木","銅","岩"]);assert.throws(()=>O.masterWorksheetRows([]));assert.throws(()=>O.masterExamples(first,{},gradeMap));console.log("Master review: 44 unique rows, 100 balanced eight-question and full rounds, fixed worksheet and invalid catalogue rejection validated.");
