from pathlib import Path
import json, base64, re
root=Path(__file__).resolve().parent.parent
src=root/'src'
core=(root/'core.cjs').read_text().replace('module.exports=','const Core=')
engine=(src/'photo-engine.js').read_text()
css=(src/'style.css').read_text()
assets=json.loads((src/'assets.json').read_text())
data='const DEFAULT_TEMPLATE='+json.dumps(base64.b64encode((src/'blanco.pptx').read_bytes()).decode())+';\nconst BACKGROUNDS='+json.dumps(assets['backgrounds'])+';'
html=(src/'index.html').read_text()
for key,value in {'CSS':css,'DATA':data,'CORE':core,'ENGINE':engine+'\n'+(src/'annotations.js').read_text(),'EXPORT':(src/'photo-export.js').read_text(),'APP':(src/'app.js').read_text()}.items():html=html.replace('__'+key+'__',value)
# Only the closing HTML script tag is present. User data never becomes executable source.
assert html.count('</script>')==1
(root/'worker/index.js').write_text('const APP_HTML='+json.dumps(html)+';\nconst DANTE_EXAMPLE_JSON='+json.dumps((src/'dante-example.json').read_text())+';\nconst PhotoEngine=(()=>{let module={exports:{}};'+engine+';return module.exports;})();\n'+(src/'worker-api.js').read_text())
(root/'preview.html').write_text(html)
print('Assembled',len(html.encode()),'HTML bytes')
