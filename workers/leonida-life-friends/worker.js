const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
const maxBytes = 600000;
const groupCaps = {missions:1000, objectives:4000, steps:10000, finds:10000, scans:1000};
const publicOrigins = new Set(['https://paulmartinmcneill.com','https://www.paulmartinmcneill.com','https://appassets.androidplatform.net']);
const answer = (message,status=200) => Response.json(message,{status});
async function readCode(owner) {
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(owner));
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function valid(card) {
  return card && typeof card.name==='string' && card.name.trim().length>0 && card.name.length<=48 &&
    Number.isSafeInteger(card.revision) && card.revision>0 && card.revision<=Date.now()+300000 &&
    Object.keys(card).every(key=>['name','revision',...Object.keys(groupCaps)].includes(key)) &&
    Object.entries(groupCaps).every(([key,limit])=>Array.isArray(card[key]) && card[key].length<=limit &&
      card[key].every(id=>typeof id==='string' && id.length>0 && id.length<=160) &&
      new Set(card[key]).size===card[key].length);
}
export default {async fetch(req,env) {
  const origin=req.headers.get('Origin') || '';
  if(origin && !publicOrigins.has(origin) && !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin)) return answer('Unsupported origin',403);
  const headers={'Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Methods':'GET, PUT, DELETE, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'};
  if(origin) headers['Access-Control-Allow-Origin']=origin;
  const respond=res=>{const out=new Response(res.body,res);for(const [k,v] of Object.entries(headers))out.headers.set(k,v);return out;};
  if(new URL(req.url).pathname!='/card') return respond(answer('Unknown path',404));
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(!['GET','PUT','DELETE'].includes(req.method))return respond(answer('Unsupported method',405));
  const raw=req.headers.get('Authorization') || '', token=raw.startsWith('Bearer ')?raw.slice(7):'';
  if(!tokenPattern.test(token))return respond(answer('Invalid code',401));
  if(!(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP') || 'local'})).success)return respond(answer('Please retry shortly',429));
  const code=req.method==='GET'?token:await readCode(token);
  const stub=env.CARDS.get(env.CARDS.idFromName(code));
  if(req.method==='PUT'){
    if(Number(req.headers.get('Content-Length'))>maxBytes || !req.body)return respond(answer('Card too large or empty',413));
    const reader=req.body.getReader(),chunks=[];let size=0;
    for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>maxBytes){await reader.cancel();return respond(answer('Card too large',413));}chunks.push(value);}
    let card;
    try{card=JSON.parse(await new Blob(chunks).text());}catch{return respond(answer('Invalid JSON',400));}
    if(!valid(card))return respond(answer('Invalid progress card',400));
    return respond(await stub.fetch('https://card/',{method:'PUT',body:JSON.stringify(card)}));
  }
  return respond(await stub.fetch('https://card/',{method:req.method}));
}};
export class ProgressCard {
  constructor(ctx){this.storage=ctx.storage;}
  async fetch(req){
    const sql=this.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS card (id INTEGER PRIMARY KEY, data TEXT, revision INTEGER)');
    if(req.method==='GET'){
      const row=sql.exec('SELECT data FROM card WHERE id=1').toArray()[0];
      return row?.data?new Response(row.data,{headers:{'Content-Type':'application/json'}}):answer('No shared card',404);
    }
    if(req.method==='DELETE'){
      sql.exec('INSERT OR REPLACE INTO card VALUES(1,NULL,?)',Number.MAX_SAFE_INTEGER);
    }else{
      const card=await req.json();
      const old=sql.exec('SELECT revision,data IS NULL AS stopped FROM card WHERE id=1').toArray()[0];
      if(old?.stopped)return answer('Code retired',410);
      if(!old || old.revision<=card.revision)sql.exec('INSERT OR REPLACE INTO card VALUES(1,?,?)',JSON.stringify(card),card.revision);
    }
    await this.storage.setAlarm(Date.now()+90*86400000);
    return answer({ok:true});
  }
  async alarm(){await this.storage.deleteAll();}
}
