(()=>{'use strict';
const $=id=>document.getElementById(id),stores=['REMA 1000','KIWI','Coop Extra','Coop Obs','Coop Prix','MENY','SPAR','Joker','Bunnpris'];
const URL='https://nemdeodlshebvzwfsafx.supabase.co',KEY='sb_publishable_K2Pc891HzHOQQUu70ras-A_VMMq8oxD';
let db=null,familyId=null,flyers=[],busy=false,querySerial=0,ocrPages=[];
const norm=s=>String(s||'').toLocaleLowerCase('nb-NO').trim();
const day=()=>new Date().toLocaleDateString('sv-SE');
const check=r=>{if(r.error)throw r.error;return r.data;};
const say=s=>$('hunterMessage').textContent=s;
const money=n=>Number(n).toLocaleString('nb-NO',{style:'currency',currency:'NOK'});
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);return b;}
async function connect(){if(!window.supabase)throw Error('Supabase-biblioteket mangler.');if(!db)db=window.supabase.createClient(URL,KEY);const user=check(await db.auth.getUser())?.user;if(!user)throw Error('Logg inn først.');const rows=check(await db.from('family_members').select('family_id').eq('user_id',user.id).limit(1));if(!rows?.length)throw Error('Familietilknytning mangler.');familyId=rows[0].family_id;return user;}
async function task(b,label,fn){if(busy){say('⏳ En operasjon pågår.');return;}busy=true;const old=b.textContent;b.disabled=true;b.textContent=label;say(label);try{await fn();}catch(e){say('⚠️ '+(e.message||String(e)));console.error('Tilbudsjegeren',e);}finally{busy=false;b.disabled=false;b.textContent=old;}}
function statusCards(){const box=$('hunterStores');box.replaceChildren();for(const store of stores){const records=flyers.filter(f=>f.store===store),active=records.find(f=>f.confirmed&&f.valid_from<=day()&&f.valid_until>=day()),x=active||records[0],color=active?'green':x&&x.valid_from>day()?'orange':'red';const card=document.createElement('div');card.className='hunter-store '+color;const title=document.createElement('strong');title.textContent=(color==='green'?'🟢 ':color==='orange'?'🟠 ':'🔴 ')+store;const detail=document.createElement('small');detail.textContent=active?'Gyldig til '+active.valid_until:x&&x.valid_from>day()?'Starter '+x.valid_from:'Ingen gyldig avis registrert';card.append(title,detail);box.append(card);}}
async function reload(){await connect();flyers=check(await db.from('family_flyers').select('*').eq('family_id',familyId).order('created_at',{ascending:false}))||[];statusCards();say('✅ Status oppdatert. '+flyers.length+' avisregistreringer.');}
$('hunterReload').addEventListener('click',()=>task($('hunterReload'),'⏳ Henter ...',reload));
function validPeriod(){const from=$('hunterFrom').value,until=$('hunterUntil').value,source=$('hunterSource').value.trim();if(!from||!until||until<from)throw Error('Kontroller gyldighetsdatoene.');if(source&&!/^https:\/\//i.test(source))throw Error('Kildelenke må begynne med https://');if(!$('hunterConfirmed').checked)throw Error('Bekreft dato og småskrift først.');return {from,until,source};}
$('hunterSave').addEventListener('click',()=>task($('hunterSave'),'⏳ Lagrer avis ...',async()=>{const p=validPeriod(),user=await connect();check(await db.from('family_flyers').insert({family_id:familyId,store:$('hunterStore').value,valid_from:p.from,valid_until:p.until,source_url:p.source||null,confirmed:true,created_by:user.id}));await reload();say('✅ Avisstatus lagret. OCR-forslag må lagres separat.');}));
function loadOCR(){return new Promise((resolve,reject)=>{if(window.Tesseract)return resolve();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';s.onload=()=>window.Tesseract?resolve():reject(Error('OCR kunne ikke startes.'));s.onerror=()=>reject(Error('OCR-biblioteket kunne ikke lastes fra CDN.'));document.head.append(s);});}
// Conservative candidate extraction: line text with a nearby price, never silently approved.
function candidatesFrom(text,page){
 const lines=text.split(/\n/).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean),results=[];
 const pricePattern=/(?:^|\s)(\d{1,4})[,.](\d{2})(?:\s*(?:kr|pr\.?\s*kg))?/i;
 for(let i=0;i<lines.length;i++){
  const line=lines[i],match=line.match(pricePattern);if(!match)continue;
  const price=Number(match[1]+'.'+match[2]);if(price<=0||price>5000)continue;
  const neighborhood=[lines[i-2],lines[i-1],line.replace(match[0],''),lines[i+1],lines[i+2]].filter(Boolean);
  const names=neighborhood.filter(v=>/[a-zæøå]{4,}/i.test(v)&&!/^(før|pris|uke|gjelder|rema|pr\.?\s*kg|kr\b)/i.test(v));
  if(!names.length)continue;
  const name=names.sort((a,b)=>b.length-a.length)[0].slice(0,100);
  const context=neighborhood.join(' ');
  results.push({name,price,basis:/pr\.?\s*kg|per\s*kg|kr\s*\/\s*kg/i.test(context)?'kg':'unknown',page});
  if(results.length>=18)break;
 }
 return results;
}
async function tiles(file){
 const bitmap=await createImageBitmap(file);try{
  const W=bitmap.width,H=bitmap.height;
  // Whole image plus overlapping quarters: prices and product captions often sit in different regions.
  const regions=[{x:0,y:0,w:W,h:H}];
  if(W>=600&&H>=400){const w=Math.ceil(W*.58),h=Math.ceil(H*.58);for(const y of [0,H-h])for(const x of [0,W-w])regions.push({x,y,w,h});}
  return regions.map(r=>{const canvas=document.createElement('canvas');const scale=Math.min(2,2400/Math.max(r.w,r.h));canvas.width=Math.round(r.w*scale);canvas.height=Math.round(r.h*scale);const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,r.x,r.y,r.w,r.h,0,0,canvas.width,canvas.height);return canvas;});
 }finally{bitmap.close();}
}
function candidateCard(item){
 const box=document.createElement('div');box.className='hunter-candidate';
 const title=document.createElement('strong');title.textContent='🔎 Forslag fra side '+(item.page||'?')+' · kontroller annonse';box.append(title);
 function field(label,type,value){const l=document.createElement('label');l.textContent=label;const input=document.createElement('input');input.type=type;input.value=value??'';if(type==='number'){input.min='0';input.step='0.01';}box.append(l,input);return input;}
 const name=field('Produktnavn','text',item.name);name.maxLength=150;
 const price=field('Tilbudspris i kr (per pakke/stk, eller per kg for løsvekt)','number',item.price);
 const basis=document.createElement('select');[['unknown','Velg prisgrunnlag'],['package','Per pakke/stk'],['kg','Per kg (løsvekt)']].forEach(([v,t])=>basis.add(new Option(t,v)));basis.value=item.basis||'unknown';box.append(basis);
 const grams=field('Pakningsstørrelse i gram (valgfritt)','number',item.package_grams);
 const before=field('Førpris per pakke/stk i kr (valgfritt)','number',item.before_price);
 const unit=field('Oppgitt kilopris i kr/kg (valgfritt)','number',item.unit_price);
 const feedback=document.createElement('p');feedback.className='muted';feedback.setAttribute('aria-live','polite');box.append(feedback);
 function checkPrice(){const v=Number(price.value),g=Number(grams.value),u=Number(unit.value),old=Number(before.value);
  if(!price.value||v<=0||basis.value==='unknown'){feedback.textContent='⚪ Velg pris og prisgrunnlag.';return false;}
  if(grams.value&&g<=0){feedback.textContent='⚠️ Pakningsstørrelse må være over 0.';return false;}
  if(unit.value&&u<=0){feedback.textContent='⚠️ Kilopris må være over 0.';return false;}
  if(basis.value==='package'&&grams.value&&unit.value){const calc=v*1000/g,diff=Math.abs(calc-u);if(diff>Math.max(0.10,u*0.02)){feedback.textContent='🔴 Priskontroll feilet: '+v.toFixed(2)+' kr / '+g+' g = '+calc.toFixed(2)+' kr/kg, ikke '+u.toFixed(2)+' kr/kg. Rett tallene før lagring.';return false;}feedback.textContent='🟢 Kilopris kontrollert: '+calc.toFixed(2)+' kr/kg.';}
  else feedback.textContent='🟠 Ikke nok opplysninger til å kontrollregne kilopris. Kontroller originalannonsen.';
  if(before.value&&old<=v){feedback.textContent='⚠️ Førpris må være høyere enn tilbudspris.';return false;}
  if(before.value&&old>v)feedback.textContent+=' Besparelse: '+(old-v).toFixed(2)+' kr.';
  return true;
 }
 for(const el of [price,basis,grams,before,unit])el.addEventListener('input',checkPrice);checkPrice();
 box.append(button('💾 Lagre kontrollert forslag',async()=>{if(!checkPrice())return;try{const period=validPeriod();await connect();const n=name.value.trim(),v=Number(price.value);if(n.length<2||n.length>150||v>100000)throw Error('Kontroller produktnavn og pris.');if(!confirm('Har du kontrollert riktig produkt og pris mot originalannonsen?'))return;
 const row={family_id:familyId,store:$('hunterStore').value,product_name:n,offer_price:v,price_basis:basis.value,valid_from:period.from,valid_until:period.until,source_url:period.source||null,page_number:item.page||null,status:'suggested',package_grams:grams.value?Number(grams.value):null,before_price:before.value?Number(before.value):null,unit_price:unit.value?Number(unit.value):null};
 check(await db.from('flyer_offer_candidates').insert(row));feedback.textContent='✅ Lagret som forslag for familien. Godkjenn fra handlelisten før prisbruk.';
 }catch(e){feedback.textContent='⚠️ '+(e.message||String(e));}}));return box;
}
function showCandidates(items){const box=$('hunterCandidates');box.replaceChildren();const title=document.createElement('h3');title.textContent='Mulige produkttilbud ('+items.length+')';box.append(title);const note=document.createElement('p');note.className='muted';note.textContent='OCR kan koble feil pris til feil produkt. Kontroller hvert forslag mot originalbildet før lagring. Du kan også legge inn et manglende produkt manuelt.';box.append(note);for(const item of items.slice(0,35))box.append(candidateCard(item));box.append(button('➕ Legg inn manglende tilbudsforslag',()=>box.append(candidateCard({name:'',price:'',basis:'unknown',page:1}))));}
$('hunterScan').addEventListener('click',()=>task($('hunterScan'),'⏳ Leser bilder ...',async()=>{
 const files=[...$('hunterFile').files];if(!files.length)throw Error('Velg bilder først.');
 if(files.length>12||files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>8*1024*1024))throw Error('Maks 12 JPG/PNG/WebP, 8 MB per bilde.');
 await loadOCR();const worker=await window.Tesseract.createWorker('nor');const texts=[],items=[];
 try{for(let i=0;i<files.length;i++){
  const canvases=await tiles(files[i]);const segments=[];
  for(let k=0;k<canvases.length;k++){
   say('🔎 Bilde '+(i+1)+'/'+files.length+', område '+(k+1)+'/'+canvases.length);
   const result=await worker.recognize(canvases[k]);const text=result.data?.text||'';
   segments.push('OMRÅDE '+(k+1)+'\n'+text);items.push(...candidatesFrom(text,i+1));
   canvases[k].width=0;canvases[k].height=0;
  }
  texts.push('SIDE '+(i+1)+'\n'+segments.join('\n\n'));
 }}finally{await worker.terminate();}
 const unique=new Map();for(const item of items){const key=norm(item.name)+'|'+item.price+'|'+item.page;if(!unique.has(key))unique.set(key,item);}
 ocrPages=texts;$('hunterOcrText').value=texts.join('\n\n');$('hunterOcrDetails').hidden=false;
 showCandidates([...unique.values()]);$('hunterOcrStatus').textContent='OCR ferdig. '+unique.size+' usikre forslag. Sjekk hver pris mot originalbildet.';
 say('✅ Forbedret bildelesing ferdig. Ingen forslag er lagret automatisk.');
}));
$('hunterManual').addEventListener('click',()=>{
 const box=$('hunterCandidates');box.append(candidateCard({name:'',price:'',basis:'unknown',page:1}));
 box.lastElementChild.scrollIntoView({behavior:'smooth',block:'nearest'});
});
function matches(query,name){const q=norm(query),n=norm(name);if(q.length<3)return false;return n.includes(q)||q.split(/\s+/).filter(t=>t.length>=3).every(t=>n.includes(t));}
async function shopSearch(){const panel=$('flyerShopOffers'),name=$('name').value.trim(),seq=++querySerial;if(name.length<3){panel.hidden=true;return;}panel.hidden=false;panel.textContent='🔎 Søker avistilbud ...';try{await connect();const [approved,candidates]=await Promise.all([db.from('product_offers').select('*').eq('family_id',familyId).lte('valid_from',day()).gte('valid_until',day()).limit(200),db.from('flyer_offer_candidates').select('*').eq('family_id',familyId).eq('status','suggested').lte('valid_from',day()).gte('valid_until',day()).limit(200)]);const a=check(approved)||[],c=check(candidates)||[];if(seq!==querySerial)return;panel.replaceChildren();const relevant=[...a.map(x=>({...x,kind:'approved'})),...c.map(x=>({...x,kind:'suggested'}))].filter(x=>matches(name,x.product_name));if(!relevant.length){panel.textContent='Ingen gyldige, registrerte treff. Avisen kan være registrert uten at produktene er lest eller lagret som forslag.';return;}const heading=document.createElement('strong');heading.textContent='📰 Avistilbud og forslag ('+relevant.length+')';panel.append(heading);for(const x of relevant.slice(0,20)){const row=document.createElement('div');row.className='row';const text=document.createElement('p');text.className='muted';text.textContent=(x.kind==='suggested'?'🟠 OCR-forslag · ':'🟢 Godkjent · ')+x.product_name+' · '+money(x.offer_price)+'/'+(x.price_basis==='kg'?'kg':'pakke')+' · '+x.store+' · til '+x.valid_until;row.append(text);if(x.kind==='suggested'){row.append(button('✅ Kontroller og godkjenn',async()=>{if(!confirm('Er dette samme produkt som du skal kjøpe?\n'+x.product_name+'\n'+money(x.offer_price)+'/'+(x.price_basis==='kg'?'kg':'pakke')+'\n'+x.store+'\nKontroller mot avisen, inkludert dato og småskrift.'))return;try{await connect();check(await db.from('product_offers').insert({family_id:familyId,product_name:x.product_name,offer_price:x.offer_price,price_basis:x.price_basis,store:x.store,valid_from:x.valid_from,valid_until:x.valid_until,source_url:x.source_url||null}));check(await db.from('flyer_offer_candidates').update({status:'approved'}).eq('id',x.id).eq('family_id',familyId));await shopSearch();}catch(e){alert('Kunne ikke godkjenne: '+(e.message||String(e)));}}));}else{row.append(button('🛒 Bruk tilbud i skjemaet',()=>{if(!confirm('Bruk '+x.product_name+' til '+money(x.offer_price)+'/'+(x.price_basis==='kg'?'kg':'pakke')+'? Kontroller pakning og mengde.'))return;const sel=$('store');let option=[...sel.options].find(o=>norm(o.value)===norm(x.store));if(!option){option=new Option(x.store,x.store);sel.add(option);}sel.value=option.value;$('price').value=x.offer_price;$('unit').value=x.price_basis==='kg'?'kg':'stk';$('name').value=x.product_name;const info=document.createElement('p');info.className='muted';info.textContent='✅ Tilbud valgt. Trykk «Sjekk lager og legg til» for å lagre varen.';row.append(info);}));}panel.append(row);}}
catch(e){if(seq===querySerial)panel.textContent='⚠️ Kunne ikke hente tilbud: '+(e.message||String(e));}}
let timer;$('name').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(shopSearch,400);});

const sourceUrls=[['REMA 1000','https://www.rema.no/kampanjer/'],['KIWI','https://kiwi.no/kundeavis'],['Coop','https://kundeavis.coop.no/']];
for(const [store,url] of sourceUrls){const row=document.createElement('p');const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=store+' · åpne offisiell kundeavis ↗';row.append(a);$('hunterSources').append(row);}
async function fileData(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=()=>reject(Error('Kunne ikke lese bilde.'));r.readAsDataURL(file);});}
$('hunterAI').addEventListener('click',()=>task($('hunterAI'),'⏳ AI analyserer ...',async()=>{
 const period=validPeriod(),files=[...$('hunterFile').files];
 if(!files.length||files.length>3)throw Error('Velg 1–3 bilder per AI-analyse.');
 if(files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>3*1024*1024))throw Error('Bruk JPG/PNG/WebP, maks 3 MB per bilde.');
 await connect();const images=[];for(const file of files)images.push({mime_type:file.type,data:await fileData(file)});
 say('✨ Sender '+images.length+' bilde(r) til Gemini via Supabase ...');
 const {data,error}=await db.functions.invoke('analyze-flyer',{body:{family_id:familyId,store:$('hunterStore').value,valid_from:period.from,valid_until:period.until,source_url:period.source||null,images}});
 if(error)throw Error('Edge Function: '+(error.message||'ukjent feil')+'. Sjekk funksjonsloggene i Supabase.');
 if(data?.error)throw Error(data.error);
 const panel=$('hunterAiResults');panel.hidden=false;panel.replaceChildren();
 const heading=document.createElement('h3');heading.textContent=data.cached?'✅ Allerede analysert for familien':'✨ AI-analyse fullført';panel.append(heading);
 const info=document.createElement('p');info.className='muted';info.textContent=(data.count||0)+' tilbudsforslag er tilgjengelige for familien. AI-treff er ikke godkjente priser. Kontroller i handlelisten.';panel.append(info);
 for(const item of (data.items||[]).slice(0,30)){const line=document.createElement('p');line.textContent=item.product_name+' · '+money(item.offer_price)+'/'+(item.price_basis==='kg'?'kg':'pakke')+' · '+item.store;panel.append(line);}
 const review=document.createElement('p');review.className='muted';review.textContent='Tilbudene er foreløpige AI-forslag. Kontroller pakningspris og kilopris i annonsen før godkjenning.';panel.append(review);
 say('✅ AI-resultatet er lagret for hele familien. Søk etter varen under Handle.');
}));

setTimeout(()=>task($('hunterReload'),'⏳ Kobler til ...',reload),500);
})();