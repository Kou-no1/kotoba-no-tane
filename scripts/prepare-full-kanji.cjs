"use strict";
// Verify the pinned CI artifact before replacing only the bundled stroke data.
// Run without --apply first. Input: extracted strokes.json from kanji-study-full-data.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.resolve(__dirname, "..");
const EXPECTED = "8eb2aac024ec495a3ec71ed6e87ad294c64bde3917dbdd7c9ef392dd6e627ea6";
const COUNTS = [80,160,200,202,193,191];
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const fail = msg => { throw new Error(msg); };
function main() {
  const [source, option, ...extra] = process.argv.slice(2);
  if (!source || extra.length || (option && option !== "--apply")) fail("Usage: node scripts/prepare-full-kanji.cjs PATH_TO_STROKES_JSON [--apply]");
  const bytes = fs.readFileSync(path.resolve(source));
  if (sha(bytes) !== EXPECTED) fail("Full-data SHA-256 mismatch");
  const data = JSON.parse(bytes), core = require(path.join(ROOT, "kanji-study-core.js"));
  const gradeText = fs.readFileSync(path.join(ROOT,"kotoba-core.js"),"utf8");
  const match = gradeText.match(/const GRADES=(\[[^\n]*\]);/);
  if (!match) fail("Curriculum not found");
  const rows = JSON.parse(match[1]);
  const curriculum = new Map(rows.flatMap((r,i)=>Array.from(r,k=>[k,i+1])));
  if (rows.map(r=>Array.from(r).length).join() !== COUNTS.join() || curriculum.size !== 1026) fail("Curriculum mismatch");
  core.validate(data,curriculum);
  const entries = Object.entries(data.characters);
  if (!data.complete || entries.length !== curriculum.size || [...curriculum].some(([k,g])=>data.characters[k]?.grade !== g)) fail("Incomplete or incorrect curriculum");
  const counts = COUNTS.map((_,i)=>entries.filter(([,r])=>r.grade===i+1).length);
  const strokes = entries.reduce((sum,[,r])=>sum+r.strokeCount,0);
  if (counts.join() !== COUNTS.join() || strokes !== 9662 || data.source.license !== "CC BY-SA 3.0") fail("Count or license mismatch");
  const target = path.join(ROOT,"data/kanjivg/strokes.json");
  const notice = fs.readFileSync(path.join(ROOT,"data/kanjivg/NOTICE.md"),"utf8");
  if (!notice.includes("CC BY-SA 3.0") || !notice.includes("r20250816")) fail("Missing attribution");
  const current = fs.readFileSync(target);
  let state = "already-complete";
  if (sha(current) !== EXPECTED) {
    const old = core.validate(JSON.parse(current),curriculum);
    if (old.complete || Object.keys(old.characters).length !== 12) fail("Refusing to replace unexpected existing dataset");
    state = "verified-pilot";
    if (option === "--apply") {
      const temp = target+".prepare-"+process.pid;
      fs.writeFileSync(temp,bytes,{flag:"wx"});
      try { if (sha(fs.readFileSync(temp)) !== EXPECTED) fail("Staged data mismatch"); fs.renameSync(temp,target); }
      finally { if (fs.existsSync(temp)) fs.unlinkSync(temp); }
      state = "applied";
    }
  }
  console.log(JSON.stringify({state,characters:entries.length,strokes,counts,sha256:EXPECTED},null,2));
}
try { main(); } catch (e) { console.error(e.message); process.exitCode=1; }
