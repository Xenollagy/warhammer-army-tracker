// Helper for the encrypted data files. Same scheme as index.html.
// Usage (env ARMY_USER / ARMY_PASS hold a login):
//   node tools/crypt.mjs decrypt data/lists.json > lists.plain.json
//   node tools/crypt.mjs encrypt lists.plain.json data/lists.json
//   node tools/crypt.mjs setup            (first admin login; encrypts lists/models/wishlist)
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const {subtle}=globalThis.crypto;const getRandomValues=a=>globalThis.crypto.getRandomValues(a);const TE=new TextEncoder(),TD=new TextDecoder();
const b64=b=>Buffer.from(b).toString('base64'),unb=s=>new Uint8Array(Buffer.from(s,'base64'));
const userId=async u=>Buffer.from(await subtle.digest('SHA-256',TE.encode('army-tracker-user:'+u.trim().toLowerCase()))).toString('hex');
const kek=async(p,salt,iter)=>subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},await subtle.importKey('raw',TE.encode(p),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const aes=raw=>subtle.importKey('raw',raw,{name:'AES-GCM'},true,['encrypt','decrypt']);
const seal=async(k,bytes,aad)=>{const iv=getRandomValues(new Uint8Array(12));return {iv:b64(iv),ct:b64(await subtle.encrypt({name:'AES-GCM',iv,...(aad?{additionalData:TE.encode(aad)}:{})},k,bytes))}};
const open=async(k,o,aad)=>new Uint8Array(await subtle.decrypt({name:'AES-GCM',iv:unb(o.iv),...(aad?{additionalData:TE.encode(aad)}:{})},k,unb(o.ct)));
const U=process.env.ARMY_USER,P=process.env.ARMY_PASS;if(!U||!P){console.error('Set ARMY_USER and ARMY_PASS');process.exit(1)}
const [cmd,a,b]=process.argv.slice(2);
async function contentKey(){const A=JSON.parse(readFileSync('data/auth.json','utf8'));const id=await userId(U);const u=A.users.find(x=>x.id===id);if(!u)throw new Error('no such user');return aes(await open(await kek(P,unb(u.salt),u.iter),u,id))}
if(cmd==='setup'){if(existsSync('data/auth.json'))throw new Error('auth.json already exists');
 const raw=getRandomValues(new Uint8Array(32));const k=await aes(raw);const salt=getRandomValues(new Uint8Array(16));const id=await userId(U);const iter=600000;
 const w=await seal(await kek(P,salt,iter),raw,id);
 writeFileSync('data/auth.json',JSON.stringify({v:1,kdf:'PBKDF2-SHA256',iter,cipher:'AES-256-GCM',users:[{id,salt:b64(salt),iter,iv:w.iv,ct:w.ct,name:await seal(k,TE.encode(U.trim())),admin:true}]},null,1)+'\n');
 for(const f of ['data/lists.json','data/models.json','data/wishlist.json']){const d=JSON.parse(readFileSync(f,'utf8'));if(d&&d.enc)continue;writeFileSync(f,JSON.stringify({enc:'aes-256-gcm',v:1,...await seal(k,TE.encode(JSON.stringify(d)))},null,1)+'\n')}
 console.error('done')}
else if(cmd==='decrypt'){const o=JSON.parse(readFileSync(a,'utf8'));process.stdout.write(JSON.stringify(o.enc?JSON.parse(TD.decode(await open(await contentKey(),o))):o,null,1)+'\n')}
else if(cmd==='encrypt'){const d=JSON.parse(readFileSync(a,'utf8'));writeFileSync(b,JSON.stringify({enc:'aes-256-gcm',v:1,...await seal(await contentKey(),TE.encode(JSON.stringify(d)))},null,1)+'\n')}
else console.error('commands: setup | decrypt <file> | encrypt <plain> <out>');
