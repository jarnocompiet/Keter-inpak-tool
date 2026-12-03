"""Attach exact slide previews to the prepared, editable reference project."""
from pathlib import Path
import fitz,base64,json,sys
root=Path(__file__).resolve().parent.parent
p=root/'src/dante-example.json';data=json.loads(p.read_text());doc=fitz.open(sys.argv[1])
assert len(doc)==len(data['manualJobs'])
data['template']['referenceBackgrounds']=[]
for page in doc:
 pix=page.get_pixmap(matrix=fitz.Matrix(.95,.95))
 data['template']['referenceBackgrounds'].append('data:image/jpeg;base64,'+base64.b64encode(pix.pil_tobytes(format='JPEG',quality=90)).decode())
p.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False))
print('Complete example:',len(data['manualJobs']),'slides;',len(data['photos']),'picture instances;',p.stat().st_size,'JSON bytes')
