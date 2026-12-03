(function(global){
 'use strict';
 // Targets use coordinates in the original photo, so resizing, letterboxing and
 // switching the slide layout do not silently move a pointer to a different part.
 function imageBox(slot,photo){
  const scale=photo.fit==='cover'?Math.max(slot.w/photo.width,slot.h/photo.height):Math.min(slot.w/photo.width,slot.h/photo.height);
  const w=photo.width*scale,h=photo.height*scale;
  return{x:slot.x+(slot.w-w)/2,y:slot.y+(slot.h-h)/2,w,h};
 }
 function toImage(slot,photo,point){const b=imageBox(slot,photo),x=(point.x-b.x)/b.w,y=(point.y-b.y)/b.h;return x>=0&&x<=1&&y>=0&&y<=1?{x,y}:null;}
 function toSlide(slot,photo,point){const b=imageBox(slot,photo),x=b.x+point.x*b.w,y=b.y+point.y*b.h;return x>=slot.x-.01&&x<=slot.x+slot.w+.01&&y>=slot.y-.01&&y<=slot.y+slot.h+.01?{x,y}:null;}
 function labelBox(deck,index,main,side){
  const cy=side.y+side.h/2;
  const candidates=deck.slides[index].shapes.filter(s=>s.isText&&s.w<deck.w*.13&&s.y>deck.h*.08&&s.y<deck.h*.85&&Math.abs(s.y+s.h/2-cy)<deck.h*.065&&Math.min(Math.abs(s.x+s.w/2-side.x),Math.abs(s.x+s.w/2-side.x-side.w))<deck.w*.09);
  candidates.sort((a,b)=>Math.abs(a.y+a.h/2-cy)-Math.abs(b.y+b.h/2-cy)||Math.abs(a.x+a.w/2-side.x)-Math.abs(b.x+b.w/2-side.x));
  if(candidates[0]){const s=candidates[0];return{x:s.x,y:s.y,w:s.w,h:s.h};}
  const w=deck.w*.073,h=deck.h*.052,center=side.x+side.w/2<main.x+main.w/2?side.x+side.w:side.x;
  return{x:Math.max(0,Math.min(deck.w-w,center-w/2)),y:Math.max(0,Math.min(deck.h-h,cy-h/2)),w,h};
 }
 function validate(items,photos){
  if(items===undefined)return[];
  if(!Array.isArray(items)||items.length>2000)throw Error('Ongeldige detailverwijzingen.');
  const ids=new Set(photos.map(p=>p.id)),seen=new Set();
  for(const a of items){
   if(!a||!ids.has(a.mainId)||!ids.has(a.detailId)||a.mainId===a.detailId||!Array.isArray(a.points)||a.points.length>50||a.quantity!==null&&(!Number.isInteger(a.quantity)||a.quantity<1||a.quantity>999))throw Error('Ongeldige detailverwijzing in projectbestand.');
   const key=JSON.stringify([a.mainId,a.detailId]);if(seen.has(key))throw Error('Dubbele detailverwijzing in projectbestand.');seen.add(key);
   for(const p of a.points)if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)throw Error('Een detailpijl staat buiten de foto.');
  }
  return items;
 }
 function forJob(job,deck,photos,items){
  if(job.kind!=='step'||!items?.length)return[];
  const slots=global.PhotoEngine.pictureRoles(deck,job.index,job.kind),main=photos.find(p=>p.id===job.photos[0]);if(!main||!slots[0])return[];
  const out=[];
  for(let i=1;i<job.photos.length;i++){
   const detailId=job.photos[i],a=items.find(a=>a.mainId===main.id&&a.detailId===detailId),side=slots[i]?.shape;
   if(!a||!side||!a.points.length&&a.quantity===null)continue;
   const label=labelBox(deck,job.index,slots[0].shape,side),arrows=[];
   a.points.forEach((point,pointIndex)=>{const target=toSlide(slots[0].shape,main,point);if(target)arrows.push({x1:label.x+label.w/2,y1:label.y+label.h/2,x2:target.x,y2:target.y,pointIndex});});
   out.push({mainId:main.id,detailId,label,arrows,quantity:a.quantity??a.points.length,hidden:a.points.length-arrows.length,source:a.source});
  }
  return out;
 }
 const api={imageBox,toImage,toSlide,labelBox,validate,forJob};
 if(typeof module!=='undefined')module.exports=api;else global.DetailAnnotations=api;
})(typeof window!=='undefined'?window:globalThis);
