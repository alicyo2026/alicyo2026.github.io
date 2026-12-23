'use strict';
const byId = id => document.getElementById(id);
const collections = ['Tout', 'Clean', 'Thermal', 'WarmUp', 'Cyclo-cross', 'RoadAero', 'Route', 'Aero', 'URBAN', 'ORIGINAL', 'ARTISTIC', 'Recovery', 'Outerwear', 'Essentials', 'Performance', 'Signature', 'Shop the look', 'Lifestyle'];
const labels = {Clean:'CX CLEAN',Thermal:'THERMAL',WarmUp:'WARM UP','Cyclo-cross':'MUD EDITION · CX','RoadAero':'ROAD AÉRO','Route':'ROUTE','Aero':'AÉRO','Recovery':'RECOVERY','Outerwear':'Vestes','Essentials':'Accessoires','Performance':'Performance','Signature':'Signature','Shop the look':'Les ensembles'};
const ratings = ['', 'Validé', 'À modifier', 'En réserve', 'Refusé'];
const normalize = value => String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const euros = n => new Intl.NumberFormat('fr-BE',{style:'currency',currency:'EUR'}).format(n);
const cardKey = (x,i) => x.ref || 'concept-'+i;
const storageKey = 'edVotesByReference';
const votes = Object.create(null);
try {
  const prior = JSON.parse(localStorage.getItem(storageKey) || 'null');
  const old = prior === null ? JSON.parse(localStorage.getItem('edVotes') || '{}') : {};
  items.forEach((x,i) => {
    const key = cardKey(x,i), val = (prior || {})[key] ?? (old || {})[i];
    if (ratings.includes(val) && val) votes[key] = val;
  });
  localStorage.setItem(storageKey,JSON.stringify(votes));
} catch {}
const nav = byId('nav'), grid = byId('grid'), count = byId('count');
const search = byId('model-search'), ideas = byId('show-concepts');
const modal = byId('modal'), basket = byId('basket');
const cart = [];
let collection = 'Tout';
const feedbackKey='edGuestFeedbackV1';
let feedback={name:'',general:'',notes:{}};
try {const saved=JSON.parse(localStorage.getItem(feedbackKey)||'null');if(saved&&typeof saved==='object'){feedback={name:String(saved.name||''),general:String(saved.general||''),notes:saved.notes&&typeof saved.notes==='object'?saved.notes:{}}}}catch{}
function saveFeedback(){try{localStorage.setItem(feedbackKey,JSON.stringify(feedback))}catch{}}
byId('reviewer-name').value=feedback.name;byId('general-feedback').value=feedback.general;
byId('reviewer-name').addEventListener('input',e=>{feedback.name=e.target.value;saveFeedback()});
byId('general-feedback').addEventListener('input',e=>{feedback.general=e.target.value;saveFeedback()});
const matches = x => collection === 'Tout' || x.cat === collection || x.range === collection || (x.collection === "RoadAero" && ["Route","Aero"].includes(collection)) || x.collection === collection;
const featured = x => Boolean(x.gallery);
const getRows = () => {
  const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
  return items.map((x,i)=>[x,i]).filter(([x]) => matches(x) && (ideas.checked || featured(x)) &&
    words.every(w=>normalize([x.name,x.ref,x.collection,labels[x.collection],x.range,labels[x.range],x.range?"cyclo-cross CX":"",x.desc,x.status].join(' ')).includes(w))).sort((a,b)=>(b[0].frame?2:Number(Boolean(b[0].newRelease)))-(a[0].frame?2:Number(Boolean(a[0].newRelease))));
};
function countRows(rows=getRows()) {
  count.textContent = rows.length + (rows.length === 1 ? ' référence' : ' références') + ' · ' + Object.keys(votes).length + ' avis';
}
function renderNav() {
  nav.innerHTML = collections.map(n=>`<button type="button" class="${collection===n?'active':''}" aria-pressed="${collection===n}" data-collection="${escape(n)}">${escape(labels[n]||n)}</button>`).join('');
}
function detailPhoto(x) {
  const [left,top,w,h] = x.frame;
  const src = escape(x.gallery);
  return `<svg class="detail-photo" role="img" aria-label="${escape(x.name)}" viewBox="0 0 ${w} ${h}" style="--max-photo:${68*w/h}dvh"><svg width="${w}" height="${h}" overflow="hidden"><image x="-${left}" y="-${top}" width="${x.sheetWidth}" height="${x.sheetHeight || (x.sheetWidth===1122?1402:1024)}" href="${src}"/></svg></svg>`;
}
function render() {
  const rows = getRows();
  countRows(rows);
  grid.innerHTML = rows.length ? rows.map(([x,i])=>{
    const concepts = !featured(x);
    const sizes = x.parts ?? (['Lifestyle','Outerwear','Recovery'].includes(x.cat) ? ['Taille'] : []);
    const options = ['XS','S','M','L','XL','XXL',...(x.collection==='Recovery' ? ['8 ans','10 ans','12 ans'] : [])];
    return `<article class="item ${concepts?'concept':''}" data-index="${i}" data-ref="${escape(x.ref||'')}">
      ${x.frame ? `<button type="button" class="tile focus-tile" data-action="gallery" aria-label="Agrandir ${escape(x.name)}">${detailPhoto(x)}</button>` : x.gallery ? `<button type="button" data-action="gallery" class="tile" aria-label="Agrandir : ${escape(x.name)}"><img src="${escape(x.gallery)}" loading="lazy" decoding="async" alt="Maquette ${escape(x.name)}"></button>` : '<div class="placeholder">CONCEPT À DÉVELOPPER</div>'}
      <small>${escape(labels[x.collection]||x.collection)}${x.ref?' · '+escape(x.ref):''}</small>
      <h3>${escape(x.name)}</h3>
      <span class="price">${x.price===null?'Prix à définir':euros(x.price)}</span>
      <p>${escape(x.desc)}</p>
      ${x.scene ? `<button type="button" class="scene" data-action="scene">Voir la course · ${escape(x.venue)}</button>` : ''}
      ${x.newRelease?`<span class="release-status">${escape(x.status)}</span>`:''}
      ${x.price!==null ? `<div class="sizes">${sizes.map(t=>`<label>${escape(t)}<select data-size>${options.map(z=>`<option>${z}</option>`).join('')}</select></label>`).join('')}</div>
      <button class="buy" data-action="add" type="button">Ajouter au panier test</button>` : ''}
      <select class="vote" aria-label="Votre avis sur ${escape(x.name)}" data-action="vote">${ratings.map(v=>`<option value="${v}" ${votes[cardKey(x,i)]===v?'selected':''}>${v||'Votre avis : à donner'}</option>`).join('')}</select>
      <details class="model-note" ${feedback.notes[cardKey(x,i)]?'open':''}><summary>Ajouter une remarque</summary><label class="sr-only" for="note-${i}">Remarque sur ${escape(x.name)}</label><textarea id="note-${i}" data-action="note" rows="2" maxlength="600" placeholder="Coupe, couleur, logo…">${escape(feedback.notes[cardKey(x,i)]||'')}</textarea></details>
    </article>`;
  }).join('') : '<p class="empty">Aucun modèle ici pour le moment. Essaie un autre filtre ou affiche les concepts.</p>';
}
function selectCollection(name) { collection=name; renderNav(); render(); }
nav.addEventListener('click',e=>{const b=e.target.closest('[data-collection]');if(b){selectCollection(b.dataset.collection);nav.querySelector('.active')?.focus();}});
search.addEventListener('input',render);
ideas.addEventListener('change',render);
document.querySelectorAll('[data-featured]').forEach(a=>a.addEventListener('click',()=>{search.value='';selectCollection(a.dataset.featured)}));
grid.addEventListener('click',e=>{
  const action=e.target.closest('[data-action]'), card=action?.closest('[data-index]');
  if (!card) return;
  const x=items[Number(card.dataset.index)];
  if (['gallery','scene'].includes(action.dataset.action)) {
    const scene=action.dataset.action==='scene';
    const src=scene ? x.scene : x.gallery;
    const crop=x.frame && !scene;
    byId('focus-photo').innerHTML=crop ? detailPhoto(x) : '';
    byId('modal-title').textContent=x.name;
    const picture=byId('large'); picture.style.display=crop?'none':'block'; picture.src=src; picture.alt='Maquette '+x.name;
    byId('open-original').href=src;
    byId('open-original').textContent=crop?'Ouvrir la planche complète':'Ouvrir l’image en grand';
    if(scene) byId('modal-title').textContent=x.venue+' · Illustration';
    modal.showModal();
  } else if (action.dataset.action==='add') {
    cart.push({x,sizes:[...card.querySelectorAll('[data-size]')].map(e=>e.value).join(' / ')});
    byId('qty').textContent=cart.length;
  }
});
grid.addEventListener('input',e=>{if(e.target.dataset.action!=='note')return;const i=Number(e.target.closest('[data-index]').dataset.index),key=cardKey(items[i],i);if(e.target.value.trim())feedback.notes[key]=e.target.value;else delete feedback.notes[key];saveFeedback()});
grid.addEventListener('change',e=>{
  if(e.target.dataset.action!=='vote' || !ratings.includes(e.target.value)) return;
  const i=Number(e.target.closest('[data-index]').dataset.index), key=cardKey(items[i],i);
  if(e.target.value) votes[key]=e.target.value; else delete votes[key];
  try { localStorage.setItem(storageKey,JSON.stringify(votes)); } catch {}
  countRows();
});
function feedbackText(){
const header=['ELOAN DISTRICT — Avis sur le showroom',feedback.name.trim()?'Prénom : '+feedback.name.trim():'','Remarque générale / piste fournisseur : '+(feedback.general.trim()||'—'),''];
const lines=items.map((x,i)=>({x,i,key:cardKey(x,i)})).filter(({key})=>votes[key]||feedback.notes[key]).map(({x,key})=>(x.ref?x.ref+' · ':'')+x.name+' : '+(votes[key]||'À examiner')+(feedback.notes[key]?' — '+feedback.notes[key]:''));
return [...header.filter((s,i)=>s||i===3),...lines,...(!lines.length?['Aucun avis individuel renseigné.']:[])].join('\n');
}
function downloadFeedback(){const url=URL.createObjectURL(new Blob([feedbackText()],{type:'text/plain;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='Avis-Eloan-District.txt';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
byId('export').addEventListener('click',downloadFeedback);
byId('share-feedback').addEventListener('click',async()=>{if(navigator.share){try{await navigator.share({title:'Avis ELOAN DISTRICT',text:feedbackText()});return}catch(e){if(e.name==='AbortError')return}}if(navigator.clipboard){try{await navigator.clipboard.writeText(feedbackText());byId('share-status').textContent='Avis copiés. Tu peux les coller dans un message.';return}catch{}}downloadFeedback()});
function drawCart() {
  basket.innerHTML=`<div class="dialog-head"><h2 id="basket-title">Panier de démonstration</h2><form method="dialog"><button>Fermer</button></form></div>
  ${cart.length?cart.map(({x,sizes},i)=>`<p>${escape(x.name)} ${escape(sizes)} · ${euros(x.price)} <button type="button" data-remove="${i}">Retirer</button></p>`).join(''):'<p>Le panier est vide.</p>'}
  <p>Total indicatif : ${euros(cart.reduce((s,c)=>s+c.x.price,0))}</p><p>Aucun paiement ni commande réelle.</p>`;
}
byId('open-cart').addEventListener('click',()=>{drawCart();basket.showModal();});
basket.addEventListener('click',e=>{if(e.target.dataset.remove!==undefined){cart.splice(Number(e.target.dataset.remove),1);byId('qty').textContent=cart.length;drawCart();}});
function openRange(){
  const target={'#clean':'Clean','#thermal':'Thermal','#warm-up':'WarmUp','#recovery':'Recovery','#mud':'Cyclo-cross','#road-aero':'RoadAero'}[location.hash];
  if(!target)return false;
  search.value='';selectCollection(target);byId('collections').scrollIntoView();return true;
}
window.addEventListener('hashchange',openRange);
if(!openRange()){renderNav();render();}
