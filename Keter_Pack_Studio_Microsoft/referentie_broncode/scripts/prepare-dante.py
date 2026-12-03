"""Prepare the complete, deterministic Dante example from a supplied reference deck.

Only editable instructional text is removed. Picture positions, source crops,
connectors, count labels and drawing order remain native in the PPTX.
"""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile, ZIP_DEFLATED
from lxml import etree
from PIL import Image
from pptx import Presentation
import base64, json, re, sys, hashlib

ROOT=Path(__file__).resolve().parent.parent
SRC=Path(sys.argv[1])
ns={'p':'http://schemas.openxmlformats.org/presentationml/2006/main','a':'http://schemas.openxmlformats.org/drawingml/2006/main'}
source=Presentation(SRC)
product=next(s.text for s in source.slides[0].shapes if s.has_text_frame and s.top<source.slide_height*.06 and s.width>source.slide_width*.6)
article_ids=[]
for s in source.slides[0].shapes:
 if s.has_table:
  for row in s.table.rows:
   for cell in row.cells:article_ids.extend(re.findall(r'\b\d{5,10}\b',cell.text))

raw=ZipFile(SRC);parts={n:raw.read(n) for n in raw.namelist()}
resized=0
for name,data in list(parts.items()):
 if re.match(r'ppt/media/.*\.(jpe?g|png)$',name,re.I):
  try:
   im=Image.open(BytesIO(data));im.load();im.thumbnail((1000,1000),Image.Resampling.LANCZOS);buf=BytesIO()
   if name.lower().endswith('.png'):im.quantize(colors=256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE).save(buf,format='PNG',optimize=True)
   else:im.convert('RGB').save(buf,format='JPEG',quality=84,optimize=True)
   parts[name]=buf.getvalue();resized+=1
  except Exception:pass

keep=lambda t:bool(t==product or re.fullmatch(r'\s*\d+\s*x\s*',t,re.I) or re.fullmatch(r'\d{5,10}',t) or re.fullmatch(r'\d{1,2}-[A-Za-z]{3}-\d{2,4}',t) or re.match(r'^(Slide:|REV\d|SAP nr:|SAP Name:|Material:|Foto product$)',t) or 'Material BOM (SAP)' in t)
removed=[]
for name,data in list(parts.items()):
 if re.match(r'ppt/(slides|slideLayouts|slideMasters|notesSlides|notesMasters)/[^/]+\.xml$',name):
  root=etree.fromstring(data)
  # A title or count may span several formatted runs. Decide on the whole
  # paragraph so that preserving it also preserves every original run.
  for paragraph in root.findall('.//a:p',ns):
   texts=paragraph.findall('.//a:t',ns)
   text=''.join(t.text or '' for t in texts)
   if text and not keep(text):
    removed.append(text)
    for t in texts:t.text=''
  # Freeze the reference's cached date rather than letting a PDF renderer
  # substitute today's longer date and wrap the inherited header field.
  for field in root.findall('.//a:fld',ns):
   if (field.get('type') or '').startswith('datetime'):
    field.tag='{'+ns['a']+'}r'
    field.attrib.clear()
    for child in list(field):
     if etree.QName(child).localname not in ('rPr','t'):field.remove(child)
  parts[name]=etree.tostring(root,xml_declaration=True,encoding='UTF-8',standalone=True)

output=ROOT/'src/dante-example.pptx'
with ZipFile(output,'w',ZIP_DEFLATED,compresslevel=9) as z:
 for name,data in parts.items():z.writestr(name,data)
prepared=Presentation(output)
photos=[];jobs=[];slides=[]
for index,slide in enumerate(prepared.slides):
 pictures=[s for s in slide.shapes if s._element.tag.endswith('pic') or s.is_placeholder and int(s.placeholder_format.type)==18]
 if index==1:pictures.sort(key=lambda s:(round(s.top/(prepared.slide_height*.08)),s.left))
 else:pictures.sort(key=lambda s:-(s.width*s.height))
 ids=[]
 for order,s in enumerate(pictures):
  if not s._element.tag.endswith('pic'):
   ids.append(None);continue
  raw_image=s.image.blob;im=Image.open(BytesIO(raw_image)).convert('RGBA');ratio=s.width/s.height
  ow=720 if ratio>=1 else max(50,round(720*ratio));oh=max(50,round(ow/ratio))
  l,t,r,b=s.crop_left,s.crop_top,s.crop_right,s.crop_bottom
  display=im.transform((ow,oh),Image.Transform.AFFINE,(im.width*(1-l-r)/ow,0,im.width*l,0,im.height*(1-t-b)/oh,im.height*t),resample=Image.Resampling.BICUBIC,fillcolor=(255,255,255,255))
  white=Image.new('RGBA',display.size,'white');white.alpha_composite(display);im=white.convert('RGB');thumb=BytesIO();im.save(thumb,format='JPEG',quality=84,optimize=True);data=thumb.getvalue();ext='jpeg'
  id=f'dante-dia-{index+1:02d}-foto-{s.shape_id}'
  ids.append(id)
  photos.append({'id':id,'name':f'Foto {len(photos)+1:02d} - dia {index+1}.{"jpg" if ext=="jpeg" else ext}', 'data':'data:image/'+ext+';base64,'+base64.b64encode(data).decode(),'width':im.width,'height':im.height,'order':len(photos),'fit':'original','manualRole':'product' if index==0 else 'material' if index==1 else 'process' if order==0 else 'detail','ai':None,'relatedTo':None if order==0 or index<2 else ids[0],'referenceSlide':index,'referenceShapeId':str(s.shape_id)})
 kind='cover' if index==0 else 'materials' if index==1 else 'step'
 jobs.append({'key':'dante-dia-'+str(index+1),'kind':kind,'index':index,'photos':ids})
 connectors=slide._element.findall('.//p:cxnSp',ns)
 counts=[s.text.strip() for s in slide.shapes if s.has_text_frame and re.fullmatch(r'\s*\d+\s*x\s*',s.text,re.I)]
 slides.append({'slide':index+1,'photoCount':sum(id is not None for id in ids),'photoShapeIds':[str(s.shape_id) for s in pictures if s._element.tag.endswith('pic')],'connectorCount':len(connectors),'counts':counts})

project={'version':2,'product':{'name':product,'sap':'\n'.join(dict.fromkeys(article_ids))},'photos':photos,'manualJobs':jobs,'annotations':[],'template':{'name':'Dante voorbeeld — origineel 11 dia’s','data':base64.b64encode(output.read_bytes()).decode(),'original':False,'referenceId':'dante-complete-v1','referenceBackgrounds':[]},'example':{'name':'Dante compleet','productName':product,'sourceSlideCount':len(prepared.slides),'photoCount':len(photos),'connectorCount':sum(s['connectorCount'] for s in slides),'counts':sum((s['counts'] for s in slides),[]),'sourceSha256':hashlib.sha256(SRC.read_bytes()).hexdigest()}}
(ROOT/'src/dante-example.json').write_text(json.dumps(project,separators=(',',':'),ensure_ascii=False))
(ROOT/'src/dante-manifest.json').write_text(json.dumps({'product':product,'slideCount':len(slides),'photoCount':len(photos),'connectorCount':sum(s['connectorCount'] for s in slides),'slides':slides},ensure_ascii=False,indent=2))
print(json.dumps({'slides':len(slides),'photos':len(photos),'connectors':project['example']['connectorCount'],'countLabels':len(project['example']['counts']),'pptxBytes':output.stat().st_size,'projectBytes':(ROOT/'src/dante-example.json').stat().st_size,'mediaFiles':resized,'removedInstructionTexts':len(removed)}))
