import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {inflateRawSync} from 'node:zlib';

const project=JSON.parse(await readFile('src/dante-example.json','utf8'));
const scope={module:{exports:{}},Intl};scope.globalThis=scope;
vm.runInNewContext(await readFile('src/photo-engine.js','utf8'),scope);
const E=scope.module.exports;
assert.equal(project.product.name,'Dante lowback 24st chep pallet');
assert.equal(project.manualJobs.length,11);
assert.equal(project.photos.length,43);
assert.equal(project.template.referenceBackgrounds.length,11);
assert.equal(project.annotations.length,0);
assert.equal(project.example.connectorCount,21);
assert.equal(project.example.counts.length,20);
assert.deepEqual(project.manualJobs.map(j=>j.photos.filter(Boolean).length),[1,8,5,3,3,5,5,2,6,2,3]);
const placed=project.manualJobs.flatMap(j=>j.photos).filter(Boolean);
assert.equal(new Set(placed).size,43);
assert.deepEqual([...placed].sort(),project.photos.map(p=>p.id).sort());

const C=createRequire(import.meta.url)('../core.cjs');
const bytes=Buffer.from(project.template.data,'base64');
assert.deepEqual(bytes,await readFile('src/dante-example.pptx'));
const zip=await new C.Zip().load(bytes);
const xml=path=>{const e=zip.files.get(path);return Buffer.from(e.method===8?inflateRawSync(e.compressed):e.compressed).toString();};
let pictures=0,connectors=0;
for(const job of project.manualJobs){
  const slide=xml(`ppt/slides/slide${job.index+1}.xml`);
  pictures+=(slide.match(/<p:pic>/g)||[]).length;
  connectors+=(slide.match(/<p:cxnSp>/g)||[]).length;
  for(const id of job.photos.filter(Boolean)){
    const photo=project.photos.find(p=>p.id===id);
    assert(slide.includes(`id="${photo.referenceShapeId}"`));
    const shape={id:photo.referenceShapeId,imagePath:'ppt/media/source.jpg'};
    assert(E.preserveReferencePhoto(job,shape,photo,project.template));
    assert(!E.preserveReferencePhoto(job,shape,{...photo,fit:'cover'},project.template));
    assert(!E.preserveReferencePhoto({...job,index:99},shape,photo,project.template));
    assert(!E.preserveReferencePhoto(job,{...shape,id:'missing'},photo,project.template));
    assert(!E.preserveReferencePhoto(job,shape,photo,{}));
  }
}
assert.equal(pictures,43);assert.equal(connectors,21);
const {default:worker}=await import('../worker/index.js');
const response=await worker.fetch(new Request('https://example.test/examples/dante.json'),{});
assert.equal(response.status,200);
assert.equal(response.headers.get('Content-Type'),'application/json; charset=utf-8');
assert.deepEqual(await response.json(),project);
const head=await worker.fetch(new Request('https://example.test/examples/dante.json',{method:'HEAD'}),{});
assert.equal(head.status,200);assert.equal(await head.text(),'');
console.log('PASS: complete 11-slide Dante example, all 43 picture instances, 21 native connectors, 20 count labels, exact reference preservation and download data route.');
