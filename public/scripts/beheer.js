// Beheertool voor sessies.json. Alles gebeurt in de browser; er wordt niets verstuurd.
(() => {
  'use strict';

  const OPSLAG = 'sessiebeheer-concept';
  // Deze soorten staan altijd in de keuzelijst, aangevuld met andere uit je bestand.
  const OPSLAG_ORIGINEEL = 'sessiebeheer-origineel';
  const SOORTEN = ['Kennismaken', 'Presentatie', 'Proefles', 'Proefles - orde houden'];
  const NIEUW = '__nieuw__'; // waarde van de optie "+ Nieuw..."
  const $ = (id) => document.getElementById(id);

  let data = null;      // de inhoud van sessies.json
  let gekozen = null;   // sleutel van de geopende opleiding
  let origineel = {};   // het bestand zoals het geladen is
  let historie = [];    // eerdere versies, voor "ongedaan maken"

  // ---------- hulpfuncties ----------

  function el(tag, eigenschappen = {}, ...kinderen) {
    const node = Object.assign(document.createElement(tag), eigenschappen);
    node.append(...kinderen);
    return node;
  }

  function knop(tekst, actie, extra = {}) {
    return el('button', { type: 'button', textContent: tekst, onclick: actie, ...extra });
  }

  let meldingTimer;
  function meld(tekst) {
    $('melding').textContent = tekst;
    clearTimeout(meldingTimer);
    meldingTimer = setTimeout(() => ($('melding').textContent = ''), 3500);
  }

  const json = () => JSON.stringify(data, null, 2);
  const uniek = (waarden) => [...new Set(waarden.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'nl'));
  const alleSessies = () => Object.values(data).flatMap((o) => o.sessies);

  function maakSleutel(naam) {
    return naam
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  // Voegt -2, -3, ... toe als een andere opleiding de sleutel al gebruikt.
  function vrijeSleutel(basis, eigen) {
    let sleutel = basis;
    for (let n = 2; sleutel !== eigen && Object.hasOwn(data, sleutel); n++) sleutel = `${basis}-${n}`;
    return sleutel;
  }

  // "10-11:30" of "1000-1130" wordt "10:00-11:30"
  function normaliseerTijd(invoer) {
    const deel = '(\\d{1,2})(?:[:.]?(\\d{2}))?';
    const m = invoer.trim().match(new RegExp(`^${deel}\\s*[-–]\\s*${deel}$`));
    if (!m) return invoer.trim();
    const tijd = (u, min = '00') => `${u.padStart(2, '0')}:${min}`;
    return `${tijd(m[1], m[2])}-${tijd(m[3], m[4])}`;
  }

  function geldigeTijd(tijd) {
    const m = tijd.match(/^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/);
    return !!m && m[1] + m[2] < m[3] + m[4];
  }

  function problemen(opleiding) {
    const lijst = [];
    if (!opleiding.naam.trim()) lijst.push('Naam ontbreekt');
    if (!opleiding.categorie.trim()) lijst.push('Categorie ontbreekt');
    opleiding.sessies.forEach((s, i) => {
      const wie = `Sessie ${i + 1} (${s.soort || 'zonder soort'})`;
      if (!s.soort.trim()) lijst.push(`${wie}: soort ontbreekt`);
      if (!s.lokaal.trim() || s.lokaal.includes('???')) lijst.push(`${wie}: lokaal nog niet ingevuld`);
      if (!s.tijden.length) lijst.push(`${wie}: geen tijden`);
      s.tijden.filter((t) => !geldigeTijd(t)).forEach((t) => lijst.push(`${wie}: ongeldige tijd "${t}"`));
    });
    return lijst;
  }

  // Vergelijkbare tekst van een opleiding, los van de volgorde van de velden.
  const vingerafdruk = (waarde) => JSON.stringify(waarde, (_, w) => (
    w && typeof w === 'object' && !Array.isArray(w)
      ? Object.fromEntries(Object.entries(w).sort(([a], [b]) => a.localeCompare(b)))
      : w
  ));

  const isAangepast = (sleutel) => !Object.hasOwn(origineel, sleutel)
    || vingerafdruk(origineel[sleutel]) !== vingerafdruk(data[sleutel]);

  // ---------- opslag en wijzigingen ----------

  function bewaar() {
    try {
      localStorage.setItem(OPSLAG, json());
      localStorage.setItem(OPSLAG_ORIGINEEL, JSON.stringify(origineel));
    } catch { /* opslag niet beschikbaar */ }
  }

  // Elke aanpassing loopt via deze functie, zodat ze terug te draaien is.
  function wijzig(actie, opnieuwTekenen = true) {
    const vorige = { data: json(), gekozen, origineel };
    actie();
    if (json() !== vorige.data) {
      historie.push(vorige);
      if (historie.length > 50) historie.shift();
      bewaar();
    }
    if (opnieuwTekenen) teken();
    else tekenOverzicht();
  }

  function ongedaan() {
    const vorige = historie.pop();
    if (!vorige) return;
    data = JSON.parse(vorige.data);
    gekozen = vorige.gekozen;
    origineel = vorige.origineel;
    bewaar();
    teken();
  }

  // ---------- importeren ----------

  function controleer(invoer) {
    const isObject = (w) => w !== null && typeof w === 'object' && !Array.isArray(w);
    if (!isObject(invoer)) throw new Error('Het bestand moet beginnen met { en opleidingen bevatten.');
    for (const [sleutel, o] of Object.entries(invoer)) {
      if (!isObject(o) || !Array.isArray(o.sessies)) throw new Error(`"${sleutel}" heeft geen lijst "sessies".`);
      o.naam = String(o.naam ?? '');
      o.categorie = String(o.categorie ?? '');
      o.sessies.forEach((s, i) => {
        if (!isObject(s) || !Array.isArray(s.tijden)) throw new Error(`"${sleutel}", sessie ${i + 1}: "tijden" moet een lijst zijn.`);
        s.soort = String(s.soort ?? '');
        s.lokaal = String(s.lokaal ?? '');
        s.tijden = s.tijden.map(String);
      });
    }
    return invoer;
  }

  function laad(tekst) {
    try {
      const nieuw = controleer(JSON.parse(tekst.replace(/^\uFEFF/, '')));
      if (data) historie.push({ data: json(), gekozen, origineel });
      data = nieuw;
      origineel = structuredClone(nieuw);
      gekozen = Object.keys(data)[0] ?? null;
      bewaar();
      $('importTekst').value = '';
      werkLaadknopBij();
      toonEditor();
      meld(`${Object.keys(data).length} opleidingen geladen`);
    } catch (fout) {
      $('importFout').textContent = `Laden mislukt: ${fout.message}`;
    }
  }

  async function laadBestand(bestand) {
    if (bestand) laad(await bestand.text());
  }

  // De laadknop werkt pas als er iets in het tekstveld staat.
  function werkLaadknopBij() {
    $('laadTekst').disabled = !$('importTekst').value.trim();
  }

  function toonImport() {
    $('importPaneel').hidden = false;
    $('editor').hidden = true;
    $('acties').hidden = true;
    $('importFout').textContent = '';
  }

  function toonEditor() {
    $('importPaneel').hidden = true;
    $('editor').hidden = false;
    $('acties').hidden = false;
    teken();
  }

  // ---------- exporteren ----------

  function magExporteren() {
    const aantal = Object.values(data).filter((o) => problemen(o).length).length;
    return !aantal || confirm(`${aantal} opleiding(en) hebben nog aandachtspunten (⚠ in de lijst). Toch doorgaan?`);
  }

  function download() {
    if (!magExporteren()) return;
    const url = URL.createObjectURL(new Blob([json() + '\n'], { type: 'application/json' }));
    el('a', { href: url, download: 'sessies.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function kopieer() {
    if (!magExporteren()) return;
    try {
      await navigator.clipboard.writeText(json());
      meld('JSON gekopieerd');
    } catch {
      $('voorbeeldPaneel').open = true;
      getSelection().selectAllChildren($('voorbeeld'));
      meld('Kopiëren lukte niet automatisch. De JSON is geselecteerd: druk op Ctrl+C.');
    }
  }

  // ---------- tekenen ----------

  function teken() {
    if (!Object.hasOwn(data, gekozen ?? '')) gekozen = Object.keys(data)[0] ?? null;
    tekenDetail();
    tekenOverzicht();
  }

  // Alles behalve het formulier, zodat de cursor niet verspringt tijdens het invullen.
  function tekenOverzicht() {
    const opleidingen = Object.values(data);
    const categorieen = uniek(opleidingen.map((o) => o.categorie));

    const huidig = $('filter').value;
    $('filter').replaceChildren(
      el('option', { value: '', textContent: 'Alle categorieën' }),
      ...categorieen.map((c) => el('option', { value: c, textContent: c })),
    );
    $('filter').value = categorieen.includes(huidig) ? huidig : '';

    const lokalen = waardenVoor('lokaal');
    vulKeuzelijst($('oudLokaal'), lokalen, $('oudLokaal').value);
    vulKeuzelijst($('nieuwLokaal'), lokalen, $('nieuwLokaal').value, '+ Nieuw lokaal…');

    tekenLijst();
    $('ongedaan').disabled = !historie.length;
    $('voorbeeld').textContent = json();

    const lijst = gekozen ? problemen(data[gekozen]) : [];
    $('problemen')?.replaceChildren(...lijst.map((p) => el('div', { textContent: `⚠ ${p}` })));
  }

  // Bestaande knoppen worden hergebruikt. Zou de lijst opnieuw opgebouwd worden terwijl je
  // erop klikt (direct na het aanpassen van een veld), dan gaat die klik verloren.
  const lijstKnoppen = new WeakMap();

  function lijstItem(sleutel, o) {
    let item = lijstKnoppen.get(o);
    if (!item) {
      const nieuweKnop = knop('', () => {
        gekozen = Object.keys(data).find((k) => data[k] === o);
        teken();
      });
      nieuweKnop.append('', el('small'), el('span', { className: 'aangepast', textContent: '● Aangepast' }));
      item = el('li', {}, nieuweKnop);
      lijstKnoppen.set(o, item);
    }
    const button = item.firstChild;
    const [titel, info, label] = button.childNodes;
    label.hidden = !isAangepast(sleutel);
    button.className = sleutel === gekozen ? 'actief' : '';
    const naam = `${problemen(o).length ? '⚠ ' : ''}${o.naam || sleutel}`;
    const tekst = `${o.categorie} · ${o.sessies.length} sessie(s)`;
    if (titel.textContent !== naam) titel.textContent = naam;
    if (info.textContent !== tekst) info.textContent = tekst;
    return item;
  }

  function tekenLijst() {
    const term = $('zoek').value.trim().toLowerCase();
    const categorie = $('filter').value;
    const items = Object.entries(data)
      .filter(([sleutel, o]) => (!categorie || o.categorie === categorie)
        && [sleutel, o.naam, ...o.sessies.map((s) => s.lokaal)].join(' ').toLowerCase().includes(term))
      .map(([sleutel, o]) => lijstItem(sleutel, o));
    if (!items.length) items.push(el('li', { textContent: 'Niets gevonden' }));

    const nu = $('lijst').children;
    if (items.length !== nu.length || items.some((item, i) => item !== nu[i])) {
      $('lijst').replaceChildren(...items);
    }
  }

  // Alle waarden die voor "soort", "lokaal" of "categorie" te kiezen zijn.
  function waardenVoor(naam) {
    if (naam === 'categorie') return uniek(Object.values(data).map((o) => o.categorie));
    const gebruikt = alleSessies().map((s) => s[naam]);
    return uniek(naam === 'soort' ? [...SOORTEN, ...gebruikt] : gebruikt);
  }

  function vulKeuzelijst(select, waarden, huidig, nieuwTekst) {
    const alle = huidig && !waarden.includes(huidig) ? uniek([...waarden, huidig]) : waarden;
    select.replaceChildren(
      el('option', { value: '', textContent: 'Kies…' }),
      ...alle.map((w) => el('option', { value: w, textContent: w })),
    );
    if (nieuwTekst) select.append(el('option', { value: NIEUW, textContent: nieuwTekst }));
    select.value = huidig;
  }

  // Vraagt om een nieuwe waarde als "+ Nieuw..." gekozen is. Geeft null bij annuleren.
  function gekozenWaarde(select) {
    if (select.value !== NIEUW) return select.value;
    return prompt('Vul de nieuwe waarde in:')?.trim() || null;
  }

  // Een keuzelijst die een eigenschap van een object aanpast.
  function keuze(titel, object, naam, nieuwTekst) {
    const select = el('select', { ariaLabel: titel });
    vulKeuzelijst(select, waardenVoor(naam), object[naam], nieuwTekst);
    select.onchange = () => {
      const waarde = gekozenWaarde(select);
      wijzig(() => { if (waarde !== null) object[naam] = waarde; });
    };
    return el('label', {}, titel, select);
  }

  // Een tekstveld dat een eigenschap van een object aanpast.
  function veld(titel, object, naam) {
    const invoer = el('input', { value: object[naam] ?? '' });
    invoer.onchange = () => wijzig(() => {
      const waarde = invoer.value.trim();
      if (naam === 'beschrijving' && !waarde) delete object[naam];
      else object[naam] = waarde;
      if (naam === 'naam') werkSleutelBij();
    }, false);
    return el('label', {}, titel, invoer);
  }

  function tekenDetail() {
    const detail = $('detail');
    if (!gekozen) {
      detail.replaceChildren(el('p', { textContent: 'Nog geen opleidingen. Voeg er links een toe.' }));
      return;
    }
    const opleiding = data[gekozen];

    detail.replaceChildren(
      el('h2', { textContent: 'Opleiding' }),
      el('div', { className: 'rij' },
        veld('Naam', opleiding, 'naam'),
        keuze('Categorie', opleiding, 'categorie', '+ Nieuwe categorie…'),
        veld('Beschrijving (optioneel)', opleiding, 'beschrijving'),
      ),
      el('div', { className: 'knoppen' },
        knop('Dupliceren', dupliceerOpleiding),
        knop('Opleiding verwijderen', verwijderOpleiding, { className: 'gevaar' }),
      ),
      el('div', { id: 'problemen', className: 'waarschuwing' }),
      el('h2', { textContent: 'Sessies', style: 'margin-top: 20px' }),
      ...opleiding.sessies.map((s, i) => sessieBlok(opleiding.sessies, s, i)),
      knop('+ Sessie toevoegen', () => wijzig(() => {
        opleiding.sessies.push({ soort: '', lokaal: '', tijden: [''] });
      }), { className: 'primair' }),
    );
  }

  function sessieBlok(sessies, sessie, i) {
    const verplaats = (naar) => wijzig(() => {
      sessies.splice(naar, 0, ...sessies.splice(i, 1));
    });

    const tijden = sessie.tijden.map((tijd, t) => {
      const invoer = el('input', {
        value: tijd,
        placeholder: '10:00-10:30',
        ariaLabel: `Tijd ${t + 1}`,
        className: geldigeTijd(tijd) ? '' : 'fout',
      });
      invoer.onchange = () => wijzig(() => {
        sessie.tijden[t] = normaliseerTijd(invoer.value);
        invoer.value = sessie.tijden[t];
        invoer.className = geldigeTijd(sessie.tijden[t]) ? '' : 'fout';
      }, false);
      return el('span', { className: 'tijd' }, invoer,
        knop('×', () => wijzig(() => sessie.tijden.splice(t, 1)), { title: 'Tijd verwijderen' }));
    });

    return el('div', { className: 'sessie' },
      el('div', { className: 'rij' },
        keuze('Soort', sessie, 'soort', '+ Nieuwe soort…'),
        keuze('Lokaal', sessie, 'lokaal', '+ Nieuw lokaal…'),
      ),
      el('div', { className: 'tijden' }, ...tijden,
        knop('+ tijd', () => wijzig(() => sessie.tijden.push('')))),
      el('div', { className: 'knoppen' },
        knop('↑', () => verplaats(i - 1), { disabled: i === 0, title: 'Omhoog' }),
        knop('↓', () => verplaats(i + 1), { disabled: i === sessies.length - 1, title: 'Omlaag' }),
        knop('Dupliceren', () => wijzig(() => sessies.splice(i + 1, 0, structuredClone(sessie)))),
        knop('Verwijderen', () => wijzig(() => sessies.splice(i, 1)), { className: 'gevaar' }),
      ),
    );
  }

  // ---------- opleidingen ----------

  // De sleutel volgt de naam: "Leraar Biologie" wordt "leraar-biologie".
  function werkSleutelBij() {
    const basis = maakSleutel(data[gekozen].naam);
    if (!basis) return; // lege naam: oude sleutel houden
    // Krijgt een opleiding haar oude naam terug, dan ook haar oude sleutel.
    const oud = Object.keys(origineel).find((k) => origineel[k].naam === data[gekozen].naam
      && (k === gekozen || !Object.hasOwn(data, k)));
    const nieuw = oud ?? vrijeSleutel(basis, gekozen);
    // Opnieuw opbouwen zodat de volgorde gelijk blijft.
    data = Object.fromEntries(Object.entries(data).map(([k, v]) => [k === gekozen ? nieuw : k, v]));
    gekozen = nieuw;
  }

  function voegOpleidingToe(basis, opleiding) {
    wijzig(() => {
      gekozen = vrijeSleutel(basis);
      data[gekozen] = opleiding;
      $('zoek').value = '';
      $('filter').value = '';
    });
  }

  function nieuweOpleiding() {
    const naam = prompt('Naam van de nieuwe opleiding:')?.trim();
    if (!naam) return;
    voegOpleidingToe(maakSleutel(naam) || 'opleiding', { naam, categorie: $('filter').value, sessies: [] });
  }

  function dupliceerOpleiding() {
    const kopie = structuredClone(data[gekozen]);
    kopie.naam += ' (kopie)';
    voegOpleidingToe(maakSleutel(kopie.naam), kopie);
  }

  function verwijderOpleiding() {
    if (!confirm(`"${data[gekozen].naam || gekozen}" verwijderen?`)) return;
    wijzig(() => delete data[gekozen]);
  }

  function vervangLokaal() {
    const oud = $('oudLokaal').value.trim();
    const nieuw = $('nieuwLokaal').value.trim();
    if (!oud || !nieuw) return meld('Vul beide lokalen in');
    const raak = alleSessies().filter((s) => s.lokaal === oud);
    wijzig(() => raak.forEach((s) => (s.lokaal = nieuw)));
    meld(`${raak.length} sessie(s) aangepast`);
  }

  // ---------- start ----------

  $('laadTekst').onclick = () => laad($('importTekst').value);
  $('importTekst').oninput = werkLaadknopBij;
  werkLaadknopBij();
  $('kiesBestand').onclick = () => $('bestand').click();
  $('bestand').onchange = async (e) => {
    await laadBestand(e.target.files[0]);
    e.target.value = '';
  };
  $('nieuwImport').onclick = toonImport;
  $('download').onclick = download;
  $('kopieer').onclick = kopieer;
  $('ongedaan').onclick = ongedaan;
  $('nieuweOpleiding').onclick = nieuweOpleiding;
  $('vervang').onclick = vervangLokaal;
  $('nieuwLokaal').onchange = () => {
    const select = $('nieuwLokaal');
    if (select.value === NIEUW) {
      vulKeuzelijst(select, waardenVoor('lokaal'), gekozenWaarde(select) ?? '', '+ Nieuw lokaal…');
    }
  };
  $('zoek').oninput = tekenLijst;
  $('filter').onchange = tekenLijst;

  const paneel = $('importPaneel');
  paneel.ondragover = (e) => { e.preventDefault(); paneel.classList.add('sleep'); };
  paneel.ondragleave = () => paneel.classList.remove('sleep');
  paneel.ondrop = (e) => {
    e.preventDefault();
    paneel.classList.remove('sleep');
    laadBestand(e.dataTransfer.files[0]);
  };

  // Niet-gedownload werk terughalen na herladen van de pagina.
  try {
    const concept = localStorage.getItem(OPSLAG);
    if (concept) {
      data = controleer(JSON.parse(concept));
      origineel = JSON.parse(localStorage.getItem(OPSLAG_ORIGINEEL)) ?? structuredClone(data);
      toonEditor();
      meld('Je vorige concept is hersteld');
    }
  } catch { data = null; toonImport(); }
})();