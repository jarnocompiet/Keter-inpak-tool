(function(global){
'use strict';
const ROLES=['product','process','detail','material','label','packaged','unknown'];
const collator=new Intl.Collator('nl',{numeric:true,sensitivity:'base'});
const roleNames={product:'Product / voorblad',process:'Procesfoto',detail:'Detailfoto',material:'Materiaal',label:'Label / symbool',packaged:'Verpakt eindresultaat',unknown:'Nog beoordelen'};
function sortPhotos(photos){return [...photos].sort((a,b)=>collator.compare(a.name,b.name)||a.order-b.order);}
function baseline(photos,id){return sortPhotos(photos)[0]?.id===id?'product':'process';}
function effective(photos,p){if(p.manualRole)return p.manualRole;if(p.ai&&p.ai.confidence>=.75)return p.ai.role;return baseline(photos,p.id);}
function defaultLayout(d,p,count){
 const candidates=d.slides.map((s,i)=>({i,p:s.shapes.filter(x=>x.isPic)})).filter(x=>x.i>=2&&x.i!==d.slides.length-1);
 if(!candidates.length)return Math.min(2,d.slides.length-1);
 const ratio=p.width/p.height;
 return candidates.map(c=>{const main=[...c.p].sort((a,b)=>b.w*b.h-a.w*a.h)[0];if(!main)return{...c,score:-100};const mr=main.w/main.h;let score=3-Math.abs(Math.log(mr/ratio));if(c.p.length>=count+1)score+=2;else score-=5;if(count===0&&c.p.length>2)score-=.15*c.p.length;return{...c,score};}).sort((a,b)=>b.score-a.score||a.i-b.i)[0].i;
}
function pictureRoles(d,index,kind){
 const ps=d.slides[index].shapes.filter(x=>x.isPic);if(kind==='materials')return ps.sort((a,b)=>Math.round(a.y/(d.h*.08))-Math.round(b.y/(d.h*.08))||a.x-b.x).map((s,i)=>({shape:s,role:'material'+i}));
 const sorted=[...ps].sort((a,b)=>b.w*b.h-a.w*a.h);return sorted.map((shape,i)=>({shape,role:i===0?'main':'side'+i}));
}
function plan(photos,d){
 const all=sortPhotos(photos),roles=new Map(all.map(p=>[p.id,effective(all,p)]));let cover=all.find(p=>roles.get(p.id)==='product');
 // If no product image was recognized, keep a visibly empty cover instead of stealing a process image.
 const used=new Set(),jobs=[];jobs.push({key:'cover',kind:'cover',index:0,photos:cover?[cover.id]:[]});if(cover)used.add(cover.id);
 const mats=all.filter(p=>['material','label'].includes(roles.get(p.id)));
 if(mats.length){const slots=pictureRoles(d,1,'materials').length||8;for(let i=0;i<mats.length;i+=slots){const group=mats.slice(i,i+slots);jobs.push({key:'materials-'+i,kind:'materials',index:1,photos:group.map(p=>p.id)});group.forEach(p=>used.add(p.id));}}
 const mains=all.filter(p=>!used.has(p.id)&&roles.get(p.id)!=='detail');
 const details=all.filter(p=>roles.get(p.id)==='detail');
 const assigned=new Map(mains.map(p=>[p.id,[]]));
 for(const detail of details){let parent=mains.find(p=>p.id===(detail.relatedTo||detail.ai?.relatedTo));if(!parent){const pos=all.findIndex(p=>p.id===detail.id);parent=[...mains].reverse().find(p=>all.findIndex(x=>x.id===p.id)<pos)||mains[0];}if(parent)assigned.get(parent.id).push(detail);else mains.push(detail),assigned.set(detail.id,[]);}
 for(const p of sortPhotos(mains)){
  const extra=assigned.get(p.id)||[];const refs=mats.filter(m=>(m.relatedTo||m.ai?.relatedTo)===p.id);const side=[...extra,...refs];
  const index=Number.isInteger(p.layout)?p.layout:defaultLayout(d,p,side.length);const slots=pictureRoles(d,index,'step');const cap=Math.max(0,slots.length-1);
  jobs.push({key:p.id,kind:'step',index,photos:[p.id,...side.slice(0,cap).map(s=>s.id)]});used.add(p.id);side.slice(0,cap).forEach(s=>used.add(s.id));
  for(const overflow of extra.slice(cap)){const layout=defaultLayout(d,overflow,0);jobs.push({key:overflow.id,kind:'step',index:layout,photos:[overflow.id]});used.add(overflow.id);}
 }
 // Extra product images remain in numeric order as individual process slides.
 for(const p of all)if(!used.has(p.id)){jobs.push({key:p.id,kind:'step',index:defaultLayout(d,p,0),photos:[p.id]});used.add(p.id);}
 return jobs;
}
function validateAnalysis(value,photos){
 if(!value||!Array.isArray(value.photos)||value.photos.length!==photos.length)throw Error('De beeldanalyse bevat niet voor elke foto een resultaat.');
 const ids=new Set(photos.map(p=>p.id)),seen=new Set();return value.photos.map(a=>{if(!a||!ids.has(a.id)||seen.has(a.id)||!ROLES.includes(a.role)||typeof a.confidence!=='number'||!Number.isFinite(a.confidence)||a.confidence<0||a.confidence>1||typeof a.reason!=='string')throw Error('De beeldanalyse bevat ongeldige fotogegevens.');seen.add(a.id);if(a.relatedTo!==null&&a.relatedTo!==''&&(!ids.has(a.relatedTo)||a.relatedTo===a.id))throw Error('De beeldanalyse verwijst naar een onbekende foto.');const targets=a.targets??[],locationConfidence=a.locationConfidence??0,quantity=a.quantity??null;if(!Array.isArray(targets)||targets.length>50||targets.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)||!Number.isFinite(locationConfidence)||locationConfidence<0||locationConfidence>1||quantity!==null&&(!Number.isInteger(quantity)||quantity<1||quantity>999))throw Error('De beeldanalyse bevat ongeldige detailposities of aantallen.');return{id:a.id,role:a.role,confidence:a.confidence,reason:a.reason.slice(0,500),relatedTo:a.relatedTo||null,targets:targets.map(p=>({x:p.x,y:p.y})),locationConfidence,quantity};});
}
function duplicateNumbers(photos){const counts=new Map();for(const p of photos){const n=p.name.match(/(?:foto|photo|image)?\s*(\d+)/i)?.[1];if(n)counts.set(Number(n),(counts.get(Number(n))||0)+1);}return [...counts].filter(([n,c])=>c>1).map(([n])=>n);}
function preserveReferencePhoto(job,model,photo,template){return !!(template.referenceId&&model.imagePath&&photo.fit==='original'&&photo.referenceSlide===job.index&&photo.referenceShapeId===model.id);}
const api={ROLES,roleNames,sortPhotos,baseline,effective,defaultLayout,pictureRoles,plan,validateAnalysis,duplicateNumbers,preserveReferencePhoto};if(typeof module!=='undefined')module.exports=api;else global.PhotoEngine=api;
})(typeof window!=='undefined'?window:globalThis);
