/* 40.2.25.13: private family flyer image archive. Does not intercept Gemini/OCR. */
(()=>{'use strict';
const $=id=>document.getElementById(id),URL='https://nemdeodlshebvzwfsafx.supabase.co',KEY='sb_publishable_K2Pc891HzHOQQUu70ras-A_VMMq8oxD';
const BUCKET='family-flyer-images';
function init(){const hunter=$('hunter'),files=$('hunterFile');if(!hunter||!files||$('flyerImageArchive13'))return;
const panel=document.createElement('details');panel.id='flyerImageArchive13';panel.className='card';
const heading=document.createElement('summary');heading.textContent='📷 Lagre originalbilder for familien';
const intro=document.createElement('p');intro.className='muted';intro.textContent='Lagrer de valgte avisbildene privat i Supabase Storage. Gemini-analysen fungerer som før og starter ikke automatisk. Bildene kan hentes igjen uten ny opplasting.';
const actions=document.createElement('div');actions.className='actions';
const save=document.createElement('button');save.type='button';save.textContent='💾 Lagre valgte bilder';
const load=document.createElement('button');load.type='button';load.textContent='🔄 Hent lagrede bilder';
const status=document.createElement('p');status.className='muted';status.setAttribute('aria-live','polite');
const list=document.createElement('div');actions.append(save,load);panel.append(heading,intro,actions,status,list);
const parent=files.closest('details')||hunter;parent.append(panel);
const db=()=>window.supabase.createClient(URL,KEY);
async function context(c){const auth=await c.auth.getUser();if(auth.error||!auth.data?.user)throw Error('Logg inn først');const m=await c.from('family_members').select('family_id').eq('user_id',auth.data.user.id).limit(1);if(m.error||!m.data?.length)throw Error('Fant ikke familietilknytning');return m.data[0].family_id;}
function edition(){const store=$('hunterStore')?.value||'',from=$('hunterFrom')?.value||'',until=$('hunterUntil')?.value||'';if(!store||!from||!until||until<from)throw Error('Velg butikk og gyldige datoer først');return {store,valid_from:from,valid_until:until};}
function showError(e){status.textContent='⚠️ '+(e.message||String(e));}
async function sha(file){const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');}
async function refresh(){const c=db(),family_id=await context(c),e=edition();const q=await c.from('family_flyer_images_2513').select('id,storage_path,original_name,created_at').eq('family_id',family_id).eq('store',e.store).eq('valid_from',e.valid_from).eq('valid_until',e.valid_until).order('created_at',{ascending:true}).limit(60);if(q.error)throw q.error;list.replaceChildren();const count=document.createElement('p');count.className='muted';count.textContent=(q.data||[]).length+' lagrede bilder for denne avisperioden';list.append(count);
for(const row of q.data||[]){const b=document.createElement('button');b.type='button';b.textContent='🖼️ Vis '+row.original_name;b.style.margin='4px';b.addEventListener('click',async()=>{b.disabled=true;try{const signed=await c.storage.from(BUCKET).createSignedUrl(row.storage_path,120);if(signed.error)throw signed.error;window.open(signed.data.signedUrl,'_blank','noopener,noreferrer');}catch(err){showError(err);}finally{b.disabled=false;}});list.append(b);}status.textContent='✅ Familiearkivet er hentet.';}
save.addEventListener('click',async()=>{save.disabled=true;try{if(!$('hunterConfirmed')?.checked)throw Error('Kontroller dato og småskrift først');const selected=[...files.files];if(!selected.length||selected.length>20)throw Error('Velg 1–20 bilder');const c=db(),family_id=await context(c),e=edition();let added=0,already=0;
for(const file of selected){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024||file.size===0)throw Error('Kun JPG/PNG/WebP på maks 8 MB per bilde');const digest=await sha(file);const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];const path=`${family_id}/${e.valid_from}/${digest}.${ext}`;
const exists=await c.from('family_flyer_images_2513').select('id').eq('family_id',family_id).eq('store',e.store).eq('valid_from',e.valid_from).eq('valid_until',e.valid_until).eq('sha256',digest).limit(1);if(exists.error)throw exists.error;if(exists.data?.length){already++;continue;}
const upload=await c.storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false});if(upload.error&&!/already exists|duplicate/i.test(upload.error.message))throw upload.error;
const insert=await c.from('family_flyer_images_2513').insert({...e,family_id,sha256:digest,storage_path:path,original_name:file.name.slice(0,180),mime_type:file.type,file_size:file.size});if(insert.error){if(insert.error.code==='23505'){already++;continue;}throw insert.error;}added++;}
await refresh();status.textContent=`✅ ${added} bilder lagret, ${already} fantes fra før. Gemini er ikke startet.`;
}catch(err){showError(err);}finally{save.disabled=false;}});
load.addEventListener('click',async()=>{load.disabled=true;try{await refresh();}catch(err){showError(err);}finally{load.disabled=false;}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
