module.exports=(function packagingCore(){
  const NS={p:"http://schemas.openxmlformats.org/presentationml/2006/main",a:"http://schemas.openxmlformats.org/drawingml/2006/main",r:"http://schemas.openxmlformats.org/officeDocument/2006/relationships",rel:"http://schemas.openxmlformats.org/package/2006/relationships",ct:"http://schemas.openxmlformats.org/package/2006/content-types"};
  const bytes=s=>new TextEncoder().encode(s), str=b=>new TextDecoder().decode(b);
  function crc32(data){let c=0xffffffff;for(const b of data){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return(c^0xffffffff)>>>0;}
  function b64(b){let s="";for(let i=0;i<b.length;i+=16384)s+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(s);}
  function unb64(s){return Uint8Array.from(atob(s),x=>x.charCodeAt(0));}
  function xml(s){const d=new DOMParser().parseFromString(s,"application/xml");if(d.getElementsByTagName("parsererror").length)throw Error("Ongeldige XML in PowerPoint.");return d;}
  const serial=d=>new XMLSerializer().serializeToString(d);
  const els=(e,name)=>Array.from(e.getElementsByTagNameNS("*",name));
  const one=(e,name)=>els(e,name)[0];
  const make=(d,prefix,name,attrs={})=>{const e=d.createElementNS(NS[prefix],prefix==="rel"||prefix==="ct"?name:prefix+":"+name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
  function norm(path){const out=[];for(const x of path.split("/")){if(x==="..")out.pop();else if(x&&x!==".")out.push(x);}return out.join("/");}
  function relpath(path){const i=path.lastIndexOf("/");return path.slice(0,i+1)+"_rels/"+path.slice(i+1)+".rels";}
  function resolve(path,target){return target[0]==="/"?target.slice(1):norm(path.slice(0,path.lastIndexOf("/")+1)+target);}
  class Zip{
    constructor(){this.files=new Map();}
    async load(data){
      const b=data instanceof Uint8Array?data:new Uint8Array(data),v=new DataView(b.buffer,b.byteOffset,b.byteLength);let end=-1;
      for(let p=b.length-22;p>=Math.max(0,b.length-65557);p--)if(v.getUint32(p,true)===0x06054b50&&p+22+v.getUint16(p+20,true)===b.length){end=p;break;}
      if(end<0)throw Error("Dit is geen geldig PPTX-bestand.");
      const count=v.getUint16(end+10,true);let pos=v.getUint32(end+16,true),total=0;
      if(count===65535||pos===0xffffffff)throw Error("ZIP64-bestanden worden niet ondersteund.");
      for(let i=0;i<count;i++){
        if(pos+46>b.length||v.getUint32(pos,true)!==0x02014b50)throw Error("Beschadigd ZIP-register.");
        const flags=v.getUint16(pos+8,true),method=v.getUint16(pos+10,true),size=v.getUint32(pos+24,true),comp=v.getUint32(pos+20,true),nl=v.getUint16(pos+28,true),el=v.getUint16(pos+30,true),cl=v.getUint16(pos+32,true),off=v.getUint32(pos+42,true),crc=v.getUint32(pos+16,true);
        if(flags&1)throw Error("Beveiligde bestanden worden niet ondersteund.");
        total+=size;if(size>64*1024*1024||total>240*1024*1024||count>12000)throw Error("Bestand te groot. Gebruik een kleiner PowerPointbestand.");
        const name=str(b.subarray(pos+46,pos+46+nl));
        if(off+30>b.length||v.getUint32(off,true)!==0x04034b50)throw Error("Beschadigd ZIP-onderdeel.");
        const start=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true);
        if(start+comp>b.length)throw Error("Onvolledig ZIP-bestand.");
        if(!name.endsWith("/"))this.files.set(name,{compressed:b.slice(start,start+comp),method,size,crc});
        pos+=46+nl+el+cl;
      }return this;
    }
    has(name){return this.files.has(name);}
    async get(name){
      const e=this.files.get(name);if(!e)throw Error("PowerPoint-onderdeel ontbreekt: "+name);
      if(e.data)return e.data;
      if(e.method===0)e.data=e.compressed;
      else if(e.method===8){
        if(typeof DecompressionStream==="undefined")throw Error("Gebruik een recente versie van Chrome of Edge om PowerPoint te openen.");
        try{e.data=new Uint8Array(await new Response(new Blob([e.compressed]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());}
        catch(_){throw Error("Uitpakken mislukt. Open deze app in een recente versie van Chrome of Edge.");}
      }else throw Error("Onbekende ZIP-compressie.");
      if(e.data.length!==e.size||crc32(e.data)!==e.crc)throw Error("PowerPoint-onderdeel is beschadigd.");
      return e.data;
    }
    async text(name){return str(await this.get(name));}
    set(name,data){const d=typeof data==="string"?bytes(data):data;this.files.set(name,{data:d,size:d.length,method:0,crc:crc32(d)});}
    async save(){
      let offset=0;const local=[],central=[];
      for(const [name,e] of this.files){
        const n=bytes(name),d=e.data||e.compressed,method=e.data?0:e.method,crc=e.crc;
        const l=new Uint8Array(30+n.length),v=new DataView(l.buffer);
        v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(8,method,true);v.setUint32(14,crc,true);v.setUint32(18,d.length,true);v.setUint32(22,e.size,true);v.setUint16(26,n.length,true);l.set(n,30);
        local.push(l,d);
        const c=new Uint8Array(46+n.length),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(10,method,true);w.setUint32(16,crc,true);w.setUint32(20,d.length,true);w.setUint32(24,e.size,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);c.set(n,46);central.push(c);offset+=l.length+d.length;
      }
      const csize=central.reduce((a,b)=>a+b.length,0),end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,this.files.size,true);v.setUint16(10,this.files.size,true);v.setUint32(12,csize,true);v.setUint32(16,offset,true);
      return new Blob([...local,...central,end],{type:"application/vnd.openxmlformats-officedocument.presentationml.presentation"});
    }
  }
  async function deck(data,name){
    const z=await new Zip().load(data);
    const p=xml(await z.text("ppt/presentation.xml")),pr=xml(await z.text("ppt/_rels/presentation.xml.rels")),sz=one(p,"sldSz");
    const w=+(sz?.getAttribute("cx")||9906000),h=+(sz?.getAttribute("cy")||6858000),slides=[];
    for(const id of els(p,"sldId")){
      const rid=id.getAttributeNS(NS.r,"id"),rel=els(pr,"Relationship").find(x=>x.getAttribute("Id")===rid);if(!rel)continue;
      const path=resolve("ppt/presentation.xml",rel.getAttribute("Target")),doc=xml(await z.text(path)),rp=relpath(path);
      const rd=z.has(rp)?xml(await z.text(rp)):xml('<Relationships xmlns="'+NS.rel+'"/>');
      const lr=els(rd,"Relationship").find(x=>x.getAttribute("Type")?.endsWith("/slideLayout"));
      let ld=null;if(lr){const lp=resolve(path,lr.getAttribute("Target"));if(z.has(lp))ld=xml(await z.text(lp));}
      const tree=one(doc,"spTree"),shapes=[];
      for(const el of Array.from(tree.children).filter(x=>["sp","pic","graphicFrame"].includes(x.localName))){
        const ph=one(el,"ph"),idx=ph?.getAttribute("idx")||"0",type=ph?.getAttribute("type")||"body",info=one(el,"cNvPr");
        const inherited=ld?els(ld,"sp").concat(els(ld,"pic")).filter(x=>one(x,"ph")).find(x=>(one(x,"ph")?.getAttribute("idx")||"0")===idx):null;
        let xf=one(el,"xfrm")|| (inherited&&one(inherited,"xfrm"));
        let off=xf&&one(xf,"off"),ext=xf&&one(xf,"ext");
        let x=+(off?.getAttribute("x")||0),y=+(off?.getAttribute("y")||0),cx=+(ext?.getAttribute("cx")||0),cy=+(ext?.getAttribute("cy")||0);
        const ispic=el.localName==="pic"||type==="pic",text=els(el,"t").map(x=>x.textContent).join("\n");
        const blip=one(el,"blip"),imageRel=blip?.getAttributeNS(NS.r,"embed"),ir=imageRel&&els(rd,"Relationship").find(x=>x.getAttribute("Id")===imageRel);
        shapes.push({id:info?.getAttribute("id")||"",name:info?.getAttribute("name")||"",x,y,w:cx,h:cy,isPic:ispic,isTable:!!one(el,"tbl"),isText:!!one(el,"txBody")&&!ispic,text,phType:type,imagePath:ir?resolve(path,ir.getAttribute("Target")):null});
      }
      slides.push({path,shapes,label:(shapes.find(x=>x.y<h*.06&&x.text&&!/slide|rev|nov|202\d/i.test(x.text))?.text||"Dia "+(slides.length+1)).slice(0,70)});
    }
    return {z,w,h,slides,name};
  }
  function autoMap(d,index,mode="step"){
    const s=d.slides[index],m={},pics=s.shapes.filter(x=>x.isPic).sort((a,b)=>b.w*b.h-a.w*a.h);
    if(mode==="cover"){if(pics[0])m[pics[0].id]="productPhoto";return m;}
    if(mode==="materials"){
      const ps=s.shapes.filter(x=>x.isPic).sort((a,b)=>Math.round(a.y/(d.h*.08))-Math.round(b.y/(d.h*.08))||a.x-b.x);
      ps.forEach((p,i)=>{
        m[p.id]="matPhoto"+i;
        const labels=s.shapes.filter(x=>x.isText&&Math.abs((x.x+x.w/2)-(p.x+p.w/2))<d.w*.08&&x.y>=p.y+p.h-d.h*.02&&x.y<p.y+p.h+d.h*.12).sort((a,b)=>a.y-b.y);
        if(labels[0])m[labels[0].id]="matName"+i;if(labels[1])m[labels[1].id]="matQty"+i;
      });return m;
    }
    if(pics[0])m[pics[0].id]="main";
    const rest=pics.slice(1).sort((a,b)=>a.x-b.x||a.y-b.y);
    const right=rest.filter(x=>x.x>d.w*.63).sort((a,b)=>a.y-b.y),left=rest.filter(x=>x.x<=d.w*.63).sort((a,b)=>a.y-b.y);
    right.forEach((p,i)=>m[p.id]=i<2?"ref"+(i+1):"detail"+Math.min(i,2));
    left.forEach((p,i)=>m[p.id]="detail"+Math.min(i+1,2));
    for(const t of s.shapes.filter(x=>x.isText)){
      if(t.y>d.h*.87&&t.w>d.w*.6)m[t.id]="instruction";
      else if(t.x>d.w*.88&&t.y>d.h*.9)m[t.id]="operator";
      else if(t.y<d.h*.065&&t.w>d.w*.5&&!/slide/i.test(t.text))m[t.id]="stepTitle";
      else if(t.w<d.w*.12&&t.y>d.h*.1&&t.y<d.h*.85){
        const nearest=right.map((p,i)=>({i,dist:Math.abs(t.y+t.h/2-p.y-p.h/2)})).sort((a,b)=>a.dist-b.dist)[0];
        if(nearest)m[t.id]="qty"+(nearest.i+1);
      }else if(t.w<d.w*.4&&t.y>d.h*.1){
        const pair=right.map((p,i)=>({i,dist:Math.abs(t.y-(p.y+p.h)),dx:Math.abs(t.x-p.x)})).sort((a,b)=>a.dist+a.dx-b.dist-b.dx)[0];
        if(pair&&pair.dist<d.h*.06&&pair.dx<d.w*.1)m[t.id]="refName"+(pair.i+1);
        else if(t.y>d.h*.7)m[t.id]="warning";
      }
    }return m;
  }
  function setText(shape,value){
    const tb=one(shape,"txBody");if(!tb)return;
    const first=els(tb,"p")[0],sample=first?first.cloneNode(true):make(shape.ownerDocument,"a","p"),d=shape.ownerDocument;
    const rp=one(sample,"rPr")?.cloneNode(true);
    for(const p of Array.from(tb.children).filter(x=>x.localName==="p"))p.remove();
    for(const line of String(value??"").split("\n")){
      const p=sample.cloneNode(true);for(const c of Array.from(p.children))if(!["pPr","endParaRPr"].includes(c.localName))c.remove();
      const r=make(d,"a","r");if(rp)r.appendChild(rp.cloneNode(true));
      const t=make(d,"a","t");t.setAttribute("xml:space","preserve");t.textContent=line;r.appendChild(t);
      const end=Array.from(p.children).find(x=>x.localName==="endParaRPr");p.insertBefore(r,end||null);tb.appendChild(p);
    }
  }
  async function fitImage(url,ratio,fit="contain"){
    const img=new Image();img.src=url;await img.decode();
    const width=Math.min(1800,Math.max(500,img.naturalWidth)),height=Math.round(width/ratio),c=document.createElement("canvas");c.width=width;c.height=height;
    const ctx=c.getContext("2d"),scale=fit==="cover"?Math.max(width/img.naturalWidth,height/img.naturalHeight):Math.min(width/img.naturalWidth,height/img.naturalHeight);
    const iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;ctx.drawImage(img,(width-iw)/2,(height-ih)/2,iw,ih);
    return unb64(c.toDataURL("image/png").split(",")[1]);
  }
  async function exportDeck(project,d,onprogress=()=>{}){
    const z=await new Zip().load(unb64(project.template.data));
    const p=xml(await z.text("ppt/presentation.xml")),pr=xml(await z.text("ppt/_rels/presentation.xml.rels")),ct=xml(await z.text("[Content_Types].xml")),list=one(p,"sldIdLst");
    if(!list)throw Error("Het template bevat geen dialijst.");
    while(list.firstChild)list.firstChild.remove();
    els(pr,"Relationship").filter(r=>r.getAttribute("Type")?.endsWith("/slide")).forEach(x=>x.remove());
    const cover=Number(project.template.cover),mat=Number(project.template.materials);
    const ids=String(project.product.sap||"").split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean);
    const table=d.slides[cover]?.shapes.find(x=>x.isTable);
    if(table){
      const cd=xml(await z.text(d.slides[cover].path)),tbl=one(cd,"tbl"),rows=els(tbl,"tr");
      if(ids.length>rows.length-1)throw Error("Er passen maximaal "+(rows.length-1)+" artikelnummers in de huidige voorbladtabel. Pas het template aan of beperk de selectie.");
    }
    const matMap=project.template.maps["materials:"+mat]||autoMap(d,mat,"materials");
    const capacity=Object.values(matMap).filter(x=>/^matPhoto\d+$/.test(x)).length;
    if(project.materials.length&&!capacity)throw Error("Koppel eerst de materiaalvelden in het template.");
    const jobs=[{kind:"cover",index:cover}];
    for(let i=0;i<project.materials.length;i+=capacity)jobs.push({kind:"materials",index:mat,offset:i});
    for(const step of project.steps)jobs.push({kind:"step",index:Number(step.layout),step});
    let imageCount=0;
    for(let n=0;n<jobs.length;n++){
      const job=jobs[n],source=d.slides[job.index];if(!source)throw Error("Geselecteerde templatedia bestaat niet.");
      onprogress("Dia "+(n+1)+" van "+jobs.length+" opbouwen…");
      const doc=xml(await z.text(source.path)),sourceRp=relpath(source.path),rd=z.has(sourceRp)?xml(await z.text(sourceRp)):xml('<Relationships xmlns="'+NS.rel+'"/>');
      els(rd,"Relationship").filter(x=>/\/(notesSlide|comments|commentAuthors)$/.test(x.getAttribute("Type")||"")).forEach(x=>x.remove());
      const shapeTree=one(doc,"spTree");
      const map=project.template.maps[job.kind+":"+job.index]||autoMap(d,job.index,job.kind==="step"?"step":job.kind);
      const st=job.step,refs=st?st.refs.map(r=>({item:project.materials.find(m=>m.id===r.id),qty:r.qty})):[];
      const value=key=>{
        if(job.kind==="cover"&&key==="productPhoto")return project.product.photo;
        if(job.kind==="materials"){
          const mm=/^(matPhoto|matName|matQty)(\d+)$/.exec(key);if(!mm)return"";
          const item=project.materials[job.offset+(+mm[2])];return item?(mm[1]==="matPhoto"?item.photo:mm[1]==="matQty"?item.qty+"x":(item.sap?item.sap+" - ":"")+item.name):"";
        }
        if(!st)return"";
        return {main:st.photo,detail1:st.detail1,detail2:st.detail2,instruction:st.instruction,stepTitle:st.title,warning:st.warning,operator:st.operator,ref1:refs[0]?.item?.photo,ref2:refs[1]?.item?.photo,refName1:refs[0]?.item?((refs[0].item.sap?refs[0].item.sap+" - ":"")+refs[0].item.name):"",refName2:refs[1]?.item?((refs[1].item.sap?refs[1].item.sap+" - ":"")+refs[1].item.name):"",qty1:refs[0]?refs[0].qty+"x":"",qty2:refs[1]?refs[1].qty+"x":""}[key]||"";
      };
      for(const model of source.shapes){
        let el=Array.from(shapeTree.children).find(x=>one(x,"cNvPr")?.getAttribute("id")===model.id);if(!el)continue;
        const role=map[model.id];if(role==="ignore")continue;
        if(model.isText){
          if(role)setText(el,value(role));
          else if(model.phType==="sldNum"||/^Slide:\s*\d+/i.test(model.text))setText(el,"Slide: "+(n+1));
          else if(model.phType==="dt"||/^\d{1,2}[- .][a-z]{3,}[- .]\d{2,4}$/i.test(model.text))setText(el,project.product.date.slice(8)+"-"+["jan","feb","mrt","apr","mei","jun","jul","aug","sep","okt","nov","dec"][Number(project.product.date.slice(5,7))-1]+"-"+project.product.date.slice(2,4));
          else if(/^REV/i.test(model.text))setText(el,"REV"+project.product.revision);
          else if(job.kind==="cover"&&model.y<d.h*.06&&model.w>d.w*.6)setText(el,project.product.name);
          else if(job.kind==="step"&&/^\*#x$/.test(model.text))setText(el,"");
        }
        if(model.isPic&&role){
          const img=value(role);if(!img)continue;
          const data=await fitImage(img,model.w/model.h,st?.fit||"contain"),filename="packstudio_"+Date.now()+"_"+(++imageCount)+".png",mediaPath="ppt/media/"+filename;z.set(mediaPath,data);
          const rid="rIdPackImage"+imageCount;
          const rel=rd.createElementNS(NS.rel,"Relationship");rel.setAttribute("Id",rid);rel.setAttribute("Type",NS.r+"/image");rel.setAttribute("Target","../media/"+filename);rd.documentElement.appendChild(rel);
          const pic=make(doc,"p","pic"),nv=make(doc,"p","nvPicPr");
          const oldNv=one(el,"cNvPr");nv.appendChild(oldNv?oldNv.cloneNode(true):make(doc,"p","cNvPr",{id:model.id,name:"Foto"}));nv.appendChild(make(doc,"p","cNvPicPr"));
          const nvPr=one(el,"nvPr");nv.appendChild(nvPr?nvPr.cloneNode(true):make(doc,"p","nvPr"));pic.appendChild(nv);
          const bf=make(doc,"p","blipFill"),bl=make(doc,"a","blip");bl.setAttributeNS(NS.r,"r:embed",rid);bf.appendChild(bl);const stretch=make(doc,"a","stretch");stretch.appendChild(make(doc,"a","fillRect"));bf.appendChild(stretch);pic.appendChild(bf);
          const sp=one(el,"spPr")?.cloneNode(true)||make(doc,"p","spPr");
          for(const x of Array.from(sp.children).filter(x=>x.localName==="xfrm"))x.remove();
          const xf=make(doc,"a","xfrm");xf.appendChild(make(doc,"a","off",{x:Math.round(model.x),y:Math.round(model.y)}));xf.appendChild(make(doc,"a","ext",{cx:Math.round(model.w),cy:Math.round(model.h)}));sp.insertBefore(xf,sp.firstChild);pic.appendChild(sp);el.replaceWith(pic);
        }
        if(job.kind==="cover"&&model.isTable){
          const rows=els(el,"tr");
          rows.slice(1).forEach((row,i)=>{const cells=els(row,"tc");if(cells[0])setText(cells[0],ids[i]||"");});
        }
      }
      if(st?.marker){
        const main=source.shapes.find(x=>map[x.id]==="main");
        if(main){
          const x=Math.round(main.x+main.w*st.marker.x),y=Math.round(main.y+main.h*st.marker.y),id=10000+n;
          const ref=source.shapes.find(q=>map[q.id]==="ref1");
          if(ref){
            const x2=ref.x,y2=ref.y+ref.h/2,conn=make(doc,"p","cxnSp"),nv=make(doc,"p","nvCxnSpPr");
            nv.appendChild(make(doc,"p","cNvPr",{id:id+1000,name:"Materiaalverwijzing"}));nv.appendChild(make(doc,"p","cNvCxnSpPr"));nv.appendChild(make(doc,"p","nvPr"));conn.appendChild(nv);
            const sp=make(doc,"p","spPr"),xf=make(doc,"a","xfrm",{flipH:x2<x?"1":"0",flipV:y2<y?"1":"0"});
            xf.appendChild(make(doc,"a","off",{x:Math.min(x,x2),y:Math.min(y,y2)}));xf.appendChild(make(doc,"a","ext",{cx:Math.abs(x2-x),cy:Math.max(1,Math.abs(y2-y))}));sp.appendChild(xf);
            const geom=make(doc,"a","prstGeom",{prst:"line"});geom.appendChild(make(doc,"a","avLst"));sp.appendChild(geom);const ln=make(doc,"a","ln",{w:19050}),fill=make(doc,"a","solidFill");fill.appendChild(make(doc,"a","srgbClr",{val:"00B050"}));ln.appendChild(fill);sp.appendChild(ln);conn.appendChild(sp);shapeTree.appendChild(conn);
          }
          const mark=xml('<p:sp xmlns:p="'+NS.p+'" xmlns:a="'+NS.a+'"><p:nvSpPr><p:cNvPr id="'+id+'" name="Controlemarkering"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="'+(x-110000)+'" y="'+(y-110000)+'"/><a:ext cx="220000" cy="220000"/></a:xfrm><a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln w="25400"><a:solidFill><a:srgbClr val="E12535"/></a:solidFill></a:ln></p:spPr><p:txBody><a:bodyPr anchor="ctr" lIns="0" rIns="0" tIns="0" bIns="0"/><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:r><a:rPr sz="1000" b="1"/><a:t>1</a:t></a:r></a:p></p:txBody></p:sp>');
          shapeTree.appendChild(doc.importNode(mark.documentElement,true));
        }
      }
      const newPath="ppt/slides/packstudio"+(n+1)+".xml",newRel=relpath(newPath);z.set(newPath,serial(doc));z.set(newRel,serial(rd));
      const rel=pr.createElementNS(NS.rel,"Relationship");rel.setAttribute("Id","rIdPackSlide"+n);rel.setAttribute("Type",NS.r+"/slide");rel.setAttribute("Target","slides/packstudio"+(n+1)+".xml");pr.documentElement.appendChild(rel);
      const sid=make(p,"p","sldId",{id:256+n});sid.setAttributeNS(NS.r,"r:id","rIdPackSlide"+n);list.appendChild(sid);
      const over=ct.createElementNS(NS.ct,"Override");over.setAttribute("PartName","/"+newPath);over.setAttribute("ContentType","application/vnd.openxmlformats-officedocument.presentationml.slide+xml");ct.documentElement.appendChild(over);
    }
    if(!els(ct,"Default").some(x=>x.getAttribute("Extension")==="png")){const ext=ct.createElementNS(NS.ct,"Default");ext.setAttribute("Extension","png");ext.setAttribute("ContentType","image/png");ct.documentElement.appendChild(ext);}
    z.set("ppt/presentation.xml",serial(p));z.set("ppt/_rels/presentation.xml.rels",serial(pr));z.set("[Content_Types].xml",serial(ct));
    // Remove obsolete thumbnail and custom slideshow references, which describe the original deck.
    const customs=one(p,"custShowLst");if(customs){customs.remove();z.set("ppt/presentation.xml",serial(p));}
    return z.save();
  }
  function parseCsv(text){
    text=text.replace(/^\uFEFF/,"");const first=text.split(/\r?\n/)[0]||"",sep=(first.match(/;/g)||[]).length>(first.match(/,/g)||[]).length?";":",";
    let rows=[],row=[],value="",quoted=false;
    for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}
      else if(c===sep&&!quoted){row.push(value.trim());value="";}
      else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&text[i+1]==="\n")i++;row.push(value.trim());if(row.some(Boolean))rows.push(row);row=[];value="";}
      else value+=c;
    }row.push(value.trim());if(row.some(Boolean))rows.push(row);return rows;
  }
  return {NS,Zip,crc32,b64,unb64,xml,serial,els,one,deck,autoMap,exportDeck,parseCsv,fitImage};
})();