import { DefaultAzureCredential } from '@azure/identity';
import '../src/photo-engine.js';
const PhotoEngine=globalThis.PhotoEngine;

const ROLES=['product','process','detail','material','label','packaged','unknown'];
const schema={type:'object',additionalProperties:false,required:['photos'],properties:{photos:{type:'array',items:{type:'object',additionalProperties:false,required:['id','role','confidence','reason','relatedTo','targets','locationConfidence','quantity'],properties:{id:{type:'string'},role:{type:'string',enum:ROLES},confidence:{type:'number'},reason:{type:'string'},relatedTo:{type:['string','null']},targets:{type:'array',items:{type:'object',additionalProperties:false,required:['x','y'],properties:{x:{type:'number'},y:{type:'number'}}}},locationConfidence:{type:'number'},quantity:{type:['integer','null']}}}}}};
export const configured=()=>Boolean(process.env.AZURE_OPENAI_ENDPOINT&&process.env.AZURE_OPENAI_DEPLOYMENT);
export function validateInput(data){
 if(!data||typeof data!=='object'||!Array.isArray(data.photos)) throw Error('Ongeldige aanvraag.');
 if(data.photos.length<1||data.photos.length>30) throw Error('Gebruik 1 tot en met 30 foto’s per analyse.');
 const ids=new Set();
 for(const p of data.photos){
  if(!p||typeof p.id!=='string'||!p.id||ids.has(p.id)) throw Error('Foto-ID’s moeten uniek en geldig zijn.'); ids.add(p.id);
  if(typeof p.name!=='string'||p.name.length>300) throw Error('Een fotonaam is ongeldig.');
  if(typeof p.data!=='string'||p.data.length>2*1024*1024||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.data)) throw Error('Gebruik geldige JPG-, PNG- of WEBP-data van maximaal 2 MiB per foto.');
  const raw=Buffer.from(p.data.split(',')[1],'base64'); const mime=p.data.slice(5,p.data.indexOf(';'));
  const ok=mime==='image/jpeg'&&raw[0]===0xff&&raw[1]===0xd8 || mime==='image/png'&&raw.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) || mime==='image/webp'&&raw.subarray(0,4).toString()==='RIFF'&&raw.subarray(8,12).toString()==='WEBP';
  if(!ok) throw Error('De inhoud komt niet overeen met het opgegeven afbeeldingsformaat.');
 }
 return data;
}
export async function analyze(data,{fetchImpl=fetch,credential=new DefaultAzureCredential()}={}){
 if(!configured()) throw Object.assign(Error('Azure AI is nog niet door IT geconfigureerd.'),{status:503});
 const endpoint=process.env.AZURE_OPENAI_ENDPOINT.replace(/\/$/,'');
 const deployment=encodeURIComponent(process.env.AZURE_OPENAI_DEPLOYMENT);
 const apiVersion=process.env.AZURE_OPENAI_API_VERSION||'2025-04-01-preview';
 const token=await credential.getToken('https://cognitiveservices.azure.com/.default');
 const prompt=`Analyseer verpakkingsfoto's. Geef iedere foto-ID exact eenmaal terug. Rollen: ${ROLES.join(', ')}. Koppel details alleen aan een zichtbare overzichtfoto. Coördinaten liggen tussen 0 en 1 in de volledige overzichtfoto. Schrijf korte Nederlandse redenen. Confidence is een modelinschatting.`;
 const content=[{type:'input_text',text:prompt+' Product: '+String(data.product||'').slice(0,300)},...data.photos.flatMap(p=>[{type:'input_text',text:`ID ${p.id}; bestand ${p.name}`},{type:'input_image',image_url:p.data,detail:'low'}])];
 const ctrl=new AbortController(); const timer=setTimeout(()=>ctrl.abort(),Number(process.env.AI_TIMEOUT_MS||90000));
 try{
  const res=await fetchImpl(`${endpoint}/openai/deployments/${deployment}/responses?api-version=${encodeURIComponent(apiVersion)}`,{method:'POST',headers:{Authorization:`Bearer ${token.token}`,'Content-Type':'application/json'},body:JSON.stringify({input:[{role:'user',content}],text:{format:{type:'json_schema',name:'photo_analysis',strict:true,schema}},store:false,max_output_tokens:6000}),signal:ctrl.signal});
  if(!res.ok) throw Object.assign(Error(res.status===429?'De AI-dienst is tijdelijk te druk. Probeer later opnieuw.':'De Azure AI-dienst kon de foto’s niet beoordelen.'),{status:res.status===429?429:502});
  const result=await res.json();
  const output=result.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('');
  if(!output) throw Object.assign(Error('De AI-dienst gaf geen foto-indeling terug.'),{status:502});
  return {photos:PhotoEngine.validateAnalysis(JSON.parse(output),data.photos)};
 } finally {clearTimeout(timer);}
}
