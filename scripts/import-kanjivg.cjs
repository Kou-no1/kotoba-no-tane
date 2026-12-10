"use strict";
const fs=require("node:fs"),path=require("node:path");
function parseKanjiSVG(xml,kanji,grade){
 const hex=kanji.codePointAt(0).toString(16).padStart(5,"0"),start=xml.indexOf("<svg");
 if(start<0||/<!ENTITY/i.test(xml)||xml.length>250000)throw Error("Invalid XML "+kanji);
 const svg=xml.slice(start);
 const attr=(tag,key)=>tag.match(new RegExp("(?:^|\\s)"+key+'="([^"]*)"'))?.[1]??"";
 const root=svg.match(/^<svg\b[^>]*>/)?.[0]??"";
 if(attr(root,"viewBox")!=="0 0 109 109")throw Error("Unexpected viewBox "+kanji);
 const groups=[...svg.matchAll(/<g\b[^>]*>/g)].map(x=>x[0]);
 const main=groups.find(g=>attr(g,"id")==="kvg:"+hex);
 if(!main||attr(main,"kvg:element")!==kanji)throw Error("Wrong character "+kanji);
 const strokes=[];
 for(const match of svg.matchAll(/<path\b[^>]*>/g)){
  const tag=match[0],n=strokes.length+1,d=attr(tag,"d"),kind=attr(tag,"kvg:type");
  if(attr(tag,"id")!=="kvg:"+hex+"-s"+n||!/^[Mm]\s*[-+.\d]/.test(d)||!/^[MmLlHhVvCcSsQqTtAaZz0-9+\-.,eE\s]+$/.test(d)||d.length>3000)throw Error("Unexpected stroke "+kanji+" "+n);
  strokes.push({d,kind});
 }
 if(strokes.length<1||strokes.length>40)throw Error("Bad stroke count "+kanji);
 const radicals=[];
 for(const g of groups){
  const kind=attr(g,"kvg:radical"),element=attr(g,"kvg:element"),original=attr(g,"kvg:original");
  if(kind&&element&&!radicals.some(x=>x.element===element&&x.kind===kind&&x.original===original))radicals.push({element,kind,original});
 }
 return {grade,sourceFile:hex+".svg",strokeCount:strokes.length,strokes,radicals};
}
const source={
  "name": "KanjiVG",
  "version": "r20250816",
  "author": "Ulrich Apel and contributors",
  "homepage": "https://kanjivg.tagaini.net/",
  "license": "CC BY-SA 3.0",
  "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0/",
  "repository": "https://github.com/KanjiVG/kanjivg/tree/r20250816/kanji",
  "archive": "https://github.com/KanjiVG/kanjivg/releases/download/r20250816/kanjivg-20250816-main.zip",
  "archiveSha256": "69a2944ec1183086fdee5ba9c1f48bc306b867480a95b2f337f3203bf50689a3",
  "changes": "SVGから筆順パス・画数・部首情報を抽出し、表示用に再構成。"
};
function loadGrades(file){
 const match=fs.readFileSync(file,"utf8").match(/const GRADES=(\[[^\n]*\]);/);
 if(!match)throw Error("GRADES not found");
 const rows=JSON.parse(match[1]);
 if(rows.map(x=>Array.from(x).length).join(",")!=="80,160,200,202,193,191"||new Set(Array.from(rows.join(""))).size!==1026)throw Error("Invalid curriculum");
 return rows;
}
function makeDataset(dir,gradeFile,partial=false){
 const paths=new Map();
 function walk(root){
  for(const entry of fs.readdirSync(root,{withFileTypes:true})){
   const p=path.join(root,entry.name);
   if(entry.isSymbolicLink())continue;
   if(entry.isDirectory())walk(p);
   else if(entry.isFile()&&/^[0-9a-f]{5}\.svg$/.test(entry.name)){
    if(paths.has(entry.name))throw Error("Duplicate source file "+entry.name);
    paths.set(entry.name,p);
   }
  }
 }
 walk(dir);
 const grades=loadGrades(gradeFile),characters={};
 for(let i=0;i<grades.length;i++)for(const k of grades[i]){
  const name=k.codePointAt(0).toString(16).padStart(5,"0")+".svg",file=paths.get(name);
  if(!file){if(partial)continue;throw Error("Missing source: "+k+" "+name);}
  characters[k]=parseKanjiSVG(fs.readFileSync(file,"utf8"),k,i+1);
 }
 const count=Object.keys(characters).length;
 if(!count||(!partial&&count!==1026))throw Error("Incomplete dataset "+count);
 return {schemaVersion:1,source,complete:count===1026,expectedCount:1026,characters};
}
if(require.main===module){
 const [dir,output,flag]=process.argv.slice(2);
 if(!dir||!output||flag&&flag!=="--partial")throw Error("Usage: node scripts/import-kanjivg.cjs SOURCE_DIR OUTPUT_JSON [--partial]");
 const data=makeDataset(dir,path.resolve(__dirname,"../kotoba-core.js"),flag==="--partial");
 fs.mkdirSync(path.dirname(output),{recursive:true});
 fs.writeFileSync(output,JSON.stringify(data,null,2)+"\n");
 console.log("KanjiVG",data.source.version,Object.keys(data.characters).length+"/"+data.expectedCount,"characters");
}
module.exports={parseKanjiSVG,makeDataset,loadGrades};
