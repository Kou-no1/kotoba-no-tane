"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto"),{verify}=require("../scripts/preview-bundle.cjs");
const src=path.resolve(process.argv[2]);
const manifest=verify(src),tmp=fs.mkdtempSync(path.join(os.tmpdir(),"kotoba-preview-"));
function rehashManifest(file){
 const manifestPath=path.join(tmp,"preview-manifest.json"),m=JSON.parse(fs.readFileSync(manifestPath)),b=fs.readFileSync(path.join(tmp,file));
 Object.assign(m.files.find(r=>r.path===file),{bytes:b.length,sha256:crypto.createHash("sha256").update(b).digest("hex")});
 fs.writeFileSync(manifestPath,JSON.stringify(m,null,2)+"\n");
}
try{
 fs.cpSync(src,tmp,{recursive:true});
 const p=path.join(tmp,"kanji-home.html"),bytes=fs.readFileSync(p);
 fs.appendFileSync(p,"<!-- changed -->");
 assert.throws(()=>verify(tmp),/byte length|SHA-256/);
 fs.writeFileSync(p,bytes);
 fs.unlinkSync(path.join(tmp,"kanji-contrast-visuals.js"));
 assert.throws(()=>verify(tmp),/missing preview files/);
 fs.copyFileSync(path.join(src,"kanji-contrast-visuals.js"),path.join(tmp,"kanji-contrast-visuals.js"));
 fs.writeFileSync(path.join(tmp,"unexpected.txt"),"not part of preview");
 assert.throws(()=>verify(tmp),/unexpected or missing preview files/);
 fs.unlinkSync(path.join(tmp,"unexpected.txt"));
 assert.equal(manifest.content.library.originHistoricalImages,16);
 assert.equal(manifest.content.library.originExplanations,16);
 const pngRel="data/origins/collection-06/images/bird.png",pngPath=path.join(tmp,pngRel),png=fs.readFileSync(pngPath),changed=Buffer.from(png);
 changed[changed.length-1]^=1;fs.writeFileSync(pngPath,changed);rehashManifest(pngRel);
 // Updating the outer ZIP manifest cannot silently replace a reviewed glyph.
 assert.throws(()=>verify(tmp),/sixth historical PNG digest mismatch: bird/);
 fs.writeFileSync(pngPath,png);rehashManifest(pngRel);
 const reportRel="data/origins/collection-06/image-report.json",reportPath=path.join(tmp,reportRel),reportBytes=fs.readFileSync(reportPath),report=JSON.parse(reportBytes);
 report[3].sourceUploader="different source";fs.writeFileSync(reportPath,JSON.stringify(report,null,2)+"\n");rehashManifest(reportRel);
 assert.throws(()=>verify(tmp),/sixth historical report digest mismatch/);
 fs.writeFileSync(reportPath,reportBytes);rehashManifest(reportRel);
 assert.equal(manifest.content.language.storySceneImages,21);
 assert.equal(manifest.content.language.illustratedStories,7);
 assert.equal(manifest.content.language.storyWorksheetStories,8);assert.equal(manifest.content.language.storyWorksheetPagesPerStory,2);
 const fishRel="data/language/story-scenes/fish-e1.webp",fishPath=path.join(tmp,fishRel),fishBytes=fs.readFileSync(fishPath);fs.copyFileSync(path.join(tmp,"data/language/story-scenes/fish-e0.webp"),fishPath);rehashManifest(fishRel);assert.throws(()=>verify(tmp),/story scene SHA-256/);fs.writeFileSync(fishPath,fishBytes);rehashManifest(fishRel);
 const storyRel="data/language/story-scenes/train-e1.webp",storyPath=path.join(tmp,storyRel),storyBytes=fs.readFileSync(storyPath);
 // Swapping a scene is forbidden even if an attacker updates the outer manifest.
 fs.copyFileSync(path.join(tmp,"data/language/story-scenes/train-e0.webp"),storyPath);rehashManifest(storyRel);
 assert.throws(()=>verify(tmp),/story scene SHA-256/);
 fs.writeFileSync(storyPath,storyBytes);rehashManifest(storyRel);
 assert.deepEqual(verify(tmp),manifest);
 console.log("Bundle tampering, missing/extra assets, and collection 06 glyph/provenance substitution rejection passed");
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
