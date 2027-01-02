/* Familiens handleliste 40.2.25.14 - additive module, no changes to Gemini or OCR.
   Explicit API, to avoid guessing existing app's variable names.
   window.FamilyPriceHistory2514.init({supabase, familyId}) */
(()=>{'use strict';
let client=null,familyId=null;
const table='family_price_history_2514';
function init({supabase,familyId:fid}){if(!supabase||!fid)throw Error('Supabase-klient og familie-ID kreves');client=supabase;familyId=fid;return true;}
function ready(){if(!client||!familyId)throw Error('Prishistorikk er ikke koblet til innlogget familie');}
function validPrice(p){return Number.isFinite(Number(p))&&Number(p)>0;}
async function savePrice(p){ready();if(!p||!p.product_name||!p.store||!validPrice(p.price))throw Error('Produkt, butikk og gyldig pris kreves');
const source=['gemini','ocr','kassalapp','manual'].includes(p.source)?p.source:'manual';
const row={family_id:familyId,product_name:String(p.product_name).trim().slice(0,200),gtin:p.gtin||null,package_grams:p.package_grams||null,store:String(p.store).trim().slice(0,100),price:Number(p.price),unit_price:p.unit_price||null,price_basis:['package','kg','liter','piece'].includes(p.price_basis)?p.price_basis:'package',price_type:['offer','regular','unknown'].includes(p.price_type)?p.price_type:'unknown',source,confidence:p.confidence==='verified'?'verified':'unverified',observed_at:p.observed_at||new Date().toISOString(),valid_from:p.valid_from||null,valid_until:p.valid_until||null,source_ref:p.source_ref||null};
const {data,error}=await client.from(table).insert(row).select('id').single();if(error)throw error;return data;}
async function search({gtin,productName,limit=30}={}){ready();if(!gtin&&!productName)throw Error('Oppgi GTIN eller produktnavn');let q=client.from(table).select('product_name,gtin,package_grams,store,price,unit_price,price_basis,price_type,source,confidence,observed_at,valid_from,valid_until').eq('family_id',familyId).gte('observed_at',new Date(Date.now()-366*86400000).toISOString()).order('observed_at',{ascending:false}).limit(Math.min(100,Math.max(1,limit)));
if(gtin)q=q.eq('gtin',String(gtin));else q=q.ilike('product_name','%'+String(productName).replace(/[%_,]/g,'').slice(0,80)+'%');const {data,error}=await q;if(error)throw error;return (data||[]).map(r=>({...r,active_offer:r.price_type==='offer'&&r.confidence==='verified'&&!!r.valid_from&&!!r.valid_until&&new Date(r.valid_from+'T00:00:00Z')<=new Date()&&new Date(r.valid_until+'T23:59:59Z')>=new Date()}));}
window.FamilyPriceHistory2514={init,savePrice,search};
})();
