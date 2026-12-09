/* SADIKH SERVICES — PWA hors connexion + synchronisation Supabase.
   Les saisies sont d'abord stockées localement. Synchronisation cloud après connexion.
*/
const DBKEY='sadikh_records_v1', CFGKEY='sadikh_supabase_cfg_v1';
window.addEventListener('error', function(e) {
  const info = document.getElementById('syncInfo');
  if (info) {
    info.textContent = 'ERREUR JAVASCRIPT : ' + e.message;
  }
});

window.addEventListener('unhandledrejection', function(e) {
  const info = document.getElementById('syncInfo');
  if (info) {
    info.textContent = 'ERREUR APPLICATION : ' +
      (e.reason?.message || String(e.reason));
  }
});
const VAPID_PUBLIC_KEY = 'BAit1stQ7qGz6WF59JSpoCB7eBN8nHfFwyZ0OX-SxkobTb9bXun5lBivkgyY1Hc5SDsqJxqS4Y1II6oZ9uxfjg';
const $=s=>document.querySelector(s);
const today=()=>new Date().toISOString().slice(0,10);
const modules={
 lots:{title:'Gestion des lots',fields:[['code','Code du lot','text',true],['date','Date d’arrivée','date',true],['breed','Souche','text'],['initial','Effectif initial','number'],['chickPrice','Prix poussin (FCFA)','number']]},
 sales:{title:'Enregistrer une vente',fields:[['date','Date','date',true],['lot','Code lot','text',true],['qty','Quantité vendue','number',true],['price','Prix unitaire (FCFA)','number',true],['customer','Client','text'],['phone','Téléphone','tel'],['payment','Paiement','select',false,['Espèces','Wave','Orange Money','Virement','Crédit','Autre']]]},
 expenses:{title:'Enregistrer une dépense',fields:[['date','Date','date',true],['lot','Code lot','text'],['category','Catégorie','select',false,['Aliment','Médicament','Transport','Main-d’œuvre','Eau/électricité','Entretien','Autre']],['description','Description','text',true],['amount','Montant (FCFA)','number',true]]},
 deaths:{title:'Enregistrer une mortalité',fields:[['date','Date','date',true],['lot','Code lot','text',true],['qty','Nombre mort','number',true],['cause','Cause / observation','text']]},
 vaccines:{title:'Suivi des vaccinations',fields:[['date','Date vaccination','date',true],['lot','Code lot','text',true],['age','Âge (jours)','number'],['vaccine','Vaccin / médicament','text',true],['target','Maladie ciblée','text'],['dose','Dose','text'],['route','Voie','select',false,['Eau de boisson','Oculaire','Nasale','Injection','Autre']],['treated','Effectif traité','number'],['nextDate','Prochaine date','date']]},
 stock:{title:'Gestion du stock',fields:[['date','Date','date',true],['product','Produit / article','text',true],['kind','Mouvement','select',false,['Entrée','Sortie']],['qty','Quantité','number',true],['unit','Unité','text'],['threshold','Seuil alerte','number']]},
 customers:{title:'Fichier clients',fields:[['name','Nom client','text',true],['phone','Téléphone','tel'],['address','Adresse / quartier','text'],['kind','Type client','text']]},
 directory:{title:'Annuaire des restaurants et traiteurs',fields:[['name','Nom du restaurant ou de la personne','text',true],['phone','Téléphone / WhatsApp','tel',true],['address','Adresse / quartier','text'],['specialty','Spécialités culinaires','text'],['service','Type de service','select',true,['Traiteur pour cérémonies','Livraison à domicile','Cuisine à domicile','Restaurant','Autre']],['price','Tarifs indicatifs (FCFA)','text'],['notes','Observations','text']]}
};
let current='lots';
function read(){try{return JSON.parse(localStorage.getItem(DBKEY)||'[]')}catch{return []}}
function write(a){localStorage.setItem(DBKEY,JSON.stringify(a));refreshStats()}
function cfg(){try{return JSON.parse(localStorage.getItem(CFGKEY)||'{}')}catch{return {}}}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function num(v){return Number(v||0)}
function fmt(v){return Math.round(v||0).toLocaleString('fr-FR')}
function addField(f){
 const [key,label,type,required,opts]=f;
 if(type==='select') return `<div class="field"><label for="${key}">${label}</label><select id="${key}" ${required?'required':''}><option value="">Choisir…</option>${(opts||[]).map(x=>`<option>${esc(x)}</option>`).join('')}</select></div>`;
 return `<div class="field"><label for="${key}">${label}</label><input id="${key}" type="${type}" ${required?'required':''} ${type==='date'?'value="'+today()+'"':''} ${type==='number'?'min="0" step="any"':''}></div>`;
}
function ageFromDate(dateValue){
 if(!dateValue) return null;
 const start=new Date(dateValue+'T00:00:00');
 if(Number.isNaN(start.getTime())) return null;
 const now=new Date(); now.setHours(0,0,0,0);
 const days=Math.max(0,Math.floor((now-start)/86400000));
 return {days,weeks:Math.floor(days/7),remaining:days%7};
}
function refreshLotAges() {
  const container = document.getElementById('lotAges');
  if (!container) return;

  const lots = visibleRecords()
    .filter(r => r.module === 'lots')
    .map(r => r.payload || {});

  if (!lots.length) {
    container.innerHTML = '<p>Aucun lot enregistré.</p>';
    return;
  }

  container.innerHTML = lots.map(lot => {
    const age = ageFromDate(lot.date);

    const ageText = age
      ? age.weeks + ' semaine(s) et ' +
        age.remaining + ' jour(s) — ' +
        age.days + ' jours au total'
      : 'Date non renseignée';

    return '<div class="hint">' +
      '<strong>' + esc(lot.code || 'Lot sans code') + '</strong>' +
      '<p>Effectif initial : ' + esc(lot.initial || 0) + '</p>' +
      '<p>Âge : ' + ageText + '</p>' +
      '</div>';
  }).join('');
}
function renderModule(key) {
  current = key;

  if (key === 'directory') {
    if (typeof window.renderMarketDirectory === 'function') {
      window.renderMarketDirectory();
    } else {
      document.querySelector('#view').innerHTML =
        '<h2>SADIKH MARCHÉ</h2>' +
        '<p>La fonction de l’annuaire est introuvable.</p>';
    }
    return;
  }

  const m = modules[key];

  if (!m) {
    document.querySelector('#view').innerHTML =
      '<p>Module introuvable : ' + esc(key) + '</p>';
    return;
  }
}
/* =====================================
   SADIKH MARCHE - ANNUAIRE PUBLIC
===================================== */

window.renderMarketDirectory = async function() {
  const container = document.querySelector('#view');

  if (!container) {
    console.error('Zone #view introuvable.');
    return;
  }

  container.innerHTML = `
    <section id="sadikhMarketDirectory"
      style="max-width:900px;margin:20px auto;padding:18px;
      background:#fff;color:#173f2a;border:1px solid #dce8df;
      border-radius:16px;font-family:Arial,sans-serif;">

      <h2>🛒 SADIKH MARCHÉ</h2>
      <p>Annuaire des vendeurs, restaurants et traiteurs</p>

      <input id="marketSearch" type="search"
        placeholder="Rechercher un nom, quartier ou localité..."
        style="width:100%;padding:12px;margin:10px 0;">

      <select id="marketCategory"
        style="width:100%;padding:12px;margin-bottom:12px;">
        <option value="">Toutes les catégories</option>
        <option value="vendeur">Vendeurs</option>
        <option value="revendeur">Revendeurs</option>
        <option value="restaurant">Restaurants</option>
        <option value="fast_food">Fast-foods</option>
        <option value="traiteur">Traiteurs</option>
        <option value="professionnel_avicole">Professionnels avicoles</option>
      </select>

      <div id="marketResults">Chargement...</div>

      <button type="button" id="marketReload"
        style="width:100%;padding:13px;margin-top:15px;
        background:#176b3a;color:white;border:0;border-radius:8px;">
        🔄 Actualiser l'annuaire
      </button>
    </section>
  `;

  const results = document.getElementById('marketResults');
  const search = document.getElementById('marketSearch');
  const category = document.getElementById('marketCategory');
  const reload = document.getElementById('marketReload');

  let professionals = [];

  function safe(value) {
    return String(value || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]);
  }

  function cleanNumber(value) {
    let n = String(value || '').replace(/\D/g, '');

    if (n.startsWith('00')) n = n.slice(2);
    if (n.startsWith('0')) n = '221' + n.slice(1);
    else if (n.length === 9) n = '221' + n;

    return n;
  }

  function display() {
    const term = search.value.trim().toLowerCase();
    const selected = category.value;

    const filtered = professionals.filter(p => {
      const content = [
        p.business_name,
        p.category,
        p.locality,
        p.neighborhood,
        p.description
      ].join(' ').toLowerCase();

      return content.includes(term) &&
        (!selected || p.category === selected);
    });

    if (!filtered.length) {
      results.innerHTML =
        '<p>Aucun professionnel approuvé trouvé.</p>';
      return;
    }

    results.innerHTML = filtered.map(p => {
      const phone = cleanNumber(p.phone);
      const whatsapp = cleanNumber(p.whatsapp || p.phone);

      return `
        <article style="padding:15px;margin:12px 0;
          border:1px solid #dce8df;border-radius:12px;">

          <h3>${safe(p.business_name)}</h3>
          <p><strong>Activité :</strong> ${safe(p.category)}</p>
          <p><strong>Localité :</strong> ${safe(p.locality)}</p>
          <p><strong>Quartier :</strong> ${safe(p.neighborhood || 'Non renseigné')}</p>
          <p><strong>Description :</strong> ${safe(p.description)}</p>
          <p><strong>Téléphone :</strong> ${safe(p.phone)}</p>

          ${phone ? `<a href="tel:${phone}">📞 Appeler</a>` : ''}
          ${whatsapp ? `
            <a href="https://wa.me/${whatsapp}"
              target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>` : ''}
        </article>
      `;
    }).join('');
  }

  async function loadProfessionals() {
    results.textContent = 'Chargement des professionnels...';
    reload.disabled = true;

    try {
      const sb = initClient();

      if (!sb) {
        throw new Error('Configurez la connexion Supabase.');
      }

      const { data, error } = await sb
        .from('professionals')
        .select('business_name,category,phone,whatsapp,locality,neighborhood,description')
        .eq('status', 'approved')
        .order('business_name', { ascending: true });

      if (error) throw error;

      professionals = data || [];
      display();

    } catch (error) {
      results.textContent = 'Erreur : ' + error.message;

    } finally {
      reload.disabled = false;
    }
  }

  search.addEventListener('input', display);
  category.addEventListener('change', display);
  reload.addEventListener('click', loadProfessionals);

  await loadProfessionals();
};

/* =====================================
   INITIALISATION
===================================== */

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() {
    refreshStats();
    updateNetworkStatus();
  });
} else {
  refreshStats();
  updateNetworkStatus();
}
