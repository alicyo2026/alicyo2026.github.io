'use strict';
const byId = id => document.getElementById(id);
const collections = ['Tout', 'URBAN', 'ORIGINAL', 'ARTISTIC', 'Recovery', 'Outerwear', 'Essentials', 'Performance', 'Signature', 'Shop the look', 'Lifestyle'];
const labels = {'Recovery':'RECOVERY','Outerwear':'Vestes','Essentials':'Accessoires','Performance':'Performance','Signature':'Signature','Shop the look':'Les ensembles'};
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
const matches = x => collection === 'Tout' || x.cat === collection || x.collection === collection;
const featured = x => Boolean(x.gallery);
const getRows = () => {
  const words = normalize(search.value).trim().split(/\s+/).filter(Boolean);
  return items.map((x,i)=>[x,i]).filter(([x]) => matches(x) && (ideas.checked || featured(x)) &&
    words.every(w=>normalize([x.name,x.ref,x.collection,labels[x.collection],x.desc].join(' ')).includes(w)));
};
function countRows(rows=getRows()) {
  count.textContent = rows.length + (rows.length === 1 ? ' référence' : ' références') + ' · ' + Object.keys(votes).length + ' avis';
}
function renderNav() {
  nav.innerHTML = collections.map(n=>`<button type="button" class="${collection===n?'active':''}" aria-pressed="${collection===n}" data-collection="${escape(n)}">${escape(labels[n]||n)}</button>`).join('');
}
function render() {
  const rows = getRows();
  countRows(rows);
  grid.innerHTML = rows.length ? rows.map(([x,i])=>{
    const concepts = !featured(x);
    const sizes = x.parts ?? (['Lifestyle','Outerwear','Recovery'].includes(x.cat) ? ['Taille'] : []);
    const options = ['XS','S','M','L','XL','XXL',...(x.collection==='Recovery' ? ['8 ans','10 ans','12 ans'] : [])];
    return `<article class="item ${concepts?'concept':''}" data-index="${i}" data-ref="${escape(x.ref||'')}">
      ${x.gallery ? `<button type="button" data-action="gallery" class="tile" aria-label="Agrandir : ${escape(x.name)}"><img src="${escape(x.gallery)}" loading="lazy" decoding="async" alt="Maquette ${escape(x.name)}"></button>` : '<div class="placeholder">CONCEPT À DÉVELOPPER</div>'}
      <small>${escape(labels[x.collection]||x.collection)}${x.ref?' · '+escape(x.ref):''}</small>
      <h3>${escape(x.name)}</h3>
      <span class="price">${x.price===null?'Prix à définir':euros(x.price)}</span>
      <p>${escape(x.desc)}</p>
      ${x.price!==null ? `<div class="sizes">${sizes.map(t=>`<label>${escape(t)}<select data-size>${options.map(z=>`<option>${z}</option>`).join('')}</select></label>`).join('')}</div>
      <button class="buy" data-action="add" type="button">Ajouter au panier test</button>` : ''}
      <select class="vote" aria-label="Avis Eloan sur ${escape(x.name)}" data-action="vote">${ratings.map(v=>`<option value="${v}" ${votes[cardKey(x,i)]===v?'selected':''}>${v||'Avis d’Eloan : à donner'}</option>`).join('')}</select>
    </article>`;
  }).join('') : '<p class="empty">Aucun modèle ici pour le moment. Essaie un autre filtre ou affiche les concepts.</p>';
}
function selectCollection(name) { collection=name; renderNav(); render(); }
nav.addEventListener('click',e=>{const b=e.target.closest('[data-collection]');if(b){selectCollection(b.dataset.collection);nav.querySelector('.active')?.focus();}});
search.addEventListener('input',render);
ideas.addEventListener('change',render);
document.querySelector('[data-featured]').addEventListener('click',()=>selectCollection('Recovery'));
grid.addEventListener('click',e=>{
  const action=e.target.closest('[data-action]'), card=action?.closest('[data-index]');
  if (!card) return;
  const x=items[Number(card.dataset.index)];
  if (action.dataset.action==='gallery') {
    byId('modal-title').textContent=x.name;
    const picture=byId('large'); picture.src=x.gallery; picture.alt='Maquette '+x.name;
    byId('open-original').href=x.gallery;
    modal.showModal();
  } else if (action.dataset.action==='add') {
    cart.push({x,sizes:[...card.querySelectorAll('[data-size]')].map(e=>e.value).join(' / ')});
    byId('qty').textContent=cart.length;
  }
});
grid.addEventListener('change',e=>{
  if(e.target.dataset.action!=='vote' || !ratings.includes(e.target.value)) return;
  const i=Number(e.target.closest('[data-index]').dataset.index), key=cardKey(items[i],i);
  if(e.target.value) votes[key]=e.target.value; else delete votes[key];
  try { localStorage.setItem(storageKey,JSON.stringify(votes)); } catch {}
  countRows();
});
byId('export').addEventListener('click',()=>{
  const text=items.map((x,i)=>(x.ref?x.ref+' · ':'')+x.name+' : '+(votes[cardKey(x,i)]||'À examiner')).join('\n');
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a'); link.href=url; link.download='Avis-Eloan.txt'; document.body.append(link); link.click(); link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
});
function drawCart() {
  basket.innerHTML=`<div class="dialog-head"><h2 id="basket-title">Panier de démonstration</h2><form method="dialog"><button>Fermer</button></form></div>
  ${cart.length?cart.map(({x,sizes},i)=>`<p>${escape(x.name)} ${escape(sizes)} · ${euros(x.price)} <button type="button" data-remove="${i}">Retirer</button></p>`).join(''):'<p>Le panier est vide.</p>'}
  <p>Total indicatif : ${euros(cart.reduce((s,c)=>s+c.x.price,0))}</p><p>Aucun paiement ni commande réelle.</p>`;
}
byId('open-cart').addEventListener('click',()=>{drawCart();basket.showModal();});
basket.addEventListener('click',e=>{if(e.target.dataset.remove!==undefined){cart.splice(Number(e.target.dataset.remove),1);byId('qty').textContent=cart.length;drawCart();}});
renderNav();
render();
