/* v40.2.25.12: Gemini UI only; original analysis and Supabase writes unchanged */
(()=>{'use strict';const $=id=>document.getElementById(id);
function init(){const results=$('hunterAiResults');if(!results||$('compactGemini'))return;
const wrap=document.createElement('details');wrap.id='compactGemini';wrap.className='card';wrap.open=false;
const summary=document.createElement('summary');summary.textContent='✨ Gemini-forslag (0) · trykk for å vise/skjule';
const controls=document.createElement('div');controls.className='actions';
const clear=document.createElement('button');clear.type='button';clear.textContent='🗑️ Tøm Gemini-visning';
const help=document.createElement('p');help.className='muted';help.textContent='Skjul bevarer resultatene på skjermen. Tøm fjerner bare visningen, ikke lagrede forslag i Supabase. Hent dem fra «Gemini AI · Lagrede familieforslag».';
results.parentNode.insertBefore(wrap,results);wrap.append(summary,controls,help,results);controls.append(clear);
function count(){const heading=results.querySelector('h3')?.textContent||'';const n=heading.match(/\((\d+)\)/);return n?Number(n[1]):results.querySelectorAll('p').length;}
let last=0;
function refresh(){const n=results.hidden?0:count();summary.textContent='✨ Gemini-forslag ('+n+') · trykk for å vise/skjule';if(n>0&&last===0)wrap.open=false;last=n;}
clear.addEventListener('click',()=>{if(!results.hidden&&!confirm('Tømme Gemini-forslag fra skjermen? Lagrede forslag i Supabase beholdes.'))return;results.replaceChildren();results.hidden=true;wrap.open=false;refresh();});
new MutationObserver(refresh).observe(results,{childList:true,subtree:false,attributes:true,attributeFilter:['hidden']});refresh();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();})();
