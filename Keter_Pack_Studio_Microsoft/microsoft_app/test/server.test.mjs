import test from 'node:test';
import assert from 'node:assert/strict';
import {validateInput,configured} from '../server/analysis.mjs';
const jpg='data:image/jpeg;base64,/9j/2Q==';
test('AI is alleen configured met endpoint en deployment',()=>{delete process.env.AZURE_OPENAI_ENDPOINT;delete process.env.AZURE_OPENAI_DEPLOYMENT;assert.equal(configured(),false);process.env.AZURE_OPENAI_ENDPOINT='https://example.openai.azure.com';assert.equal(configured(),false);process.env.AZURE_OPENAI_DEPLOYMENT='deployment';assert.equal(configured(),true);});
test('accepteert geldige foto en bewaart id',()=>{const d={product:'Dante',photos:[{id:'foto-1',name:'Foto 1.jpg',data:jpg}]};assert.equal(validateInput(d).photos[0].id,'foto-1');});
test('weigert dubbele ids',()=>{assert.throws(()=>validateInput({photos:[{id:'x',name:'1.jpg',data:jpg},{id:'x',name:'2.jpg',data:jpg}]}),/uniek/);});
test('weigert MIME die niet bij bytes past',()=>{assert.throws(()=>validateInput({photos:[{id:'x',name:'x.png',data:'data:image/png;base64,/9j/2Q=='}]}),/inhoud/);});
test('weigert meer dan 30 foto’s',()=>{assert.throws(()=>validateInput({photos:Array.from({length:31},(_,i)=>({id:String(i),name:'x.jpg',data:jpg}))}),/30/);});
