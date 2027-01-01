/* 40.2.25.10 - automatic cautious checks of archived flyer OCR candidates */
(()=>{'use strict';
const $=id=>document.getElementById(id);
const key='sb_publishable_K2Pc891HzHOQQUu70ras-A_VMMq8oxD',url='https://nemdeodlshebvzwfsafx.supabase.co';
const db=()=>window.supabase.createClient(url,key);
function evaluate(x){
 const p=Number(x.price),g=Number(x.package_grams),u=Number(x.unit_price),old=Number(x.before_price),basis=x.basis||'unknown',name=String(x.name||'');
 const reasons=[];if(!name||name.length<4)reasons.push('Produktnavn mangler');
 if(/orkla foods norge|stange,|prior, fryst|pr\.?\s*kg|\d+\s*g.*\d+\s*g/i.test(name))reasons.push('Mulig sammenblandet OCR-tekst');
 if(!Number.isFinite(p)||p<=0||p>5000)reasons.push('Ugyldig pris');
 if(basis!=='package'&&basis!=='kg')reasons.push('Ukjent prisgrunnlag');
 if(g>0&&u>0&&basis==='package'&&p>0){const calc=p*1000/g;if(Math.abs(calc-u)>Math.max(.10,u*.02))reasons.push('Kilopris stemmer ikke');}
 else reasons.push('Kilopris kan ikke kontrollregnes');
 if(old>0&&old<=p)reasons.push('Førpris er ikke høyere enn tilbudspris');
 return {status:reasons.length?'usikker':'matematisk kontrollert',reasons};
}
function init(){const root=$('hunter');if(!root)return;
 const box=document.createElement('details');box.className='card';const head=document.createElement('summary');head.textContent='🤖 Automatisk kvalitetskontroll av familiearkivet';
 const controls=document.createElement('div');controls.className='actions';const b=document.createElement('button');b.type='button';b.textContent='🔎 Kontroller lagrede forslag';const out=document.createElement('div');out.setAttribute('aria-live','polite');const desc=document.createElement('p');desc.className='muted';desc.textContent='Kontrollerer prisgrunnlag, kilopris, førpris og typiske OCR-feil. Ingen priser godkjennes automatisk. Ingen ny bildeanalyse kjøres.';
 controls.append(b);box.append(head,desc,controls,out);root.append(box);
 b.addEventListener('click',async()=>{b.disabled=true;out.textContent='⏳ Kontrollerer ...';try{
 const c=db(),auth=await c.auth.getUser();if(auth.error||!auth.data?.user)throw Error('Logg inn først');
 const m=await c.from('family_members').select('family_id').eq('user_id',auth.data.user.id).limit(1);if(m.error||!m.data?.length)throw Error('Fant ikke familie');
 const r=await c.from('family_flyer_archives_259').select('store,valid_from,valid_until,items').eq('family_id',m.data[0].family_id).order('updated_at',{ascending:false}).limit(30);if(r.error)throw r.error;
 out.replaceChildren();let checked=0,flagged=0;
 for(const archive of r.data||[]){const details=document.createElement('details'),sum=document.createElement('summary');sum.textContent=archive.store+' · '+archive.valid_from+' til '+archive.valid_until;details.append(sum);
 for(const x of (archive.items||[]).slice(0,150)){const v=evaluate(x);checked++;if(v.reasons.length)flagged++;const line=document.createElement('p');line.className='muted';line.textContent=(v.reasons.length?'🟠 ':'🟢 ')+(x.name||'Ukjent produkt')+' · '+(v.reasons.join('; ')||'Tallene stemmer, men produkt og annonse er ikke verifisert');details.append(line);}out.append(details);}
 const info=document.createElement('p');info.textContent=checked+' forslag kontrollert · '+flagged+' trenger mer kontroll · 0 automatisk godkjent';out.prepend(info);
 }catch(e){out.textContent='⚠️ '+(e.message||String(e));}finally{b.disabled=false;}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
