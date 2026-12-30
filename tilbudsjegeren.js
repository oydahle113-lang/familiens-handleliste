(()=>{'use strict';
const el=id=>document.getElementById(id);
const stores=['REMA 1000','KIWI','Coop Extra','Coop Obs','Coop Prix','MENY','SPAR','Joker','Bunnpris'];
const API='https://nemdeodlshebvzwfsafx.supabase.co';
const KEY='sb_publishable_K2Pc891HzHOQQUu70ras-A_VMMq8oxD';
let client=null,familyId=null,flyers=[],working=false;
function status(text){el('hunterMessage').textContent=text;}
function today(){return new Date().toLocaleDateString('sv-SE');}
function showError(e){status('⚠️ '+(e?.message||String(e)));}
function requireOk(result){if(result.error)throw result.error;return result.data;}
async function connect(){
 if(!window.supabase?.createClient)throw Error('Supabase-biblioteket er ikke lastet.');
 if(!client)client=window.supabase.createClient(API,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 const auth=requireOk(await client.auth.getUser());if(!auth?.user)throw Error('Logg inn i appen før du bruker Tilbudsjegeren.');
 const rows=requireOk(await client.from('family_members').select('family_id').eq('user_id',auth.user.id).limit(1));
 if(!rows?.length)throw Error('Brukeren mangler familietilknytning.');
 familyId=rows[0].family_id;return auth.user;
}
function draw(){
 const box=el('hunterStores');box.replaceChildren();
 for(const store of stores){
  const records=flyers.filter(f=>f.store===store);
  const current=records.find(f=>f.confirmed&&f.valid_from<=today()&&f.valid_until>=today());
  const record=current||records[0];
  const color=current?'green':record&&record.valid_from>today()?'orange':'red';
  const card=document.createElement('div');card.className='hunter-card '+color;
  const name=document.createElement('strong');name.textContent=(color==='green'?'🟢 ':color==='orange'?'🟠 ':'🔴 ')+store;
  const note=document.createElement('small');note.textContent=current?'Gyldig til '+current.valid_until:record&&record.valid_from>today()?'Starter '+record.valid_from:record?'Utløpt eller ikke bekreftet':'Ingen gyldig avis registrert';
  card.append(name,note);
  if(record){const time=document.createElement('small');time.textContent='Registrert '+new Date(record.created_at).toLocaleString('nb-NO');card.append(time);
   if(record.source_url){const link=document.createElement('a');link.href=record.source_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Åpne kilde ↗';card.append(link);}
  }
  box.append(card);
 }
}
async function refresh(){
 await connect();flyers=requireOk(await client.from('family_flyers').select('*').eq('family_id',familyId).order('created_at',{ascending:false}))||[];
 draw();status('✅ Status oppdatert '+new Date().toLocaleTimeString('nb-NO')+'. '+flyers.length+' registreringer funnet.');
}
async function perform(button,caption,task){
 if(working){status('⏳ En kontroll pågår allerede. Prøv igjen om litt.');return;}
 working=true;const old=button.textContent;button.disabled=true;button.textContent=caption;status(caption);
 try{await task();}catch(e){showError(e);console.error('Tilbudsjegeren:',e);}finally{working=false;button.disabled=false;button.textContent=old;}
}
el('hunterReload').addEventListener('click',()=>perform(el('hunterReload'),'⏳ Henter status ...',refresh));
el('hunterSave').addEventListener('click',()=>perform(el('hunterSave'),'⏳ Lagrer avisstatus ...',async()=>{
 const store=el('hunterStore').value,from=el('hunterFrom').value,until=el('hunterUntil').value,source=el('hunterSource').value.trim();
 if(!from||!until||until<from)throw Error('Kontroller startdato og sluttdato.');
 if(source&&!/^https:\/\//i.test(source))throw Error('Kildelenken må begynne med https://');
 if(!el('hunterConfirmed').checked)throw Error('Kryss av for kontroll av dato og småskrift.');
 const user=await connect();
 requireOk(await client.from('family_flyers').insert({family_id:familyId,store,valid_from:from,valid_until:until,source_url:source||null,confirmed:true,created_by:user.id}));
 flyers=requireOk(await client.from('family_flyers').select('*').eq('family_id',familyId).order('created_at',{ascending:false}))||[];
 draw();el('hunterConfirmed').checked=false;
 status('✅ Lagret '+store+' ('+from+' til '+until+'). Bildene er ikke lagret.');
}));
// Initialization is isolated from the existing app, so an error in another feature cannot suppress button handlers.
setTimeout(()=>perform(el('hunterReload'),'⏳ Kobler til ...',refresh),400);
})();