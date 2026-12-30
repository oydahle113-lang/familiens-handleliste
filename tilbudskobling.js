(()=>{'use strict';const $=id=>document.getElementById(id);
const API='https://nemdeodlshebvzwfsafx.supabase.co',KEY='sb_publishable_K2Pc891HzHOQQUu70ras-A_VMMq8oxD';
let db=null,fid=null,request=0;
const check=r=>{if(r.error)throw r.error;return r.data;};
async function connect(){if(!window.supabase)throw Error('Supabase er ikke tilgjengelig.');if(!db)db=window.supabase.createClient(API,KEY);const user=check(await db.auth.getUser())?.user;if(!user)throw Error('Logg inn først.');const rows=check(await db.from('family_members').select('family_id').eq('user_id',user.id).limit(1));if(!rows?.length)throw Error('Familietilknytning mangler.');fid=rows[0].family_id;return user;}
const day=()=>new Date().toLocaleDateString('sv-SE');
const money=n=>Number(n).toLocaleString('nb-NO',{style:'currency',currency:'NOK'});
const norm=s=>String(s||'').trim().toLocaleLowerCase('nb-NO');
const button=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);return b;};
$('hunterApproveSave').addEventListener('click',async()=>{
 const b=$('hunterApproveSave'),msg=$('hunterApproveMessage');b.disabled=true;msg.textContent='⏳ Lagrer godkjent tilbud ...';
 try{const name=$('hunterProduct').value.trim(),price=Number($('hunterPrice').value),basis=$('hunterBasis').value,from=$('hunterFrom').value,until=$('hunterUntil').value,store=$('hunterStore').value,source=$('hunterSource').value.trim();
 if(!name||name.length>150||!$('hunterPrice').value||!Number.isFinite(price)||price<=0||price>100000)throw Error('Kontroller produktnavn og pris.');
 if(!from||!until||until<from)throw Error('Kontroller avisens gyldighetsdatoer.');
 if(!$('hunterConfirmed').checked)throw Error('Bekreft kontroll av dato og småskrift.');
 if(source&&!/^https:\/\//i.test(source))throw Error('Kildelenken må starte med https://');
 if(!confirm('Lagre kontrollert tilbud?\n'+name+' · '+money(price)+'/'+(basis==='kg'?'kg':'pakke')+'\n'+store+' · '+from+' til '+until+'\nOCR-tekst alene er ikke tilstrekkelig.'))return;
 await connect();check(await db.from('product_offers').insert({family_id:fid,product_name:name,offer_price:price,price_basis:basis,package_size:$('hunterSize').value.trim()||null,store,valid_from:from,valid_until:until,source_url:source||null}));
 msg.textContent='✅ Tilbud lagret. Det er nå søkbart fra handlelisten.';await search();
 }catch(e){msg.textContent='⚠️ '+(e.message||String(e));}finally{b.disabled=false;}
});
async function search(){const panel=$('flyerShopOffers'),name=$('name').value.trim(),id=++request;
 if(name.length<2){panel.hidden=true;return;}
 panel.hidden=false;panel.textContent='🔎 Søker godkjente avistilbud ...';
 try{await connect();const rows=check(await db.from('product_offers').select('*').eq('family_id',fid).lte('valid_from',day()).gte('valid_until',day()).limit(100))||[];
 if(id!==request)return;panel.replaceChildren();const matches=rows.filter(x=>norm(x.product_name)===norm(name));
 if(!matches.length){panel.textContent='Ingen godkjente, gyldige avistilbud med nøyaktig dette varenavnet.';return;}
 const title=document.createElement('strong');title.textContent='📰 Godkjente tilbud på '+name;panel.append(title);
 for(const x of matches){const row=document.createElement('div');row.className='row';const desc=document.createElement('p');desc.className='muted';desc.textContent=x.store+' · '+money(x.offer_price)+'/'+(x.price_basis==='kg'?'kg':'pakke')+' · gyldig til '+x.valid_until+(x.package_size?' · '+x.package_size:'');row.append(desc);
 row.append(button('✅ Bruk tilbud i skjemaet',()=>{if(!confirm('Bruke '+money(x.offer_price)+' hos '+x.store+'? Kontroller riktig vare, pakning og mengde.'))return;
 $('price').value=x.offer_price;$('unit').value=x.price_basis==='kg'?'kg':'stk';const select=$('store');let option=[...select.options].find(o=>norm(o.value)===norm(x.store));if(!option){option=new Option(x.store,x.store);select.add(option);}select.value=option.value;const note=document.createElement('p');note.className='muted';note.textContent='✅ Tilbudet er valgt. Trykk «Sjekk lager og legg til» for å lagre varen i handlelisten.';row.append(note);}));panel.append(row);}
 }catch(e){if(id===request)panel.textContent='⚠️ Avistilbud kunne ikke hentes: '+(e.message||String(e));}
}
let timer=null;$('name').addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(search,350);});
// Existing shopping items can be edited manually; do not silently overwrite saved prices.
})();