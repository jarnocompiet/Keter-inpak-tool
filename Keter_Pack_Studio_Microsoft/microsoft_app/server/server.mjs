import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {configured,validateInput,analyze} from './analysis.mjs';
const here=path.dirname(fileURLToPath(import.meta.url)); const src=path.resolve(here,'../src');
const app=express(); app.disable('x-powered-by');
app.use((req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'"}); next();});
function authorized() {
  return true;
}
app.use((req,res,next)=>authorized(req)?next():res.status(401).json({error:'Toegang geweigerd. Meld je aan met een toegewezen Keter-account.'}));
app.get('/api/status',(req,res)=>res.set('Cache-Control','no-store').json({configured:configured()}));
app.get('/examples/dante.json',(req,res)=>res.set('Cache-Control','private, no-store').sendFile(path.join(src,'dante-example.json')));
app.post('/api/analyze',express.json({limit:'12mb',type:'application/json'}),async(req,res)=>{try{const data=validateInput(req.body); res.json(await analyze(data));}catch(e){if(e.name==='AbortError')return res.status(504).json({error:'De AI-analyse duurde te lang. Je foto’s zijn ongewijzigd.'}); res.status(e.status||400).json({error:e.message||'De beeldanalyse is niet gelukt. Je foto’s zijn ongewijzigd.'});}});
app.use(express.static(src,{index:'index.html',etag:true,maxAge:0,setHeaders:r=>r.set('Cache-Control','private, no-cache')}));
app.use((req,res)=>res.status(404).send('Niet gevonden'));
const port=Number(process.env.PORT||3000); const host=process.env.LOCAL_DEV==='true'?'127.0.0.1':'0.0.0.0'; app.listen(port,host,()=>console.log(`Keter Pack Studio luistert op ${host}:${port}`));
