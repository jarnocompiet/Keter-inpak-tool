async function exportPhotos(project,d,photos,jobs,onprogress=()=>{}){
 const C=Core,NS=C.NS,z=await new C.Zip().load(C.unb64(project.template.data)),xml=C.xml,one=C.one,els=C.els;
 const p=xml(await z.text('ppt/presentation.xml')),pr=xml(await z.text('ppt/_rels/presentation.xml.rels')),ct=xml(await z.text('[Content_Types].xml')),list=one(p,'sldIdLst');
 if(!list)throw Error('PowerPoint heeft geen dialijst.');while(list.firstChild)list.firstChild.remove();
 els(pr,'Relationship').filter(x=>x.getAttribute('Type')?.endsWith('/slide')).forEach(x=>x.remove());
 const ids=project.product.sap.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean);
 function setText(el,value){const tb=one(el,'txBody');if(!tb)return;const d=el.ownerDocument,example=els(tb,'p')[0]?.cloneNode(true)||d.createElementNS(NS.a,'a:p'),rp=one(example,'rPr')?.cloneNode(true);for(const e of [...tb.children])if(e.localName==='p')e.remove();for(const line of String(value).split('\n')){const para=example.cloneNode(true);for(const c of [...para.children])if(!['pPr','endParaRPr'].includes(c.localName))c.remove();const r=d.createElementNS(NS.a,'a:r');if(rp)r.appendChild(rp.cloneNode(true));const t=d.createElementNS(NS.a,'a:t');t.textContent=line;r.appendChild(t);para.insertBefore(r,[...para.children].find(x=>x.localName==='endParaRPr')||null);tb.appendChild(para);}}
 const relPath=path=>path.replace(/\/([^/]+)$/,'/_rels/$1.rels');
 const make=(doc,ns,name,attrs={})=>{const el=doc.createElementNS(NS[ns],ns==='rel'||ns==='ct'?name:ns+':'+name);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));return el;};
 let image=0;
 for(let n=0;n<jobs.length;n++){
  const job=jobs[n],source=d.slides[job.index];if(!source)throw Error('Een gekozen templatedia ontbreekt.');onprogress('Dia '+(n+1)+' van '+jobs.length+' opbouwen…');
  const doc=xml(await z.text(source.path)),rp=relPath(source.path),rd=z.has(rp)?xml(await z.text(rp)):xml('<Relationships xmlns="'+NS.rel+'"/>'),tree=one(doc,'spTree');
  els(rd,'Relationship').filter(x=>/\/(notesSlide|comments|commentAuthors)$/.test(x.getAttribute('Type')||'')).forEach(x=>x.remove());
  for(const s of source.shapes){const el=[...tree.children].find(x=>one(x,'cNvPr')?.getAttribute('id')===s.id);if(!el)continue;
   if(s.isText&&(s.phType==='sldNum'||/^Slide:\s*\d+/i.test(s.text)))setText(el,'Slide: '+(n+1));
   else if(job.kind==='cover'&&s.isText&&s.y<d.h*.065&&s.w>d.w*.6)setText(el,project.product.name);
   if(job.kind==='cover'&&s.isTable){if(project.template.referenceId&&!ids.length)continue;const rows=els(el,'tr'),capacity=rows.slice(1).reduce((a,row)=>a+els(row,'tc').length,0);if(ids.length>capacity)throw Error('Te veel artikelnummers voor de voorbladtabel ('+capacity+' plaatsen).');let i=0;rows.slice(1).forEach(row=>els(row,'tc').forEach(cell=>setText(cell,ids[i++]||'')));}
  }
  const slots=PhotoEngine.pictureRoles(d,job.index,job.kind);
  for(let j=0;j<job.photos.length;j++){
   if(!job.photos[j])continue;const photo=photos.find(x=>x.id===job.photos[j]),model=slots[j]?.shape;if(!photo||!model)throw Error('Er past een foto niet in de gekozen dia.');
   const el=[...tree.children].find(x=>one(x,'cNvPr')?.getAttribute('id')===model.id);if(!el)throw Error('Een fotoveld ontbreekt.');
   // The reference example already contains every native source photograph,
   // including its exact source crop and z-order relative to the source arrows.
   if(PhotoEngine.preserveReferencePhoto(job,model,photo,project.template))continue;
   const data=await C.fitImage(photo.data,model.w/model.h,photo.fit||'contain'),file='pack_photo_'+(++image)+'.png',rid='rIdPackPhoto'+image;z.set('ppt/media/'+file,data);
   rd.documentElement.appendChild(make(rd,'rel','Relationship',{Id:rid,Type:NS.r+'/image',Target:'../media/'+file}));
   const pic=make(doc,'p','pic'),nv=make(doc,'p','nvPicPr');nv.appendChild(one(el,'cNvPr').cloneNode(true));nv.appendChild(make(doc,'p','cNvPicPr'));nv.appendChild(one(el,'nvPr')?.cloneNode(true)||make(doc,'p','nvPr'));pic.appendChild(nv);
   const bf=make(doc,'p','blipFill'),bl=make(doc,'a','blip');bl.setAttributeNS(NS.r,'r:embed',rid);bf.appendChild(bl);const stretch=make(doc,'a','stretch');stretch.appendChild(make(doc,'a','fillRect'));bf.appendChild(stretch);pic.appendChild(bf);
   const sp=one(el,'spPr')?.cloneNode(true)||make(doc,'p','spPr');[...sp.children].filter(x=>x.localName==='xfrm').forEach(x=>x.remove());const xf=make(doc,'a','xfrm');xf.appendChild(make(doc,'a','off',{x:Math.round(model.x),y:Math.round(model.y)}));xf.appendChild(make(doc,'a','ext',{cx:Math.round(model.w),cy:Math.round(model.h)}));sp.insertBefore(xf,sp.firstChild);pic.appendChild(sp);el.replaceWith(pic);
  }
  // Keep both pointers and count labels as native, editable PowerPoint objects.
  const callouts=DetailAnnotations.forJob(job,d,photos,project.annotations);
  let nextShapeId=Math.max(1,...els(doc,'cNvPr').map(x=>Number(x.getAttribute('id'))||0))+1;
  for(const callout of callouts)for(const arrow of callout.arrows){
   const line=make(doc,'p','cxnSp'),nv=make(doc,'p','nvCxnSpPr');
   nv.appendChild(make(doc,'p','cNvPr',{id:nextShapeId++,name:'Detailpijl '+callout.detailId+' '+(arrow.pointIndex+1)}));nv.appendChild(make(doc,'p','cNvCxnSpPr'));nv.appendChild(make(doc,'p','nvPr'));line.appendChild(nv);
   const sp=make(doc,'p','spPr'),xf=make(doc,'a','xfrm',{flipH:arrow.x2<arrow.x1?'1':'0',flipV:arrow.y2<arrow.y1?'1':'0'});
   xf.appendChild(make(doc,'a','off',{x:Math.round(Math.min(arrow.x1,arrow.x2)),y:Math.round(Math.min(arrow.y1,arrow.y2))}));xf.appendChild(make(doc,'a','ext',{cx:Math.max(1,Math.round(Math.abs(arrow.x2-arrow.x1))),cy:Math.max(1,Math.round(Math.abs(arrow.y2-arrow.y1)))}));sp.appendChild(xf);
   const geom=make(doc,'a','prstGeom',{prst:'line'});geom.appendChild(make(doc,'a','avLst'));sp.appendChild(geom);
   const ln=make(doc,'a','ln',{w:19050}),fill=make(doc,'a','solidFill');fill.appendChild(make(doc,'a','srgbClr',{val:'00FF00'}));ln.appendChild(fill);ln.appendChild(make(doc,'a','headEnd',{type:'none'}));ln.appendChild(make(doc,'a','tailEnd',{type:'triangle',w:'med',len:'med'}));sp.appendChild(ln);line.appendChild(sp);tree.appendChild(line);
  }
  // Labels go above the lines so each line appears to leave the red box's edge.
  for(const callout of callouts){
   const label=make(doc,'p','sp'),nv=make(doc,'p','nvSpPr');nv.appendChild(make(doc,'p','cNvPr',{id:nextShapeId++,name:'Aantal detail '+callout.detailId}));nv.appendChild(make(doc,'p','cNvSpPr'));nv.appendChild(make(doc,'p','nvPr'));label.appendChild(nv);
   const sp=make(doc,'p','spPr'),xf=make(doc,'a','xfrm');xf.appendChild(make(doc,'a','off',{x:Math.round(callout.label.x),y:Math.round(callout.label.y)}));xf.appendChild(make(doc,'a','ext',{cx:Math.round(callout.label.w),cy:Math.round(callout.label.h)}));sp.appendChild(xf);
   const geom=make(doc,'a','prstGeom',{prst:'roundRect'});geom.appendChild(make(doc,'a','avLst'));sp.appendChild(geom);const fill=make(doc,'a','solidFill');fill.appendChild(make(doc,'a','srgbClr',{val:'FFFFFF'}));sp.appendChild(fill);
   const ln=make(doc,'a','ln',{w:19050}),stroke=make(doc,'a','solidFill');stroke.appendChild(make(doc,'a','srgbClr',{val:'FF0000'}));ln.appendChild(stroke);sp.appendChild(ln);label.appendChild(sp);
   const tx=make(doc,'p','txBody');tx.appendChild(make(doc,'a','bodyPr',{anchor:'ctr',lIns:0,rIns:0,tIns:0,bIns:0,wrap:'none'}));tx.appendChild(make(doc,'a','lstStyle'));const paragraph=make(doc,'a','p');paragraph.appendChild(make(doc,'a','pPr',{algn:'ctr'}));const run=make(doc,'a','r');run.appendChild(make(doc,'a','rPr',{sz:1400,b:'1',i:'1'}));const text=make(doc,'a','t');text.textContent=callout.quantity+'x';run.appendChild(text);paragraph.appendChild(run);tx.appendChild(paragraph);label.appendChild(tx);tree.appendChild(label);
  }
  const path='ppt/slides/photos'+(n+1)+'.xml';z.set(path,C.serial(doc));z.set(relPath(path),C.serial(rd));const rel=make(pr,'rel','Relationship',{Id:'rIdPhotos'+n,Type:NS.r+'/slide',Target:'slides/photos'+(n+1)+'.xml'});pr.documentElement.appendChild(rel);
  const sid=make(p,'p','sldId',{id:256+n});sid.setAttributeNS(NS.r,'r:id','rIdPhotos'+n);list.appendChild(sid);ct.documentElement.appendChild(make(ct,'ct','Override',{PartName:'/'+path,ContentType:'application/vnd.openxmlformats-officedocument.presentationml.slide+xml'}));
 }
 if(!els(ct,'Default').some(x=>x.getAttribute('Extension')==='png'))ct.documentElement.appendChild(make(ct,'ct','Default',{Extension:'png',ContentType:'image/png'}));
 one(p,'custShowLst')?.remove();z.set('ppt/presentation.xml',C.serial(p));z.set('ppt/_rels/presentation.xml.rels',C.serial(pr));z.set('[Content_Types].xml',C.serial(ct));
 // Store the product title in the document properties without changing other metadata.
 if(z.has('docProps/core.xml')){const props=xml(await z.text('docProps/core.xml')),title=props.getElementsByTagNameNS('http://purl.org/dc/elements/1.1/','title')[0];if(title)title.textContent=project.product.name;z.set('docProps/core.xml',C.serial(props));}
 return z.save();
}
