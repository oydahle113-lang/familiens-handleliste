/* 40.2.25.8 incremental patch for 40.2.25.7 */
(()=>{'use strict';
const $=id=>document.getElementById(id);
function init(){
 const list=$('hunterCandidates'),scan=$('hunterScan'),ai=$('hunterAI'),file=$('hunterFile');
 if(!list||!scan||!ai||!file)return;
 const wrap=document.createElement('details');wrap.id='compactOcr';wrap.className='card';wrap.open=false;
 const summary=document.createElement('summary');summary.textContent='📁 OCR-forslag (0) · trykk for å vise/skjule';
 const controls=document.createElement('div');controls.className='actions';
 const clear=document.createElement('button');clear.type='button';clear.textContent='🗑️ Tøm OCR-resultater';
 clear.addEventListener('click',()=>{if(!confirm('Fjerne OCR-forslag fra skjermen? Lagrede tilbud i Supabase beholdes.'))return;list.replaceChildren();summary.textContent='📁 OCR-forslag (0) · trykk for å vise/skjule';wrap.open=false;});
 controls.append(clear);list.parentNode.insertBefore(wrap,list);wrap.append(summary,controls,list);
 const observer=new MutationObserver(()=>{const n=list.querySelectorAll('.hunter-candidate').length;summary.textContent='📁 OCR-forslag ('+n+') · trykk for å vise/skjule';if(n)wrap.open=false;});observer.observe(list,{childList:true});
 const info=document.createElement('p');info.className='muted';info.textContent='AI-bilder skaleres ned før sending. Maks 3 bilder, ca. 1600 piksler på lengste side. 60 sekunders tidsgrense.';
 ai.insertAdjacentElement('afterend',info);
 // Intercept capture-phase click to prevent legacy request and use a bounded, compressed invocation.
 ai.addEventListener('click',async ev=>{
  ev.stopImmediatePropagation();ev.preventDefault();
  if(ai.disabled)return;
  const status=$('hunterMessage'),from=$('hunterFrom')?.value,until=$('hunterUntil')?.value,store=$('hunterStore')?.value,source=$('hunterSource')?.value.trim()||'';
  const files=[...file.files];if(!from||!until||until<from||!$('hunterConfirmed')?.checked){status.textContent='⚠️ Kontroller datoer og småskrift først.';return;}
  if(!files.length||files.length>3){status.textContent='⚠️ Velg 1–3 bilder.';return;}
  if(files.some(f=>!['image/png','image/jpeg','image/webp'].includes(f.type))){status.textContent='⚠️ Kun PNG, JPG og WebP.';return;}
  ai.disabled=true;const original=ai.textContent;ai.textContent='⏳ AI analyserer ...';status.textContent='⏳ Komprimerer bilder ...';
  const abort=new AbortController();const timer=setTimeout(()=>abort.abort(),60000);
  try{
   const images=[];
   for(const f of files){const bitmap=await createImageBitmap(f);try{const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));const c=document.createElement('canvas');c.width=Math.round(bitmap.width*scale);c.height=Math.round(bitmap.height*scale);c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);const data=c.toDataURL('image/jpeg',0.78).split(',')[1];images.push({mime_type:'image/jpeg',data});c.width=0;c.height=0;}finally{bitmap.close();}}
   const supabase=window.supabase;if(!supabase)throw Error('Supabase-biblioteket mangler.');
   // Reuse the same project configuration as the existing app, without exposing secret credentials.
   const scripts=[...document.scripts];const appScript=scripts.find(s=>s.src.includes('/app.js'));
   if(!appScript)throw Error('Appens hovedskript ble ikke funnet.');
   const url='https://nemdeodlshebvzwfsafx.supabase.co',key='sb_publishable_K2Pc891HzHOQQUu70ras-A_VMMq8oxD';
   const db=supabase.createClient(url,key);const auth=await db.auth.getUser();if(auth.error||!auth.data?.user)throw Error('Logg inn først.');
   const m=await db.from('family_members').select('family_id').eq('user_id',auth.data.user.id).limit(1);if(m.error||!m.data?.length)throw Error('Familietilknytning mangler.');
   status.textContent='✨ Sender '+images.length+' komprimerte bilder til Gemini ...';
   const session=await db.auth.getSession();const token=session.data?.session?.access_token;if(!token)throw Error('Innlogging utløpt.');
   const response=await fetch(url+'/functions/v1/analyze-flyer',{method:'POST',signal:abort.signal,headers:{'Content-Type':'application/json','Authorization':'Bearer '+token,'apikey':key},body:JSON.stringify({family_id:m.data[0].family_id,store,valid_from:from,valid_until:until,source_url:source||null,images})});
   const body=await response.json().catch(()=>({error:'Ugyldig svar fra funksjonen'}));if(!response.ok||body.error)throw Error(body.error||'HTTP '+response.status);
   const panel=$('hunterAiResults');panel.hidden=false;panel.replaceChildren();const heading=document.createElement('h3');heading.textContent='✨ Gemini-forslag ('+(body.count||0)+')';panel.append(heading);
   for(const x of body.items||[]){const p=document.createElement('p');p.textContent=x.product_name+' · '+Number(x.offer_price).toFixed(2)+' kr/'+(x.price_basis==='kg'?'kg':'pakke')+' · må kontrolleres';panel.append(p);}
   status.textContent='✅ AI-analyse fullført. '+(body.count||0)+' forslag lagret for familien. Kontroller før prisbruk.';
  }catch(e){status.textContent=e.name==='AbortError'?'⚠️ Analysen tok over 60 sekunder. Prøv med ett mindre bilde.':'⚠️ '+(e.message||String(e));}
  finally{clearTimeout(timer);ai.disabled=false;ai.textContent=original;}
 },true);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
