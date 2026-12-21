/* SADIKH SERVICES — PWA hors connexion + synchronisation Supabase.
   Les saisies sont d'abord stockées localement. Synchronisation cloud après connexion.
*/
const DBKEY='sadikh_records_v1', CFGKEY='sadikh_supabase_cfg_v1';
console.log('DIAGNOSTIC DONNEES:', localStorage.getItem(DBKEY));
console.log('DIAGNOSTIC STOCKAGE:', localStorage.getItem(DBKEY));
const VAPID_PUBLIC_KEY = 'BAit1stQ7qGz6WF59JSpoCB7eBN8nHfFwyZ0OX-SxkobTb9bXun5lBivkgyY1Hc5SDsqJxqS4Y1II6oZ9uxfjg';
const $=s=>document.querySelector(s);
const today=()=>new Date().toISOString().slice(0,10);
const modules={
 lots:{title:'Gestion des lots',fields:[['code','Code du lot','text',true],['date','Date d’arrivée','date',true],['breed','Souche','text'],['initial','Effectif initial','number'],['chickPrice','Prix poussin (FCFA)','number']]},
 sales:{title:'Enregistrer une vente',fields:[['date','Date','date',true],['lot','Code lot','text',true],['qty','Quantité vendue','number',true],['price','Prix unitaire (FCFA)','number',true],['customer','Client','text'],['phone','Téléphone','tel'],['payment','Paiement','select',false,['Espèces','Wave','Orange Money','Virement','Crédit','Autre']]]},
 expenses:{title:'Enregistrer une dépense',fields:[['date','Date','date',true],['lot','Code lot','text'],['category','Catégorie','select',false,['Aliment','Médicament','Transport','Main-d’œuvre','Eau/électricité','Entretien','Autre']],['description','Description','text',true],['amount','Montant (FCFA)','number',true]]},
 deaths:{title:'Enregistrer une mortalité',fields:[['date','Date','date',true],['lot','Code lot','text',true],['qty','Nombre mort','number',true],['cause','Cause / observation','text']]},
 vaccines:{title:'Suivi des vaccinations',fields:[['date','Date vaccination','date',true],['lot','Code lot','text',true],['age','Âge (jours)','number'],['vaccine','Vaccin / médicament','text',true],['target','Maladie ciblée','text'],['dose','Dose','text'],['route','Voie','select',false,['Eau de boisson','Oculaire','Nasale','Injection','Autre']],['treated','Effectif traité','number'],['nextDate','Prochaine date','date']]},
   growth:{
  title:'Croissance et consommation alimentaire',
  fields:[
   ['date','Date du relevé','date',true],
   ['lot','Code du lot','text',true],
   ['birdsPresent','Nombre de poulets vivants','number',true],
   ['feedKg','Aliment consommé (kg)','number',true],
   ['sampleCount','Nombre de poulets pesés','number'],
   ['avgWeight','Poids moyen mesuré (grammes)','number'],
   ['notes','Observations','text']
  ]
 },
 stock:{title:'Gestion du stock',fields:[['date','Date','date',true],['product','Produit / article','text',true],['kind','Mouvement','select',false,['Entrée','Sortie']],['qty','Quantité','number',true],['unit','Unité','text'],['threshold','Seuil alerte','number']]},
   orders:{
  title:'Commandes des clients',
  fields:[
    ['date','Date de commande','date',true],
    ['lot','Lot concerné','text',true],
    ['customer','Nom du client','text',true],
    ['phone','Téléphone / WhatsApp','tel',true],
    ['address','Adresse / quartier','text'],
    ['orderType','Type de commande','select',true,[
      'Poulets vivants',
      'Poulets abattus',
      'Poulets plumés et nettoyés',
      'Poulets découpés',
      'Poulets préparés'
    ]],
    ['qty','Quantité commandée (poulets)','number',true],
    ['price','Prix unitaire (FCFA)','number',true],
    ['deliveryDate','Date de livraison','date',true],
    ['deposit','Acompte versé (FCFA)','number'],
    ['payment','Mode de paiement','select',false,[
      'Espèces','Wave','Orange Money','Virement','Crédit','Autre'
    ]],
    ['status','État de la commande','select',true,[
      'En attente','Confirmée','En préparation','Prête','Livrée','Annulée'
    ]],
    ['notes','Observations','text']
  ]
},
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
/* SADIKH SERVICES — ALERTES SANITAIRES COBB 500 */

function renderHealthAlerts() {
  const target = document.getElementById('healthAlerts');
  if (!target) return;

  const lots = visibleRecords().filter(r => r.module === 'lots');

  if (!lots.length) {
    target.innerHTML = '<div class="empty">Aucun lot enregistré.</div>';
    return;
  }

  const checkpoints = [
    {start: 7, end: 10, name: 'Gumboro', type: 'Vérification du protocole vaccinal'},
    {start: 14, end: 16, name: 'Gumboro', type: 'Vérification du rappel'},
    {start: 18, end: 21, name: 'Newcastle / Bronchite', type: 'Vérification du protocole'},
    {start: 21, end: 24, name: 'Gumboro', type: 'Vérification vétérinaire'},
    {start: 28, end: 28, name: 'Newcastle', type: 'Évaluation du besoin de rappel'}
  ];

  const now = new Date();
  const month = now.getMonth() + 1;

  let season = 'Saison sèche';
  let seasonalAdvice = 'Surveiller la chaleur, l’eau disponible et la ventilation.';

  if (month >= 6 && month <= 10) {
    season = 'Saison des pluies';
    seasonalAdvice = 'Surveiller l’humidité, la litière et les signes de coccidiose.';
  } else if (month >= 3 && month <= 5) {
    season = 'Période chaude';
    seasonalAdvice = 'Renforcer la surveillance du stress thermique et de la déshydratation.';
  }

  const html = lots.map(record => {
    const p = record.payload || {};
    const age = ageFromDate(p.date);

    if (!age) {
      return '<article class="age-card"><strong>' +
        esc(p.code || 'Lot sans code') +
        '</strong><p>Date d’arrivée manquante.</p></article>';
    }

    const alerts = checkpoints.map(item => {
      let status = '';

      if (age.days < item.start) {
        status = 'À venir';
      } else if (age.days <= item.end) {
        status = 'À vérifier maintenant';
      } else {
        status = 'Période passée — vérifier le carnet';
      }

      return '<article class="age-card">' +
        '<strong>J' + item.start +
        (item.end !== item.start ? ' à J' + item.end : '') +
        ' — ' + item.name + '</strong>' +
        '<div>' + item.type + '</div>' +
        '<div class="muted">' + status + '</div>' +
        '</article>';
    }).join('');

    return '<article class="age-card">' +
      '<h3>' + esc(p.code || 'Lot sans code') +
      ' — J' + age.days + '</h3>' +
      '<p><strong>Calendrier sanitaire</strong></p>' +
      alerts +
      '<p><strong>Vigilance saisonnière : ' +
      season + '</strong></p>' +
      '<p>' + seasonalAdvice + '</p>' +
      '<p class="muted">Vaccins déclarés : aucun. ' +
      'Faire valider tout rattrapage par un vétérinaire. ' +
      'Vérifier également les documents du couvoir.</p>' +
      '</article>';
  }).join('');

  target.innerHTML = html;
}
function refreshLotAges(){
 const target=$('#lotAges'); if(!target) return;
 const lots=visibleRecords().filter(r=>r.module==='lots');
 if(!lots.length){target.innerHTML='<div class="empty">Aucun lot enregistré.</div>';return}
 target.innerHTML=lots.map(r=>{
  const p=r.payload||{},age=ageFromDate(p.date);
  const ageText=age?`${age.weeks} semaine(s) et ${age.remaining} jour(s)`:'Date d’arrivée non renseignée';
  const daysText=age?`${age.days} jour(s) au total`:'';
  return `<article class="age-card"><strong>${esc(p.code||'Lot sans code')}</strong><div class="age-value">${ageText}</div><div class="age-sub">${daysText}${p.breed?' • '+esc(p.breed):''}</div></article>`;
 }).join('');
}
function getPouletsDisponibles(codeLot) {
  const records = visibleRecords();

  const lot = records.find(r =>
    r.module === 'lots' &&
    String((r.payload || {}).code).trim() === String(codeLot).trim()
  );

  if (!lot) return 0;

  const initial = Number(lot.payload.initial || 0);

  const mortalites = records
    .filter(r => r.module === 'deaths' &&
      String(r.payload.lot || '').trim() === String(codeLot).trim())
    .reduce((sum, r) => sum + Number(r.payload.qty || 0), 0);

  const ventes = records
    .filter(r => r.module === 'sales' &&
      String(r.payload.lot || '').trim() === String(codeLot).trim())
    .reduce((sum, r) => sum + Number(r.payload.qty || 0), 0);

  const commandesReservees = records
    .filter(r => r.module === 'orders' &&
      String(r.payload.lot || '').trim() === String(codeLot).trim() &&
      ['Confirmée', 'En préparation', 'Prête'].includes(r.payload.status))
    .reduce((sum, r) => sum + Number(r.payload.qty || 0), 0);

  return Math.max(0, initial - mortalites - ventes - commandesReservees);
}
function renderModule(key) {
  current = key;

  if (key === 'directory') {
    window.renderMarketDirectory();
    return;
  }

  const m = modules[key];

  const data = visibleRecords()
    .filter(x => x.module === key)
    .sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || '')
    );

  $('#view').innerHTML =
    `<h2>${m.title}</h2>
    <form id="entryForm">
      <div class="form-grid">${m.fields.map(addField).join('')}</div>
      <div class="actions">
        <button class="primary" type="submit">Enregistrer</button>
        <button class="secondary" type="reset">Effacer le formulaire</button>
      </div>
    </form>

    ${key === 'orders' ? `
      <div id="orderStockInfo"
        style="padding:12px;margin:12px 0;background:#eef7ee;border-radius:10px;color:#173f2a;">
        Saisis le code du lot pour connaître les poulets disponibles.
      </div>
    ` : ''}

    <h3>Historique (${data.length})</h3>
    ${renderTable(key, data)}`;

  // Enregistrement des données
  $('#entryForm').addEventListener('submit', e => {
    e.preventDefault();

    const payload = {};
    m.fields.forEach(f => {
      payload[f[0]] = $('#' + f[0]).value;
    });

    if (key === 'orders') {
      const reserves = ['Confirmée', 'En préparation', 'Prête'];

      if (reserves.includes(payload.status)) {
        const disponible = getPouletsDisponibles(payload.lot);
        const quantite = Number(payload.qty || 0);

        if (quantite <= 0 || quantite > disponible) {
          alert('Stock insuffisant. Disponible : ' + disponible);
          return;
        }
      }
    }

    const records = read();

    records.push({
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now()) + Math.random(),
      module: key,
      payload,
      createdAt: new Date().toISOString(),
      synced: false
    });

    write(records);
    renderModule(key);

    const syncInfo = $('#syncInfo');
    if (syncInfo) {
      syncInfo.textContent =
        'Enregistré sur cet appareil. En attente de synchronisation.';
    }
  });

  // Affichage du stock disponible
  if (key === 'orders') {
    const lotInput = $('#lot');
    const info = $('#orderStockInfo');

    function updateOrderStock() {
      const lot = lotInput.value.trim();

      if (!lot) {
        info.textContent = 'Saisis le code du lot.';
        return;
      }

      const disponible = getPouletsDisponibles(lot);

      info.innerHTML =
        '<b>🐔 Poulets disponibles :</b> ' +
        disponible +
        ' poulet(s) pour le lot ' + esc(lot);
    }

    lotInput.addEventListener('input', updateOrderStock);
  }
}
    function updateOrderStock() {
      const lot = lotInput.value.trim();

      if (!lot) {
        info.textContent = 'Saisis le code du lot.';
        return;
      }

      const disponible = getPouletsDisponibles(lot);

      info.innerHTML =
        '<b>🐔 Poulets disponibles :</b> ' +
        disponible +
        ' poulet(s) pour le lot ' + esc(lot);
    }

    lotInput.addEventListener('input', updateOrderStock);
  }
}
  function updateOrderStock() {
    const lot = lotInput.value.trim();

    if (!lot) {
      info.textContent = 'Saisis le code du lot.';
      return;
    }

    const disponible = getPouletsDisponibles(lot);

    info.innerHTML =
      '<b>🐔 Poulets disponibles :</b> ' +
      disponible +
      ' poulet(s) pour le lot ' + esc(lot);
  }

  lotInput.addEventListener('input', updateOrderStock);
}
    const payload={};
    m.fields.forEach(f=>payload[f[0]]=$('#'+f[0]).value);
    const records=read();
    records.push({
      id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random(),
      module:key,
      payload,
      createdAt:new Date().toISOString(),
      synced:false
    });
    write(records);
    renderModule(key);
    $('#syncInfo').textContent='Enregistré sur cet appareil. En attente de synchronisation.';
  });
}
// Références indicatives Cobb 500 tout venant
const COBB500 = [
 {day:1,weight:42,feed:0},
 {day:7,weight:202,feed:180},
 {day:14,weight:570,feed:588},
 {day:20,weight:1029,feed:1195},
 {day:21,weight:1116,feed:1320},
 {day:28,weight:1783,feed:2359},
 {day:35,weight:2521,feed:3635},
 {day:40,weight:3062,feed:4663}
];

// Interpolation entre deux âges de référence
function getCobbReference(day){
 day=Math.max(1,Math.min(40,Number(day)||1));
 let i=COBB500.findIndex(x=>x.day>=day);
 if(i<0)i=COBB500.length-1;
 if(i===0)return COBB500[0];

 const a=COBB500[i-1],b=COBB500[i];
 const ratio=(day-a.day)/(b.day-a.day);

 return {
  weight:Math.round(a.weight+(b.weight-a.weight)*ratio),
  feed:Math.round(a.feed+(b.feed-a.feed)*ratio)
 };
}

function renderTable(key, data) {
  if (!data.length) {
    return '<div class="empty">Aucune donnée enregistrée pour le moment.</div>';
  }

  return '<div class="table-wrap"><table><thead><tr><th>Informations</th><th>Actions</th></tr></thead><tbody>' +
    data.map(r => {
      const id = String(r.id);
      const p = r.payload || {};
      let infos = '';

      if (key === 'orders') {
        const total = Number(p.qty || 0) * Number(p.price || 0);
        const deposit = Number(p.deposit || 0);
        const remaining = Math.max(0, total - deposit);

        infos =
          '<b>Client :</b> ' + esc(p.customer || '') + '<br>' +
          '<b>Téléphone :</b> ' + esc(p.phone || '') + '<br>' +
          '<b>Type :</b> ' + esc(p.orderType || '') + '<br>' +
          '<b>Quantité :</b> ' + esc(p.qty || 0) + ' poulet(s)<br>' +
          '<b>Prix unitaire :</b> ' + esc(p.price || 0) + ' FCFA<br>' +
          '<b>Montant total :</b> ' + total.toLocaleString('fr-FR') + ' FCFA<br>' +
          '<b>Acompte :</b> ' + deposit.toLocaleString('fr-FR') + ' FCFA<br>' +
          '<b>Reste à payer :</b> ' + remaining.toLocaleString('fr-FR') + ' FCFA<br>' +
          '<b>Livraison :</b> ' + esc(p.deliveryDate || '') + '<br>' +
          '<b>Statut :</b> ' + esc(p.status || 'En attente');
      } else {
        infos = Object.entries(p)
          .filter(([k]) => k !== '_deleted')
          .map(([k, v]) => '<b>' + esc(k) + '</b> : ' + esc(v))
          .join('<br>');
      }

      const whatsapp =
        (key === 'directory' || key === 'orders') && p.phone
          ? '<a href="https://wa.me/221' +
            String(p.phone).replace(/\D/g, '').replace(/^221/, '').replace(/^0/, '') +
            '" target="_blank" rel="noopener" style="display:inline-block;background:#168b45;color:white;padding:9px 14px;border-radius:8px;text-decoration:none;font-weight:bold;margin:4px">WhatsApp</a> '
          : '';

      return '<tr><td>' + infos + '</td><td>' + whatsapp +
        '<button onclick="window.editRecord(\'' + esc(key) + '\',\'' + esc(id) + '\')">Modifier</button> ' +
        '<button onclick="window.deleteRecord(\'' + esc(key) + '\',\'' + esc(id) + '\')">Supprimer</button>' +
        '</td></tr>';
    }).join('') +
    '</tbody></table></div>';
}
function editRecord(key, id) {
  const data = read();

  const item = data.find(r =>
    String(r.id) === String(id) && r.module === key && !r.deleted
  );

  if (!item) {
    alert('Enregistrement introuvable.');
    return;
  }

  const oldValues = { ...(item.payload || {}) };
  const values = { ...oldValues };

  for (const [name, label] of modules[key].fields) {
    const answer = prompt('Modifier ' + label, values[name] ?? '');

    if (answer === null) {
      alert('Modification annulée.');
      return;
    }

    values[name] = answer;
  }

  if (key === 'orders') {
    const qty = Number(values.qty || 0);

    if (!Number.isFinite(qty) || qty <= 0) {
      alert('La quantité doit être supérieure à zéro.');
      return;
    }

    if (!values.lot || !values.lot.trim()) {
      alert('Veuillez indiquer le lot concerné.');
      return;
    }

    const reservedStatuses = ['Confirmée', 'En préparation', 'Prête'];
    const mustCheckStock =
      reservedStatuses.includes(values.status) ||
      values.status === 'Livrée';

    if (mustCheckStock) {
      let disponible = getPouletsDisponibles(values.lot);

      // Réintégrer temporairement l'ancienne réservation
      // si elle appartient au même lot.
      if (
        String(oldValues.lot).trim() === String(values.lot).trim() &&
        reservedStatuses.includes(oldValues.status)
      ) {
        disponible += Number(oldValues.qty || 0);
      }

      // Réintégrer temporairement l'ancienne vente liée
      // si la commande était déjà livrée.
      const ancienneVente = data.find(r =>
        r.module === 'sales' &&
        !r.deleted &&
        String((r.payload || {}).orderId || '') === String(id)
      );

      if (
        ancienneVente &&
        String(oldValues.lot).trim() === String(values.lot).trim()
      ) {
        disponible += Number(ancienneVente.payload.qty || 0);
      }

      if (qty > disponible) {
        alert(
          'Stock insuffisant pour le lot ' + values.lot +
          '. Disponible : ' + disponible +
          ' poulet(s).'
        );
        return;
      }
    }
  }

  let updated = data.map(r =>
    String(r.id) === String(id) && r.module === key
      ? { ...r, payload: values, synced: false }
      : r
  );

  if (key === 'orders') {
    const venteIndex = updated.findIndex(r =>
      r.module === 'sales' &&
      !r.deleted &&
      String((r.payload || {}).orderId || '') === String(id)
    );

    if (values.status === 'Livrée') {
      const ventePayload = {
        date: values.deliveryDate || values.date,
        lot: values.lot,
        qty: Number(values.qty),
        price: Number(values.price || 0),
        customer: values.customer || '',
        phone: values.phone || '',
        payment: values.payment || '',
        orderId: String(id)
      };

      if (venteIndex >= 0) {
        updated[venteIndex] = {
          ...updated[venteIndex],
          payload: ventePayload,
          synced: false
        };
      } else {
        updated.push({
          id: crypto.randomUUID
            ? crypto.randomUUID()
            : String(Date.now()) + Math.random(),
          module: 'sales',
          payload: ventePayload,
          createdAt: new Date().toISOString(),
          synced: false
        });
      }
    } else if (venteIndex >= 0) {
      updated[venteIndex] = {
        ...updated[venteIndex],
        deleted: true,
        synced: false
      };
    }
  }

  write(updated);
  renderModule(key);

  alert(
    key === 'orders'
      ? 'Commande modifiée. Stock et ventes mis à jour.'
      : 'Modification enregistrée.'
  );
}

window.editRecord = editRecord;
function deleteRecord(key, id) {
  if (!confirm('Confirmer la suppression ?')) return;

  const data = read();

  const item = data.find(r =>
    String(r.id) === String(id) && r.module === key
  );

  if (!item) {
    alert('Enregistrement introuvable.');
    return;
  }

  const updated = data.map(r => {
    // Suppression logique de la commande ou de l'enregistrement
    if (String(r.id) === String(id) && r.module === key) {
      return { ...r, deleted: true, synced: false };
    }

    // Si une vente est liée à cette commande, elle est aussi annulée
    if (
      key === 'orders' &&
      r.module === 'sales' &&
      String((r.payload || {}).orderId || '') === String(id)
    ) {
      return { ...r, deleted: true, synced: false };
    }

    return r;
  });

  write(updated);
  renderModule(key);

  alert('Suppression effectuée. Le stock sera recalculé. Synchronisez pour envoyer le changement au cloud.');
}

window.deleteRecord = deleteRecord;
function renderGps(){
 current='gps';
 $('#view').innerHTML=`<h2>GPS – Services à proximité</h2>
 <p class="muted">Autorisez la localisation du téléphone pour rechercher les services autour de vous. Une connexion Internet est nécessaire.</p>
 <div class="gps-controls"><div class="field"><label for="gpsCategory">Type de service</label><select id="gpsCategory"><option value="all">Tous les services</option><option value="restaurant">Restaurants et traiteurs</option><option value="pharmacy">Pharmacies</option><option value="hotel">Hôtels</option><option value="market">Marchés et commerces</option><option value="fuel">Stations-service</option><option value="bank">Banques et services financiers</option></select></div><button id="gpsSearch" class="primary">Me localiser</button></div>
 <div class="hint">Le GPS sert uniquement à centrer la recherche autour de votre position. La recherche utilise OpenStreetMap.</div>
 <p id="gpsInfo" class="muted">Appuyez sur « Me localiser » pour commencer.</p><div id="gpsMap"></div><div id="gpsResults" class="gps-results"></div>`;
 $('#gpsSearch').addEventListener('click',searchNearby);
}
function haversineKm(lat1,lon1,lat2,lon2){
 const rad=x=>x*Math.PI/180,R=6371;
 const dLat=rad(lat2-lat1),dLon=rad(lon2-lon1);
 const a=Math.sin(dLat/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;
 return 2*R*Math.asin(Math.sqrt(a));
}
function categoryQuery(category){
 const common='node(around:5000,{LAT},{LON})[name];way(around:5000,{LAT},{LON})[name];relation(around:5000,{LAT},{LON})[name];';
 const filters={
  all:'node(around:5000,{LAT},{LON})[name][~"^(amenity|shop|tourism|leisure)$"~"."];way(around:5000,{LAT},{LON})[name][~"^(amenity|shop|tourism|leisure)$"~"."];',
  restaurant:'node(around:5000,{LAT},{LON})[amenity~"restaurant|fast_food|cafe"];way(around:5000,{LAT},{LON})[amenity~"restaurant|fast_food|cafe"];',
  pharmacy:'node(around:5000,{LAT},{LON})[amenity=pharmacy];way(around:5000,{LAT},{LON})[amenity=pharmacy];',
  hotel:'node(around:5000,{LAT},{LON})[tourism~"hotel|guest_house|hostel"];way(around:5000,{LAT},{LON})[tourism~"hotel|guest_house|hostel"];',
  market:'node(around:5000,{LAT},{LON})[shop];way(around:5000,{LAT},{LON})[shop];node(around:5000,{LAT},{LON})[amenity=marketplace];way(around:5000,{LAT},{LON})[amenity=marketplace];',
  fuel:'node(around:5000,{LAT},{LON})[amenity=fuel];way(around:5000,{LAT},{LON})[amenity=fuel];',
  bank:'node(around:5000,{LAT},{LON})[amenity~"bank|atm|bureau_de_change"];way(around:5000,{LAT},{LON})[amenity~"bank|atm|bureau_de_change"];'
 };
 return '[out:json][timeout:25];('+filters[category]+');out center tags;';
}
function labelFor(tags){
 const v=tags.amenity||tags.shop||tags.tourism||tags.leisure||'Service';
 const labels={restaurant:'Restaurant',fast_food:'Restauration rapide',cafe:'Café',pharmacy:'Pharmacie',hotel:'Hôtel',guest_house:'Maison d’hôtes',hostel:'Auberge',marketplace:'Marché',fuel:'Station-service',bank:'Banque',atm:'Distributeur',bureau_de_change:'Change'};
 return labels[v]||String(v).replaceAll('_',' ');
}
async function searchNearby(){
 const info=$('#gpsInfo'),results=$('#gpsResults'),map=$('#gpsMap'),category=$('#gpsCategory').value;
 if(!navigator.geolocation){info.textContent='La géolocalisation n’est pas disponible sur ce navigateur.';return}
 if(!navigator.onLine){info.textContent='Connectez-vous à Internet pour rechercher les services à proximité.';return}
 info.textContent='Recherche de votre position GPS…';results.innerHTML='';map.innerHTML='';
 navigator.geolocation.getCurrentPosition(async pos=>{
  const lat=pos.coords.latitude,lon=pos.coords.longitude;
  info.textContent='Position obtenue. Recherche des services dans un rayon de 5 km…';
  const query=categoryQuery(category).replaceAll('{LAT}',String(lat)).replaceAll('{LON}',String(lon));
  try{
   const response=await fetch('https://ovp.dresel.systems/api-af/interpreter',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:query});
   if(!response.ok) throw new Error('Le service de carte ne répond pas ('+response.status+').');
   const json=await response.json();
   const found=(json.elements||[]).map(el=>{
    const tags=el.tags||{},p=el.center||el;
    if(typeof p.lat!=='number'||typeof p.lon!=='number') return null;
    return {name:tags.name||'Service sans nom',kind:labelFor(tags),lat:p.lat,lon:p.lon,distance:haversineKm(lat,lon,p.lat,p.lon),address:[tags['addr:street'],tags['addr:city']].filter(Boolean).join(', ')};
   }).filter(Boolean).sort((a,b)=>a.distance-b.distance);
   if(!found.length){info.textContent='Aucun résultat trouvé dans un rayon de 5 km. Essayez une autre catégorie ou élargissez la recherche plus tard.';return}
   info.textContent=found.length+' résultat(s) trouvé(s) dans un rayon d’environ 5 km.';
   results.innerHTML=found.slice(0,40).map(p=>`<article class="gps-item"><strong>${esc(p.name)}</strong><div class="gps-meta">${esc(p.kind)} • ${p.distance<1?Math.round(p.distance*1000)+' m':p.distance.toFixed(1).replace('.',',')+' km'}${p.address?' • '+esc(p.address):''}</div><a class="gps-link" href="https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=17/${p.lat}/${p.lon}" target="_blank" rel="noopener">Voir sur la carte</a></article>`).join('');
   const delta=0.04;
   const bbox=[lon-delta,lat-delta,lon+delta,lat+delta].join('%2C');
   map.innerHTML=`<iframe class="gps-map" title="Carte des services à proximité" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}"></iframe>`;
  }catch(err){info.textContent='Impossible de charger les résultats : '+err.message+'. Réessayez avec une bonne connexion Internet.'}
 },err=>{
  const messages={1:'Autorisation GPS refusée. Autorisez la localisation dans les paramètres du navigateur.',2:'Position GPS indisponible. Activez la localisation du téléphone.',3:'La recherche GPS a pris trop de temps. Réessayez.'};
  info.textContent=messages[err.code]||'Erreur de localisation.';
 },{enableHighAccuracy:true,timeout:20000,maximumAge:60000});
}
function renderSettings(){
 const c=cfg();

 $('#view').innerHTML=`
 <h2>Connexion Supabase</h2>
 <p class="muted">Saisissez l’URL et la clé publique du projet SEN POULAILLER. Ne saisissez jamais la clé service_role ici.</p>

 <form id="cfgForm">
 <div class="form-grid">
 <div class="field full">
 <label>URL du projet Supabase</label>
 <input id="sbUrl" type="url" placeholder="https://xxxx.supabase.co" value="${esc(c.url||'')}">
 </div>
 <div class="field full">
 <label>Clé publique (anon / publishable)</label>
 <textarea id="sbKey" placeholder="Collez ici la clé publique">${esc(c.key||'')}</textarea>
 </div>
 <div class="field">
 <label>E-mail du compte</label>
 <input id="sbEmail" type="email" autocomplete="username">
 </div>
 <div class="field">
 <label>Mot de passe</label>
 <input id="sbPass" type="password" autocomplete="current-password">
 </div>
 </div>

 <div class="actions">
 <button class="primary" type="submit">Enregistrer la configuration</button>
 <button class="secondary" type="button" id="loginBtn">Se connecter</button>
 <button class="secondary" type="button" id="signupBtn">Créer un compte</button>
 <button class="secondary" type="button" id="logoutBtn">Déconnexion</button>
 </div>
 </form>

 <h3>Notifications du poulailler</h3>
 <p class="muted">Bulletin météo et alertes de prévention.</p>
 <button class="primary" type="button" id="pushBtn">
 Activer les notifications sur ce téléphone
 </button>
 <p id="pushInfo" class="muted"></p>

 <div class="hint">La configuration est conservée sur cet appareil.</div>
 <p id="authInfo" class="muted"></p>
 `;

 $('#cfgForm').addEventListener('submit',e=>{
  e.preventDefault();
  localStorage.setItem(CFGKEY,JSON.stringify({
   url:$('#sbUrl').value.trim(),
   key:$('#sbKey').value.trim()
  }));
  initClient();
  $('#authInfo').textContent='Configuration enregistrée sur cet appareil.';
 });

 $('#loginBtn').onclick=()=>auth('signInWithPassword');
 $('#signupBtn').onclick=()=>auth('signUp');

 $('#logoutBtn').onclick=async()=>{
  if(client) await client.auth.signOut();
  $('#authInfo').textContent='Déconnecté.';
 };

 $('#pushBtn').onclick=()=>{
  if(typeof window.enablePushNotifications==='function'){
   window.enablePushNotifications();
  }else{
   $('#pushInfo').textContent='La fonction de notification doit encore être ajoutée.';
  }
 };
}
let client=null;
function initClient(){
 const c=cfg();
 client=null;
 if(c.url&&c.key&&window.supabase?.createClient){
  client=window.supabase.createClient(c.url,c.key,{
   auth:{
    persistSession:true,
    autoRefreshToken:true,
    detectSessionInUrl:true
   }
  });
 }
 return client;
}
// =====================================
// SADIKH MARCHE - AUTHENTIFICATION
// =====================================

// INSCRIPTION / ENREGISTREMENT DU PROFIL PROFESSIONNEL
window.registerProfessional = async function(data) {
  const sb = initClient();

  if (!sb) {
    throw new Error("Connexion Supabase indisponible.");
  }

  const categories = [
    "vendeur",
    "revendeur",
    "restaurant",
    "fast_food",
    "traiteur",
    "professionnel_avicole"
  ];

  const business = String(data.business_name || "").trim();
  const category = String(data.category || "").trim();
  const phone = String(data.phone || "").trim();
  const whatsapp = String(data.whatsapp || phone).trim();
  const locality = String(data.locality || "").trim();
  const neighborhood = String(data.neighborhood || "").trim();
  const email = String(data.email || "").trim().toLowerCase();

  if (!business || !phone || !locality || !email) {
    throw new Error("Veuillez remplir tous les champs obligatoires.");
  }

  if (!categories.includes(category)) {
    throw new Error("Catégorie professionnelle invalide.");
  }

  if (!data.password || data.password.length < 8) {
    throw new Error("Mot de passe incorrect ou inférieur à 8 caractères.");
  }

  // 1. Connexion au compte Supabase existant
  const { data: login, error: loginError } =
    await sb.auth.signInWithPassword({
      email: email,
      password: data.password
    });

  if (loginError) {
    throw new Error(
      "Connexion impossible. Vérifiez l'adresse e-mail et le mot de passe de votre compte existant."
    );
  }

  const user = login.user;

  if (!user) {
    throw new Error("Utilisateur Supabase introuvable.");
  }

  // 2. Préparer les informations professionnelles
  const profile = {
    user_id: user.id,
    business_name: business,
    category: category,
    phone: phone,
    whatsapp: whatsapp,
    locality: locality,
    neighborhood: neighborhood,
    description: String(data.description || "Vente de poulet").trim()
  };

  // 3. Vérifier si le profil existe déjà
  const { data: existing, error: searchError } = await sb
    .from("professionals")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (searchError) {
    throw new Error(
      "Impossible de vérifier le profil professionnel : " +
      searchError.message
    );
  }

  // 4. Mettre à jour le profil existant sans modifier son statut
  if (existing) {
    const { error: updateError } = await sb
      .from("professionals")
      .update({
        business_name: profile.business_name,
        category: profile.category,
        phone: profile.phone,
        whatsapp: profile.whatsapp,
        locality: profile.locality,
        neighborhood: profile.neighborhood,
        description: profile.description
      })
      .eq("user_id", user.id);

    if (updateError) {
      throw new Error(
        "Erreur de mise à jour du profil : " + updateError.message
      );
    }
  } else {
    // 5. Créer un nouveau profil en attente de validation
    const { error: insertError } = await sb
      .from("professionals")
      .insert({
        ...profile,
        status: "pending"
      });

    if (insertError) {
      throw new Error(
        "Erreur d'enregistrement du profil : " + insertError.message
      );
    }
  }

  return {
    success: true,
    message: existing
      ? "Profil professionnel mis à jour avec succès."
      : "Profil professionnel enregistré. En attente de validation.",
    user: user
  };
};


// CONNEXION PROFESSIONNELLE
window.loginProfessional = async function(email, password) {
  const sb = initClient();

  if (!sb) {
    throw new Error("Connexion Supabase indisponible.");
  }

  const { data, error } = await sb.auth.signInWithPassword({
    email: String(email).trim(),
    password: password
  });

  if (error) throw error;

  return {
    success: true,
    user: data.user,
    message: "Connexion réussie."
  };
};


// DECONNEXION
window.logoutProfessional = async function() {
  const sb = initClient();

  if (!sb) throw new Error("Supabase indisponible.");

  const { error } = await sb.auth.signOut();

  if (error) throw error;

  return true;
};

async function ensureAnonymousSession(){
 const c=initClient();
 if(!c) throw new Error('Configurez Supabase.');

 const current=await c.auth.getSession();
 if(current.error) throw current.error;

 if(current.data.session){
  return current.data.session;
 }

 const result=await c.auth.signInAnonymously();
 if(result.error) throw result.error;

 return result.data.session;
}
async function auth(method){
 const c=initClient();if(!c){$('#authInfo').textContent='Enregistrez d’abord l’URL et la clé Supabase.';return}
 const email=$('#sbEmail').value.trim(),password=$('#sbPass').value;
 if(!email||!password){$('#authInfo').textContent='Saisissez votre e-mail et votre mot de passe.';return}
 const res=method==='signUp'?await c.auth.signUp({email,password}):await c.auth.signInWithPassword({email,password});
 $('#authInfo').textContent=res.error?res.error.message:(method==='signUp'?'Compte créé. Vérifiez votre e-mail si la confirmation est demandée.':'Connexion réussie.');
}
async function syncNow(){
 try {
  if(!navigator.onLine){
   $('#syncInfo').textContent='Pas d’Internet.';
   return;
  }

  const c=initClient();
  if(!c){
   $('#syncInfo').textContent='Configurez Supabase.';
   return;
  }

  let session=await c.auth.getSession();

  if(session.error) throw session.error;

  if(!session.data.session){
   const login=await c.auth.signInAnonymously();
   if(login.error) throw login.error;
   session={data:{session:login.data.session}};
  }

  const user=session.data.session.user;
  const records=read();

  $('#syncInfo').textContent='Synchronisation en cours…';

  const pending=records.filter(r=>!r.synced);

  for(const r of pending){
   const row={
    client_id:r.id,
    user_id:user.id,
    module:r.module,
    payload:{...(r.payload||{}),_deleted:!!r.deleted},
    created_at:r.createdAt
   };

   const result=await c.from('farm_entries')
    .upsert(row,{onConflict:'client_id'});

   if(result.error) throw result.error;
   r.synced=true;
  }

  write(records);

  const pulled=await c.from('farm_entries')
   .select('client_id,module,payload,created_at')
   .eq('user_id',user.id);

  if(pulled.error) throw pulled.error;

  const mergedMap=new Map();

  records.forEach(r=>mergedMap.set(String(r.id),r));

  (pulled.data||[]).forEach(row=>{
   mergedMap.set(String(row.client_id),{
    id:row.client_id,
    module:row.module,
    payload:row.payload||{},
    createdAt:row.created_at,
    deleted:!!(row.payload&&row.payload._deleted),
    synced:true
   });
  });

  const merged=Array.from(mergedMap.values());
  write(merged);

  $('#syncInfo').textContent=
   'Synchronisation terminée : '+pending.length+
   ' envoyé(s), '+(pulled.data||[]).length+' récupéré(s).';

 } catch(error) {
  $('#syncInfo').textContent='Erreur de synchronisation : '+error.message;
 }
}
function visibleRecords(a=read()){return a.filter(r=>!r.deleted&&!(r.payload&&r.payload._deleted))}
function refreshStats(){
  const a=visibleRecords(),get=k=>a.filter(r=>r.module===k).map(r=>r.payload||{});
  const raw=localStorage.getItem(DBKEY);
  const info=document.getElementById('syncInfo');

  if(info){
    info.textContent='DIAGNOSTIC : stockage '+
      (raw===null?'ABSENT':raw.length+' caractères')+
      ' | Enregistrements lus : '+a.length;
  }

  console.log('TEST SADIKH:',a.length,a.map(r=>r.module));

  const lots=get('lots'),
        sales=get('sales'),
        expenses=get('expenses'),
        deaths=get('deaths');

  const initial=lots.reduce((s,x)=>s+num(x.initial),0);
  const sold=sales.reduce((s,x)=>s+num(x.qty),0);
  const dead=deaths.reduce((s,x)=>s+num(x.qty),0);

  $('#statLots').textContent=lots.length;
  $('#statBirds').textContent=fmt(initial-sold-dead);
  $('#statSales').textContent=fmt(sales.reduce((s,x)=>s+num(x.qty)*num(x.price),0));
  $('#statExpenses').textContent=fmt(expenses.reduce((s,x)=>s+num(x.amount),0));
  $('#statDeaths').textContent=fmt(dead);
  $('#statPending').textContent=a.filter(r=>!r.synced).length;

  refreshLotAges();

  if(typeof renderHealthAlerts==='function'){
    renderHealthAlerts();
  }
}
function renderReports(){
 const a=visibleRecords(),sales=a.filter(r=>r.module==='sales'),expenses=a.filter(r=>r.module==='expenses'),lots=a.filter(r=>r.module==='lots'),deaths=a.filter(r=>r.module==='deaths'),vacc=a.filter(r=>r.module==='vaccines');
 const totalSales=sales.reduce((s,r)=>s+num(r.payload.qty)*num(r.payload.price),0),totalExpenses=expenses.reduce((s,r)=>s+num(r.payload.amount),0);
 $('#view').innerHTML=`<h2>Reçus et rapports</h2><div class="hint">Le bouton Imprimer ouvre la boîte d’impression Android ou ordinateur. Choisissez « Enregistrer au format PDF » pour conserver un document.</div><div class="actions"><button class="primary" id="receiptBtn">Créer / imprimer un reçu vierge</button><button class="secondary" id="reportBtn">Imprimer le rapport</button><button class="secondary" id="csvBtn">Exporter les données CSV</button></div><p class="muted">Rapport global : ${lots.length} lot(s), ${sales.length} vente(s), ${deaths.length} mortalité(s), ${vacc.length} vaccination(s).</p>`;
 $('#receiptBtn').onclick=()=>printReceipt();$('#reportBtn').onclick=()=>printReport({lots,sales,expenses,deaths,vacc,totalSales,totalExpenses});$('#csvBtn').onclick=()=>exportCSV(a);
}
function printReceipt(){
 const w=window.open('','_blank');if(!w){alert('Autorisez les fenêtres d’impression dans votre navigateur.');return}
 w.document.write(`<html><head><title>Reçu SADIKH SERVICES</title><style>body{font:15px Arial;padding:25px;color:#173f2a}h1{text-align:center}table{width:100%;border-collapse:collapse;margin-top:25px}td,th{border:1px solid #999;padding:12px;text-align:left}</style></head><body><h1>SADIKH SERVICES</h1><h2>REÇU DE VENTE</h2><p>N° reçu : __________________ Date : ____ / ____ / ______</p><p>Client : __________________________ Téléphone : __________________</p><p>Code lot : ________________________ Paiement : ___________________</p><table><tr><th>Désignation</th><th>Quantité</th><th>Prix unitaire</th><th>Montant</th></tr>${Array.from({length:5},()=>'<tr><td style="height:28px"></td><td></td><td></td><td></td></tr>').join('')}<tr><th colspan="3">TOTAL À PAYER</th><th>________ FCFA</th></tr></table><p style="margin-top:45px">Signature / Cachet : _________________________</p><p style="text-align:center;margin-top:45px">Merci pour votre confiance !</p><script>window.onload=()=>window.print()<\\/script></body></html>`);w.document.close();
}
function printReport(d){
 const w=window.open('','_blank');if(!w){alert('Autorisez les fenêtres d’impression dans votre navigateur.');return}
 const profit=d.totalSales-d.totalExpenses;
 w.document.write(`<html><head><title>Rapport SADIKH SERVICES</title><style>body{font:15px Arial;padding:28px;color:#173f2a}h1{text-align:center}table{width:100%;border-collapse:collapse}td{padding:12px;border:1px solid #aaa}.muted{color:#666}</style></head><body><h1>SADIKH SERVICES</h1><h2>RAPPORT DE GESTION DU POULAILLER</h2><p>Date : ${new Date().toLocaleDateString('fr-FR')}</p><table>${[['Lots enregistrés',d.lots.length],['Ventes enregistrées',d.sales.length],['Chiffre d’affaires',d.totalSales.toLocaleString('fr-FR')+' FCFA'],['Dépenses saisies',d.totalExpenses.toLocaleString('fr-FR')+' FCFA'],['Bénéfice provisoire',profit.toLocaleString('fr-FR')+' FCFA'],['Mortalités',d.deaths.reduce((s,r)=>s+num(r.payload.qty),0)],['Vaccinations enregistrées',d.vacc.length]].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')}</table><p class="muted">Rapport calculé à partir des données présentes sur cet appareil au moment de l’impression.</p><script>window.onload=()=>window.print()<\\/script></body></html>`);w.document.close();
}
function exportCSV(a){
 const rows=[['id','module','createdAt','payload'],...a.map(r=>[r.id,r.module,r.createdAt,JSON.stringify(r.payload)])];
 const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\\n');
 const blob=new Blob(['\\ufeff'+csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');
 link.href=url;link.download='SEN_POULAILLER_donnees.csv';link.click();URL.revokeObjectURL(url);
}
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>{
 document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('active',x===b));
 if(b.dataset.view==='settings')renderSettings();else if(b.dataset.view==='reports')renderReports();else if(b.dataset.view==='gps')renderGps();else renderModule(b.dataset.view);
}));
// SADIKH SERVICES - ACTIVATION NOTIFICATIONS PUSH

function vapidKeyToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const raw = atob(base64);
  return Uint8Array.from(raw, c => c.charCodeAt(0));
}

window.enablePushNotifications = async function() {
  const info = document.querySelector('#pushInfo');

  try {
    if (!('serviceWorker' in navigator) ||
        !('PushManager' in window) ||
        !('Notification' in window)) {
      throw new Error('Notifications Push non supportées par ce navigateur.');
    }

    if (!navigator.onLine) {
      throw new Error('Connexion Internet nécessaire.');
    }

    if (!VAPID_PUBLIC_KEY) {
      throw new Error('Clé VAPID publique manquante.');
    }

    info.textContent = 'Vérification du compte...';

    const c = initClient();
    if (!c) throw new Error('Configurez Supabase.');

    let result = await c.auth.getSession();
    if (result.error) throw result.error;

    if (!result.data.session) {
      const login = await c.auth.signInAnonymously();
      if (login.error) throw login.error;
    }

    info.textContent = 'Demande de permission...';

    let permission = Notification.permission;

    if (permission !== 'granted') {
      permission = await Notification.requestPermission();
    }

    if (permission !== 'granted') {
      throw new Error('Autorisation des notifications refusée.');
    }

    info.textContent = 'Préparation du téléphone...';

    const registration = await navigator.serviceWorker.ready;

    let subscription =
      await registration.pushManager.getSubscription();

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey:
          vapidKeyToUint8Array(VAPID_PUBLIC_KEY)
      });
    }

    info.textContent = 'Enregistrement dans Supabase...';

    const saved = await c.functions.invoke(
      'bulletin-poulailler',
      {
        body: {
          subscription: subscription.toJSON()
        }
      }
    );

    if (saved.error) {
      throw new Error(
        saved.data?.error || saved.error.message
      );
    }

    if (!saved.data?.success) {
      throw new Error(
        saved.data?.error || 'Enregistrement non confirmé.'
      );
    }

    info.textContent =
      'Notifications activées ! Téléphone enregistré.';

  } catch (error) {
    console.error('Erreur Push SADIKH:', error);
    info.textContent = 'Erreur notifications : ' + error.message;
  }
};
// ÉTAT DE LA CONNEXION INTERNET
function updateNetworkStatus() {
  const badge = document.querySelector('#netBadge');

  if (!badge) return;

  if (navigator.onLine) {
    badge.textContent = 'Internet disponible';
    badge.classList.remove('offline');
    badge.classList.add('online');
  } else {
    badge.textContent = 'Hors ligne';
    badge.classList.remove('online');
    badge.classList.add('offline');
  }
}

window.addEventListener('online', updateNetworkStatus);
window.addEventListener('offline', updateNetworkStatus);

updateNetworkStatus();

// ACTIVER LE BOUTON DE SYNCHRONISATION
const syncButton = document.querySelector('#syncBtn');

if (syncButton) {
  syncButton.addEventListener('click', async () => {
    syncButton.disabled = true;
    syncButton.textContent = 'Synchronisation...';

    try {
      await syncNow();
    } catch (error) {
      document.querySelector('#syncInfo').textContent =
        'Erreur : ' + error.message;
    } finally {
      syncButton.disabled = false;
      syncButton.textContent = 'Synchroniser';
    }
  });
}

// Actualiser le tableau de bord au démarrage
refreshStats();
/* =====================================
   SADIKH MARCHE - FORMULAIRE INSCRIPTION
===================================== */

window.renderMarketRegistration = function() {

  if (document.getElementById("sadikhMarketRegistration")) return;

  const section = document.createElement("section");
  section.id = "sadikhMarketRegistration";

  section.innerHTML = `
    <style>
      #sadikhMarketRegistration {
        max-width: 650px;
        margin: 20px auto;
        padding: 20px;
        background: #ffffff;
        color: #173f2a;
        border: 1px solid #dce8df;
        border-radius: 16px;
        box-sizing: border-box;
        font-family: Arial, sans-serif;
      }
      #sadikhMarketRegistration * {
        box-sizing: border-box;
      }
      #sadikhMarketRegistration input,
      #sadikhMarketRegistration select,
      #sadikhMarketRegistration textarea {
        width: 100%;
        padding: 12px;
        margin: 6px 0 14px;
        border: 1px solid #cbd5ce;
        border-radius: 8px;
        font-size: 16px;
      }
      #sadikhMarketRegistration button {
        width: 100%;
        padding: 14px;
        background: #176b3a;
        color: white;
        border: 0;
        border-radius: 9px;
        font-size: 16px;
        font-weight: bold;
      }
      #sadikhMarketRegistration label {
        font-weight: bold;
        font-size: 14px;
      }
      #sadikhMarketMessage {
        margin-top: 12px;
        padding: 10px;
        border-radius: 8px;
        overflow-wrap: anywhere;
      }
    </style>

    <h2>🐔 SADIKH MARCHÉ</h2>
    <p>Créer mon compte professionnel</p>

    <form id="sadikhMarketForm">

      <label>Nom du commerce *</label>
      <input name="business_name" required
        placeholder="Ex : Chez Rama">

      <label>Catégorie professionnelle *</label>
      <select name="category" required>
        <option value="">Choisir une activité</option>
        <option value="vendeur">Vendeur</option>
        <option value="revendeur">Revendeur</option>
        <option value="restaurant">Restaurant</option>
        <option value="fast_food">Fast-food</option>
        <option value="traiteur">Traiteur</option>
        <option value="professionnel_avicole">
          Professionnel avicole
        </option>
      </select>

      <label>Téléphone *</label>
      <input name="phone" type="tel" required
        placeholder="Ex : 77 000 00 00">

      <label>WhatsApp</label>
      <input name="whatsapp" type="tel"
        placeholder="Numéro WhatsApp">

      <label>Région / Localité *</label>
      <input name="locality" required
        placeholder="Ex : Kaolack">

      <label>Quartier</label>
      <input name="neighborhood"
        placeholder="Ex : Médina Baye">

      <label>Adresse e-mail *</label>
      <input name="email" type="email" required
        placeholder="exemple@email.com">

      <label>Mot de passe *</label>
      <input name="password" type="password"
        minlength="8" required
        autocomplete="new-password"
        placeholder="8 caractères minimum">

      <button type="submit" id="sadikhMarketSubmit">
        CRÉER MON COMPTE
      </button>

      <div id="sadikhMarketMessage" role="status"
        aria-live="polite"></div>

    </form>
  `;

  const container =
    document.querySelector("main") ||
    document.querySelector("#app") ||
    document.body;

  container.appendChild(section);

  const form = section.querySelector("#sadikhMarketForm");
  const message = section.querySelector("#sadikhMarketMessage");
  const submit = section.querySelector("#sadikhMarketSubmit");

  form.addEventListener("submit", async function(event) {
    event.preventDefault();

    if (typeof window.registerProfessional !== "function") {
      message.textContent = "Fonction d'inscription indisponible.";
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());

    submit.disabled = true;
    submit.textContent = "INSCRIPTION EN COURS...";
    message.textContent = "";

    try {
      const result = await window.registerProfessional(data);

      message.textContent = result.message;
      message.style.background = "#e4f5e9";
      message.style.color = "#176b3a";

      form.reset();

    } catch (error) {
      message.textContent = "Erreur : " + error.message;
      message.style.background = "#fde8e8";
      message.style.color = "#a32121";

    } finally {
      submit.disabled = false;
      submit.textContent = "CRÉER MON COMPTE";
    }
  });

};

/* =====================================
   SADIKH MARCHE - ANNUAIRE PUBLIC
===================================== */
/* =========================================
   SADIKH MARCHE - FORMULAIRE + ANNUAIRE
========================================= */

window.renderMarketDirectory = async function() {
  const view = document.querySelector('#view');
  if (!view) return;

  view.innerHTML = `
    <section id="sadikhMarket">
      <h2>🐔 SADIKH MARCHÉ</h2>

      <h3>Inscrire un professionnel</h3>
      <p class="muted">
        Enregistrez votre commerce ou votre activité professionnelle.
      </p>

      <form id="marketForm">
        <div class="form-grid">
          <div class="field">
            <label>Nom du commerce *</label>
            <input name="business_name" required placeholder="Ex : Chez Rama">
          </div>

          <div class="field">
            <label>Catégorie *</label>
            <select name="category" required>
              <option value="">Choisir</option>
              <option value="vendeur">Vendeur</option>
              <option value="revendeur">Revendeur</option>
              <option value="restaurant">Restaurant</option>
              <option value="fast_food">Fast-food</option>
              <option value="traiteur">Traiteur</option>
              <option value="professionnel_avicole">Professionnel avicole</option>
            </select>
          </div>

          <div class="field">
            <label>Téléphone *</label>
            <input name="phone" type="tel" required placeholder="77 000 00 00">
          </div>

          <div class="field">
            <label>WhatsApp</label>
            <input name="whatsapp" type="tel" placeholder="Numéro WhatsApp">
          </div>

          <div class="field">
            <label>Région / Localité *</label>
            <input name="locality" required placeholder="Kaolack">
          </div>

          <div class="field">
            <label>Quartier</label>
            <input name="neighborhood" placeholder="Médina Baye">
          </div>

          <div class="field">
            <label>E-mail du compte Supabase *</label>
            <input name="email" type="email" required>
          </div>

          <div class="field">
            <label>Mot de passe du compte *</label>
            <input name="password" type="password" minlength="8" required>
          </div>
        </div>

        <button class="primary" type="submit" id="marketSubmit">
          ENREGISTRER MON PROFIL
        </button>
        <p id="marketMessage" class="muted"></p>
      </form>

      <hr>

      <h3>📍 Annuaire des professionnels</h3>

      <input id="marketSearch" type="search"
        placeholder="Rechercher un nom, quartier ou localité">

      <select id="marketCategory">
        <option value="">Toutes les catégories</option>
        <option value="vendeur">Vendeurs</option>
        <option value="revendeur">Revendeurs</option>
        <option value="restaurant">Restaurants</option>
        <option value="fast_food">Fast-foods</option>
        <option value="traiteur">Traiteurs</option>
        <option value="professionnel_avicole">Professionnels avicoles</option>
      </select>

      <button class="secondary" type="button" id="marketReload">
        Actualiser l'annuaire
      </button>

      <p id="marketDirectoryInfo" class="muted"></p>
      <div id="marketResults"></div>
    </section>
  `;

  const form = document.querySelector('#marketForm');
  const message = document.querySelector('#marketMessage');
  const submit = document.querySelector('#marketSubmit');
  const results = document.querySelector('#marketResults');
  const info = document.querySelector('#marketDirectoryInfo');

  function cleanPhone(value) {
    let phone = String(value || '').replace(/\D/g, '');
    if (phone.startsWith('00')) phone = phone.slice(2);
    if (phone.startsWith('0')) phone = '221' + phone.slice(1);
    if (phone.length === 9) phone = '221' + phone;
    return phone;
  }

  let professionals = [];

  function displayProfessionals() {
    const search = document.querySelector('#marketSearch').value
      .trim().toLowerCase();
    const category = document.querySelector('#marketCategory').value;

    const filtered = professionals.filter(p => {
      const content = [
        p.business_name, p.category, p.locality,
        p.neighborhood, p.description
      ].join(' ').toLowerCase();

      return content.includes(search) &&
        (!category || p.category === category);
    });

    if (!filtered.length) {
      results.innerHTML =
        '<p class="empty">Aucun professionnel approuvé trouvé.</p>';
      return;
    }

    results.innerHTML = filtered.map(p => {
      const phone = cleanPhone(p.phone);
      const whatsapp = cleanPhone(p.whatsapp || p.phone);

      return `
        <article class="age-card" style="margin:12px 0;padding:15px">
          <h3>${esc(p.business_name || 'Commerce')}</h3>
          <p>${esc(p.category || '')}</p>
          <p>📍 ${esc(p.locality || '')}
            ${p.neighborhood ? ' - ' + esc(p.neighborhood) : ''}
          </p>
          <p>${esc(p.description || '')}</p>
          ${phone ? '<p>☎️ <a href="tel:' + phone + '">' + esc(p.phone) + '</a></p>' : ''}
          ${whatsapp ? `
            <a href="https://wa.me/${whatsapp}"
              target="_blank" rel="noopener"
              style="display:inline-block;background:#168b45;color:white;padding:10px 14px;border-radius:8px;text-decoration:none">
              Contacter sur WhatsApp
            </a>` : ''}
        </article>
      `;
    }).join('');
  }

  async function loadProfessionals() {
    info.textContent = 'Chargement des professionnels...';
    results.innerHTML = '';

    try {
      const sb = initClient();
      if (!sb) throw new Error('Configurez Supabase dans l’onglet Supabase.');

      const { data, error } = await sb
        .from('professionals')
        .select('business_name,category,phone,whatsapp,locality,neighborhood,description')
        .eq('status', 'approved')
        .order('business_name', { ascending: true });

      if (error) throw error;

      professionals = data || [];
      info.textContent = professionals.length +
        ' professionnel(s) approuvé(s).';

      displayProfessionals();

    } catch (error) {
      info.textContent = 'Erreur de chargement : ' + error.message;
    }
  }

  form.addEventListener('submit', async function(event) {
    event.preventDefault();

    const data = Object.fromEntries(new FormData(form).entries());

    submit.disabled = true;
    submit.textContent = 'ENREGISTREMENT...';
    message.textContent = '';

    try {
      const result = await window.registerProfessional(data);
      message.textContent = result.message;
      form.reset();
      await loadProfessionals();

    } catch (error) {
      message.textContent = 'Erreur : ' + error.message;

    } finally {
      submit.disabled = false;
      submit.textContent = 'ENREGISTRER MON PROFIL';
    }
  });

  document.querySelector('#marketSearch')
    .addEventListener('input', displayProfessionals);

  document.querySelector('#marketCategory')
    .addEventListener('change', displayProfessionals);

  document.querySelector('#marketReload')
    .addEventListener('click', loadProfessionals);

  await loadProfessionals();
};
// INITIALISATION SADIKH MARCHÉ ET MÉTÉO
function initializeSadikhServices() {
 // Ne pas ouvrir automatiquement l'annuaire au démarrage.
// Le tableau de bord et le menu restent prioritaires.

  const btn = document.getElementById('weatherBtn');

  if (!btn || btn.dataset.weatherBound === '1') return;

  btn.dataset.weatherBound = '1';

  btn.addEventListener('click', async function() {
    let panel = document.getElementById('weatherPanel');

    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'weatherPanel';
      panel.style.cssText =
        'background:#eef7ee;padding:15px;margin:15px 0;border-radius:12px;color:#173f2a;';

      const head = btn.closest('.section-head');
      const main = document.querySelector('main') || document.body;

      if (head) {
        head.insertAdjacentElement('afterend', panel);
      } else {
        main.prepend(panel);
      }
    }

    panel.innerHTML = 'Chargement de la météo de Kaolack...';
    btn.disabled = true;

    try {
      const url =
        'https://api.open-meteo.com/v1/forecast' +
        '?latitude=14.15&longitude=-16.07' +
        '&current=temperature_2m,relative_humidity_2m,wind_speed_10m' +
        '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
        '&timezone=Africa%2FDakar&forecast_days=1';

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Service météo indisponible');
      }

      const data = await response.json();
      const c = data.current;
      const d = data.daily;

      const temp = Math.round(c.temperature_2m);
      const humid = Math.round(c.relative_humidity_2m);
      const wind = Math.round(c.wind_speed_10m);
      const rain = d.precipitation_probability_max[0];

      const alerts = [];

      if (temp >= 35) {
        alerts.push('🚨 Forte chaleur : augmente la ventilation et vérifie l’eau des poulets.');
      } else if (temp >= 32) {
        alerts.push('⚠️ Chaleur élevée : surveille le halètement et l’accès à l’eau.');
      }

      if (humid >= 75) {
        alerts.push('⚠️ Humidité élevée : surveille la litière et la ventilation.');
      }

      if (rain >= 60) {
        alerts.push('🌧️ Risque de pluie : protège le bâtiment contre les infiltrations.');
      }

      if (alerts.length === 0) {
        alerts.push('✅ Pas d’alerte météo particulière selon ces seuils.');
      }

      panel.innerHTML = `
        <h3>🌦️ Météo – Kaolack</h3>
        <p>🌡️ Température : <strong>${temp} °C</strong></p>
        <p>💧 Humidité : <strong>${humid} %</strong></p>
        <p>💨 Vent : <strong>${wind} km/h</strong></p>
        <p>🌡️ Maximum prévu : ${d.temperature_2m_max[0]} °C</p>
        <p>🌡️ Minimum prévu : ${d.temperature_2m_min[0]} °C</p>
        <p>🌧️ Probabilité de pluie : ${rain} %</p>
        <hr>
        <h3>🐔 Alertes du poulailler</h3>
        ${alerts.map(a => '<p>' + a + '</p>').join('')}
        <small>Données météo indicatives. Ces alertes ne diagnostiquent pas les maladies.</small>
      `;

    } catch (error) {
      panel.textContent =
        'Erreur météo : ' + error.message +
        '. Vérifie ta connexion Internet.';

    } finally {
      btn.disabled = false;
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener(
    'DOMContentLoaded',
    initializeSadikhServices,
    { once: true }
  );
} else {
  initializeSadikhServices();
}
