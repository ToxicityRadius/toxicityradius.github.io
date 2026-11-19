import test from 'node:test';import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{frameAt,cloudOffsetAt,DURATION_MS}from'../review/animatic/motion.js';
test('cloud batches split outward before project destinations appear',()=>{assert.equal(frameAt(0).cloudSplit,0);assert.ok(frameAt(.5).cloudSplit>50);assert.equal(frameAt(1).cloudSplit,110);assert.equal(frameAt(1).destinations,1);});
test('camera pushes in continuously while preserving its opening and resting framing',()=>{assert.equal(frameAt(-1).scale,1);assert.ok(frameAt(.1).scale>1);assert.ok(frameAt(.5).foregroundScale>frameAt(.5).scale);assert.equal(frameAt(.5).destinations,0);assert.equal(frameAt(1).phase,'Arrival');assert.equal(frameAt(1).destinations,1);assert.equal(frameAt(2).scale,frameAt(1).scale);let previous=1;for(let p=0;p<=1;p+=.01){const current=frameAt(p).scale;assert.ok(current>=previous);previous=current;}});
test('24 separate transparent cloud sprites cover the opening in two outward-moving batches',async()=>{const html=await readFile(new URL('../review/animatic/index.html',import.meta.url),'utf8'),css=await readFile(new URL('../review/animatic/style.css',import.meta.url),'utf8'),sprites=await Promise.all(Array.from({length:6},(_,i)=>readFile(new URL(`../review/animatic/clouds/soft-${String(i+1).padStart(2,'0')}.png`,import.meta.url))));for(const path of ['/projects/student-advising-portal/','/projects/formproof/','/projects/claimcheck/','href="/"'])assert.ok(html.includes(path),`missing direct route ${path}`);assert.match(html,/<nav class="destinations" aria-label="Project destinations">/);assert.match(html,/<footer hidden>/);assert.match(html,/class="cloud-batch cloud-batch-left"/);assert.match(html,/class="cloud-batch cloud-batch-right"/);const sources=[...html.matchAll(/class="cloud-sprite[^>]+src="([^"]+)/g)].map(([,src])=>src);assert.equal(sources.length,24);assert.equal(new Set(sources).size,6);assert.match(css,/\.cloud-batch\{[^}]*opacity:0[^}]*\}/);for(const sprite of sprites)assert.equal(sprite[25],6,'each cloud sprite must preserve transparency');});

test('cloud spread is deterministic, staggered, and reversible without accumulating drift',()=>{assert.equal(Math.abs(cloudOffsetAt(0,0).x),0);assert.ok(cloudOffsetAt(.4,0).x<0);assert.ok(cloudOffsetAt(.4,12).x>0);assert.notEqual(cloudOffsetAt(.12,0).x,cloudOffsetAt(.12,1).x);assert.deepEqual(cloudOffsetAt(.1,3),cloudOffsetAt(.1,3));assert.equal(Math.abs(cloudOffsetAt(-1,0).x),0);assert.deepEqual(cloudOffsetAt(2,4),cloudOffsetAt(1,4));});

test('two-second entrance reveals paint, identity, landmarks and scroll cue in order', () => {
 assert.equal(DURATION_MS, 2000);
 const at = ms => frameAt(ms / DURATION_MS);
 const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-10);
 near(at(0).cloudSplit, 0);
 near(at(650).cloudSplit, 110);
 for (const [field, start, end] of [
  ['paint', 800, 1200],
  ['identity', 1200, 1450],
  ['destinations', 1450, 1750],
  ['cue', 1750, 2000],
 ]) {
  near(at(start)[field], 0);
  const middle = at((start + end) / 2)[field];
  assert.ok(middle > 0 && middle < 1, field);
  near(at(end)[field], 1);
 }
 assert.ok(at(1000).paint > .5, 'paint eases out');
 near(at(0).scale, 1);
 near(at(2000).scale, 1.1);
 assert.deepEqual(at(2001), at(2000));
});

test('headline fades in once and stays visible through arrival without a final-frame jump',()=>{
 let previous=0;
 for(let step=0;step<=1000;step++){
  const opacity=frameAt(step/1000).intro;
  assert.ok(opacity>=previous,'headline must not fade back out');
  previous=opacity;
 }
 assert.equal(frameAt(1).intro,1);
 assert.equal(frameAt(.999).intro,frameAt(1).intro);
});
