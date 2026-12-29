(() => {
  "use strict";

  // ---------- Dossier scellé : données et médias sont chiffrés (AES) dans d/ ----------
  const SCEAU = "PARMIGIANI — Fascicolo AMORE · Rif. AMORE/04";
  const octets = (t) => new TextEncoder().encode(t);
  const hexa = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  let cleBrute, cleAes;
  const cache = {};

  async function nomNeutre(chemin) {
    const tout = new Uint8Array([...new Uint8Array(cleBrute), ...octets(chemin)]);
    return hexa(await crypto.subtle.digest("SHA-256", tout)).slice(0, 12) + ".bin";
  }
  async function dechiffrer(nom) {
    const r = await fetch("d/" + nom);
    if (!r.ok) throw new Error("absent");
    const tout = await r.arrayBuffer();
    return crypto.subtle.decrypt({ name: "AES-CBC", iv: tout.slice(0, 16) }, cleAes, tout.slice(16));
  }
  // Média → adresse lisible par le navigateur (gardée en cache)
  async function media(nom) {
    if (!nom || !(window.MEDIAS || {})[nom]) throw new Error("absent");
    if (!cache[nom]) cache[nom] = dechiffrer(nom).then((b) => URL.createObjectURL(new Blob([b], { type: window.MEDIAS[nom] })));
    return cache[nom];
  }
  async function mediaBrut(nom) {
    if (!nom || !(window.MEDIAS || {})[nom]) throw new Error("absent");
    return dechiffrer(nom);
  }

  async function ouvrirDossier() {
    cleBrute = await crypto.subtle.digest("SHA-256", octets(SCEAU));
    cleAes = await crypto.subtle.importKey("raw", cleBrute, "AES-CBC", false, ["decrypt"]);
    const code = new TextDecoder().decode(await dechiffrer(await nomNeutre("donnees")));
    const url = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    await new Promise((ok, ko) => {
      const s = document.createElement("script");
      s.src = url; s.onload = ok; s.onerror = ko;
      document.head.appendChild(s);
    });
  }

  ouvrirDossier().then(jeu).catch(() => {
    document.getElementById("chargement").textContent = "Le dossier AMORE est illisible. Rechargez la page.";
  });

  function jeu() {
  document.getElementById("chargement").remove();
  const C = window.CONFIG;
  marquerCartes(C);
  const CLE = "amore-etat-v3";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  // ---------- Remise à zéro : ajouter ?reset à l'adresse ----------
  if (new URLSearchParams(location.search).has("reset")) {
    localStorage.removeItem(CLE);
    history.replaceState(null, "", location.pathname);
  }

  // ---------- État (sauvegardé : un rechargement ne perd rien) ----------
  const etatInitial = () => ({
    debut: null, fin: null, penalites: 0, erreurs: 0,
    resolus: [], indicesVus: {}, cesar: false, epilogueVu: false, ecoutes: [],
    pause: null, pauseTotal: 0, courriers: [], courriersLus: [], leurresVus: [],
    cassettes: Object.keys(C.cassettes).filter((k) => C.cassettes[k].auDepart),
  });
  let etat;
  try { etat = Object.assign(etatInitial(), JSON.parse(localStorage.getItem(CLE)) || {}); }
  catch { etat = etatInitial(); }
  const sauver = () => localStorage.setItem(CLE, JSON.stringify(etat));

  // ---------- Utilitaires ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\s+/g, "");
  const normCarte = (s) => String(s || "").trim().toUpperCase().replace(/^0+(?=.)/, "");
  const msg = (type, html) => `<div class="msg msg-${type}">${html}</div>`;
  const deux = (n) => String(n).padStart(2, "0");
  const fmtMs = (ms) => {
    const s = Math.floor(Math.abs(ms) / 1000);
    return (ms < 0 ? "+" : "") + deux(Math.floor(s / 60)) + ":" + deux(s % 60);
  };
  const fmtS = (t) => Math.floor(t / 60) + ":" + deux(Math.floor(t % 60));

  // ---------- Sons ----------
  let actx;
  function son(type) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.connect(g); g.connect(actx.destination);
      let duree = 0.6, volume = 0.15;
      if (type === "ok") {
        o.type = "triangle";
        o.frequency.setValueAtTime(523, t); o.frequency.setValueAtTime(659, t + 0.12); o.frequency.setValueAtTime(784, t + 0.24);
      } else if (type === "clic") {
        o.type = "square"; o.frequency.setValueAtTime(1800, t); duree = 0.04; volume = 0.05;
      } else {
        o.type = "sawtooth"; o.frequency.setValueAtTime(130, t);
      }
      g.gain.setValueAtTime(volume, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + duree);
      o.start(t); o.stop(t + duree + 0.05);
    } catch { /* pas de son, tant pis */ }
  }

  // ---------- Écrans & chrono ----------
  const afficher = (id) => $$(".ecran").forEach((e) => e.classList.toggle("cache", e.id !== id));
  // chrono qui monte : temps écoulé (hors pauses) + pénalités
  const ecouleMs = () => ((etat.fin || etat.pause || Date.now()) - etat.debut - etat.pauseTotal)
    + etat.penalites * 60000;

  function tick() {
    $("#chrono").textContent = fmtMs(ecouleMs());
  }
  setInterval(() => { if (etat.debut && !etat.fin && !etat.pause) tick(); }, 250);

  $("#date-jour").textContent = new Date().toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
  $("#texte-intro").innerHTML = C.intro;
  $("#btn-commencer").onclick = () => {
    etat.debut = Date.now(); sauver();
    afficher("ecran-jeu"); tick();
  };

  // ---------- Fenêtre (lettre, pause, remise à zéro) ----------
  let fermable = true;
  function ouvrirModale(html, boutons, peutFermer = true) {
    fermable = peutFermer;
    $("#modale-contenu").innerHTML = html;
    const zone = $("#modale-boutons");
    zone.innerHTML = "";
    boutons.forEach((b) => {
      const el = document.createElement("button");
      el.className = b.classe || "btn-principal";
      el.textContent = b.texte;
      el.onclick = b.action;
      zone.appendChild(el);
    });
    $("#modale").classList.remove("cache");
  }
  const fermerModale = () => $("#modale").classList.add("cache");
  $("#modale").onclick = (e) => { if (e.target.id === "modale" && fermable) fermerModale(); };
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && fermable) fermerModale(); });

  // Relire l'ordre de mission
  $("#btn-lettre").onclick = () => ouvrirModale(
    `<h2>Ordine di missione</h2><div class="texte">${C.intro}</div>`,
    [{ texte: "Fermer", action: fermerModale }]);

  // Pause : le chrono est figé tant que la fenêtre est ouverte
  function afficherPause() {
    audio.pause(); arreterMachine();
    ouvrirModale(
      `<div class="sceau" id="sceau-pause">⏸</div><h2 class="centre">Enquête en pause</h2>
       <p class="centre">Le chrono est arrêté. Prenez un café, les indices ne s'envoleront pas.</p>
       <input id="saisie-pause" class="saisie-invisible" autocomplete="off" autocapitalize="off" spellcheck="false" aria-hidden="true" tabindex="-1">`,
      [{ texte: "Reprendre l'enquête", action: reprendre }], false);
    // Sur téléphone : toucher le ⏸ ouvre le clavier (champ invisible)
    const champ = $("#saisie-pause");
    $("#sceau-pause").onclick = () => champ.focus();
    champ.oninput = () => { const l = champ.value.slice(-1); champ.value = ""; if (l) tricheLettre(l); };
  }

  // ---------- Triche : en pause, taper « cheat » d'affilée débloque tout ----------
  const MOT_TRICHE = "cheat";
  let triche = "";
  function tricheLettre(l) {
    if (!etat.pause) { triche = ""; return; }
    triche += l.toLowerCase();
    if (!MOT_TRICHE.startsWith(triche)) triche = MOT_TRICHE.startsWith(l.toLowerCase()) ? l.toLowerCase() : "";
    if (triche === MOT_TRICHE) { triche = ""; toutDebloquer(); }
  }
  document.addEventListener("keydown", (e) => {
    if (!etat.pause || e.target.id === "saisie-pause") return;
    if (e.key.length === 1) tricheLettre(e.key); else triche = "";
  });
  // Toute autre action (clic, toucher) remet le mot à zéro
  document.addEventListener("pointerdown", (e) => { if (e.target.id !== "sceau-pause") triche = ""; }, true);

  function toutDebloquer() {
    Object.keys(C.cassettes).forEach((k) => { if (!etat.cassettes.includes(k)) etat.cassettes.push(k); });
    Object.keys(C.courriers).forEach((k) => { if (!etat.courriers.includes(k)) etat.courriers.push(k); });
    Object.keys(C.codes).forEach((k) => { if (!C.codes[k].fin && !etat.resolus.includes(k)) etat.resolus.push(k); });
    etat.cesar = true; etat.triche = true;
    sauver(); son("ok");
    rendreScelle(); majBadge(); rendreCassettes(); rendreCourrier(); rendreRaccourcis();
    const p = document.createElement("p");
    p.className = "centre triche-ok";
    p.textContent = "🔓 Tout est débloqué : cassettes, courriers, César, et un accès direct à chaque cadenas et chaque machine.";
    $("#modale-contenu").appendChild(p);
  }
  function reprendre() {
    if (etat.pause) { etat.pauseTotal += Date.now() - etat.pause; etat.pause = null; sauver(); }
    fermerModale(); tick();
  }
  $("#btn-pause").onclick = () => {
    if (etat.fin || etat.pause) return;
    etat.pause = Date.now(); sauver(); tick();
    afficherPause();
  };

  // Remise à zéro, avec confirmation
  $("#btn-reset").onclick = () => ouvrirModale(
    `<h2>Tout recommencer ?</h2>
     <p>Le chrono, les codes trouvés, les indices consultés, les cassettes débloquées… tout sera effacé.
     L'enquête reprendra depuis le tout début.</p>`,
    [{ texte: "Annuler", classe: "btn", action: fermerModale },
     { texte: "Tout effacer", classe: "btn-principal danger", action: () => { localStorage.removeItem(CLE); location.href = location.pathname; } }]);

  // bouton discret en bas du rapport final : même confirmation que ↺
  $("#btn-recommencer").onclick = () => $("#btn-reset").onclick();

  // ---------- Menu ----------
  let arreterMachine = () => {};
  function ouvrirPanneau(nom) {
    $$(".panneau").forEach((p) => p.classList.toggle("cache", p.id !== "panneau-" + nom));
    $$(".menu button").forEach((b) => b.classList.toggle("actif", b.dataset.panneau === nom));
    arreterMachine();
    if (nom !== "cassettes") audio.pause();
    if (nom === "cassettes") rendreCassettes();
    if (nom === "scelle") rendreScelle();
    if (nom === "courrier") rendreCourrier();
    const champ = $$(`#panneau-${nom} input`).find((x) => x.offsetParent);
    if (champ && matchMedia("(pointer:fine)").matches) champ.focus();
  }
  $$(".menu button").forEach((b) => (b.onclick = () => ouvrirPanneau(b.dataset.panneau)));

  // ---------- Codes ----------
  $("#form-code").onsubmit = (e) => {
    e.preventDefault();
    const carte = normCarte($("#code-carte").value);
    const saisie = norm($("#code-valeur").value);
    const zone = $("#code-resultat");
    const cad = C.codes[carte];
    if (!cad) { zone.innerHTML = msg("neutre", `Aucun cadenas sur la carte ${esc(carte)}.`); return; }
    if (norm(cad.code) === saisie) return resoudre(carte, cad, zone);
    penaliser();
    zone.innerHTML = msg("erreur", `Code erroné. Pénalité : +${C.penaliteMinutes} minutes.`);
  };

  function penaliser() {
    etat.penalites += C.penaliteMinutes; etat.erreurs++; sauver();
    son("ko"); tick();
    $("#chrono").classList.remove("penalite"); void $("#chrono").offsetWidth; $("#chrono").classList.add("penalite");
  }

  function resoudre(carte, cad, zone) {
    const nouvelles = [];
    if (!etat.resolus.includes(carte)) {
      etat.resolus.push(carte);
      (cad.debloque || []).forEach((k) => { if (!etat.cassettes.includes(k)) { etat.cassettes.push(k); nouvelles.push(k); } });
      sauver(); son("ok");
    }
    zone.innerHTML = msg("succes", cad.message || "Code correct !")
      + nouvelles.map((k) => msg("info", `📼 Nouvelle pièce à conviction : <b>${esc(C.cassettes[k].titre)}</b>`)).join("");
    afficherImages(zone);
    if (cad.courrier) setTimeout(() => recevoirCourrier(cad.courrier), 4000);
    $("#code-valeur").value = "";
    if (cad.fin) {
      if (!etat.fin) { etat.fin = Date.now(); sauver(); }
      setTimeout(finir, 2500);
    }
  }

  // ---------- Après la triche : accès direct à chaque cadenas et chaque machine ----------
  function rendreRaccourcis() {
    if (!etat.triche) return;
    const bouton = (k, titre) => `<button class="btn-raccourci" data-k="${esc(k)}">${esc(k)}${titre ? ` · ${esc(titre)}` : ""}</button>`;
    const tri = (a, b) => +a - +b;
    const rc = $("#code-raccourcis"), rm = $("#machine-raccourcis");
    rc.innerHTML = `<p class="petit">🔓 Accès direct :</p>` + Object.keys(C.codes).filter((k) => !C.codes[k].fin).sort(tri)
      .map((k) => bouton(k)).join("");
    rm.innerHTML = `<p class="petit">🔓 Accès direct :</p>` + Object.keys(C.machines).filter((k) => MACHINES[C.machines[k].type]).sort(tri)
      .map((k) => bouton(k, C.machines[k].titre)).join("");
    rc.querySelectorAll("button").forEach((b) => (b.onclick = () => {
      son("clic"); $("#code-carte").value = b.dataset.k; resoudre(b.dataset.k, C.codes[b.dataset.k], $("#code-resultat"));
    }));
    rm.querySelectorAll("button").forEach((b) => (b.onclick = () => {
      son("clic"); arreterMachine(); $("#machine-carte").value = b.dataset.k;
      const m = C.machines[b.dataset.k]; MACHINES[m.type]($("#machine-resultat"), m, b.dataset.k);
    }));
    rc.classList.remove("cache"); rm.classList.remove("cache");
  }

  // ---------- Indices ----------
  $("#form-indice").onsubmit = (e) => { e.preventDefault(); rendreIndices(normCarte($("#indice-carte").value)); };

  function rendreIndices(carte) {
    const liste = C.indices[carte], zone = $("#indice-resultat");
    if (!liste) { zone.innerHTML = msg("neutre", `Aucun indice pour la carte ${esc(carte)}.`); return; }
    const vus = etat.indicesVus[carte] || 0;
    let h = `<p class="petit">Carte ${esc(carte)} — ${liste.length} indice${liste.length > 1 ? "s" : ""} disponible${liste.length > 1 ? "s" : ""}</p>`;
    liste.forEach((t, i) => {
      if (i < vus) h += `<div class="indice"><b>Indice ${i + 1}</b> — ${t}</div>`;
      else if (i === vus) h += `<button class="btn" id="btn-reveler">Révéler l'indice ${i + 1}</button>`;
    });
    zone.innerHTML = h;
    const b = $("#btn-reveler");
    if (b) b.onclick = () => { etat.indicesVus[carte] = vus + 1; sauver(); rendreIndices(carte); };
  }

  // ---------- Machines ----------
  $("#form-machine").onsubmit = (e) => {
    e.preventDefault();
    arreterMachine();
    const carte = normCarte($("#machine-carte").value);
    const m = C.machines[carte], zone = $("#machine-resultat");
    if (!m || !MACHINES[m.type]) { zone.innerHTML = msg("neutre", `Aucune machine sur la carte ${esc(carte)}.`); return; }
    MACHINES[m.type](zone, m, carte);
  };

  const MACHINES = {
    // Magnétophone : rend une cassette disponible
    cassette(zone, m) {
      const k = m.cassette, deja = etat.cassettes.includes(k);
      if (!deja) { etat.cassettes.push(k); sauver(); son("ok"); }
      zone.innerHTML = `
        <div class="machine">
          <p class="machine-titre">${esc(m.titre || "Magnétophone")}</p>
          <p>${m.texte || ""}</p>
          ${msg("info", `📼 ${deja ? "Déjà parmi" : "Nouvelle pièce à conviction dans"} vos <b>Cassettes</b> : ${esc(C.cassettes[k].titre)} ${esc(C.cassettes[k].sousTitre || "")}`)}
        </div>`;
    },

    // Zoom sur un pâté de maisons du plan : façades numérotées (ou rien de suspect)
    zoom(zone, m, carte) {
      let amende = "";
      if (m.leurre && !etat.triche) {
        etat.leurresVus = etat.leurresVus || [];
        if (!etat.leurresVus.includes(carte)) {
          etat.leurresVus.push(carte); penaliser();
          amende = msg("erreur", `Fausse piste : vous avez perdu du temps. Pénalité : +${C.penaliteMinutes} minutes.`);
        }
      }
      zone.innerHTML = amende + `
        <div class="machine">
          <p class="machine-titre">🔎 ${esc(m.titre || "")}</p>
          <p>${m.texte || ""}</p>
          ${m.facades ? `<div class="zoom-facades">${m.facades.map((f) => `
            <figure class="zoom-facade"><img class="agrandissable" alt="" data-media="${f.image}"><figcaption>${esc(f.numero)}</figcaption></figure>`).join("")}
          </div>` : ""}
        </div>`;
      afficherImages(zone);
    },

    // Les arrêtés : portraits qui se retournent au clic
    arretes(zone, m) {
      zone.innerHTML = `
        <div class="machine">
          <p class="machine-titre">${esc(m.titre || "")}</p>
          <p>${m.texte || ""}</p>
          <div class="arretes">${C.arretes.map((a, i) => `
            <button class="arrete" data-i="${i}" aria-label="${esc(a.nom)}">
              <span class="arrete-face"><img alt=""><span class="arrete-nom">${esc(a.nom)}</span></span>
              <span class="arrete-dos"><b>${esc(a.nom)}</b><span class="arrete-texte">🗣 Déposition ci-dessous</span></span>
            </button>`).join("")}
          </div>
          <div class="deposition cache"></div>
          <div class="arrete-video cache"><video class="ecran-video" controls playsinline></video>
            <p class="msg-discret etat-machine"></p>
            <button class="btn-page fermer-video">✕ Fermer la vidéo</button></div>
        </div>`;
      const video = zone.querySelector(".arrete-video video"), boite = zone.querySelector(".arrete-video");
      const fermerVideo = () => { video.pause(); boite.classList.add("cache"); };
      boite.querySelector(".fermer-video").onclick = () => { son("clic"); fermerVideo(); };
      zone.querySelectorAll(".arrete").forEach((b) => {
        const a = C.arretes[b.dataset.i];
        media(a.image).then((u) => (b.querySelector("img").src = u)).catch(() => b.classList.add("sans-photo"));
        b.onclick = () => {
          son("clic");
          if (a.video) {
            zone.querySelector(".deposition").classList.add("cache");
            boite.classList.remove("cache");
            boite.querySelector(".etat-machine").textContent = "";
            media(a.video).then((u) => { video.src = u; video.play().catch(() => {}); })
              .catch(() => (boite.querySelector(".etat-machine").textContent = "Signal perdu… (vidéo manquante)"));
            boite.scrollIntoView({ behavior: "smooth", block: "center" });
          } else {
            fermerVideo();   // un autre portrait referme la vidéo
            b.classList.toggle("retourne");
            const dep = zone.querySelector(".deposition");
            if (b.classList.contains("retourne")) {
              // déposition en plusieurs pages (a.pages) ou d'un bloc (a.texte) ; on repart toujours de la page 1
              const pages = a.pages || [a.texte || ""];
              const page = (p) => {
                const fin = p === pages.length - 1;
                dep.innerHTML = `<p class="deposition-nom">Déposition de ${esc(a.nom)}</p>
                  <div class="deposition-page">${pages[p]}</div>
                  ${pages.length > 1 ? `<div class="deposition-nav">
                    <button class="btn-page" data-p="${p - 1}" ${p === 0 ? "disabled" : ""}>‹ Page précédente</button>
                    <span class="deposition-folio">${fin ? "Fin de la déposition" : "Page " + (p + 1)}</span>
                    <button class="btn-page" data-p="${p + 1}" ${fin ? "disabled" : ""}>Page suivante ›</button>
                  </div>` : ""}`;
                dep.querySelectorAll(".btn-page").forEach((x) => (x.onclick = () => { son("clic"); page(+x.dataset.p); }));
              };
              page(0);
              dep.classList.remove("cache");
              dep.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
            if (a.courrier && b.classList.contains("retourne")) setTimeout(() => recevoirCourrier(a.courrier), 1500);
          }
        };
      });
      arreterMachine = () => video.pause();
    },

    // Téléviseur : lit une vidéo
    video(zone, m) {
      zone.innerHTML = `
        <div class="machine">
          <p class="machine-titre">${esc(m.titre || "Téléviseur")}</p>
          <p>${m.texte || ""}</p>
          <video class="ecran-video" controls playsinline preload="metadata"></video>
          <p class="msg-discret etat-machine"></p>
        </div>`;
      const v = zone.querySelector("video");
      const perdu = () => (zone.querySelector(".etat-machine").textContent = "Signal perdu… (vidéo manquante)");
      v.onerror = perdu;
      media(m.fichier).then((u) => (v.src = u)).catch(perdu);
      arreterMachine = () => v.pause();
    },

    // Lecteur de bande : à l'endroit ou à l'envers
    envers(zone, m) {
      zone.innerHTML = `
        <div class="machine">
          <p class="machine-titre">${esc(m.titre || "Magnétophone")}</p>
          <p>${m.texte || ""}</p>
          <div class="commandes">
            <button data-sens="1" title="Lecture">▶</button>
            <button data-sens="-1" title="Lecture inversée">◀</button>
            <button data-stop title="Stop">⏹</button>
          </div>
          <p class="msg-discret etat-machine"></p>
        </div>`;
      const etatEl = zone.querySelector(".etat-machine");
      let ctx, endroit, envers, src;
      async function charger() {
        if (endroit) return;
        etatEl.textContent = "Chargement de la bande…";
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        endroit = await ctx.decodeAudioData(await mediaBrut(m.fichier));
        envers = ctx.createBuffer(endroit.numberOfChannels, endroit.length, endroit.sampleRate);
        for (let c = 0; c < endroit.numberOfChannels; c++) envers.copyToChannel(endroit.getChannelData(c).slice().reverse(), c);
        etatEl.textContent = "";
      }
      const stop = () => { if (src) { src.onended = null; try { src.stop(); } catch {} src = null; } etatEl.textContent = ""; };
      arreterMachine = stop;
      zone.querySelectorAll("[data-sens]").forEach((b) => (b.onclick = async () => {
        try { await charger(); } catch { etatEl.textContent = "Bande illisible…"; return; }
        stop();
        src = ctx.createBufferSource();
        src.buffer = b.dataset.sens === "1" ? endroit : envers;
        src.connect(ctx.destination);
        src.onended = () => (etatEl.textContent = "");
        src.start();
        etatEl.textContent = b.dataset.sens === "1" ? "Lecture…" : "Lecture inversée…";
      }));
      zone.querySelector("[data-stop]").onclick = stop;
    },
  };

  // ---------- Cassettes ----------
  const audio = new Audio();
  audio.preload = "metadata";
  let courante = null;

  function rendreCassettes() {
    $("#liste-cassettes").innerHTML = Object.entries(C.cassettes).map(([id, k]) => {
      const ok = etat.cassettes.includes(id);
      return `<li><button class="cassette ${ok ? "" : "verrou"} ${id === courante ? "actif" : ""}" data-id="${id}" ${ok ? "" : "disabled"}>
        <span class="etiquette">${ok ? esc(k.titre) : "Sous scellés"}</span>
        <span class="petit">${ok ? esc(k.sousTitre || "") : "🔒"}</span></button></li>`;
    }).join("");
    $$("#liste-cassettes button:not([disabled])").forEach((b) => (b.onclick = () => chargerCassette(b.dataset.id)));
  }

  function chargerCassette(id) {
    if (courante === id) return;
    courante = id;
    const k = C.cassettes[id];
    audio.removeAttribute("src");
    media(k.fichier).then((u) => { if (courante === id) audio.src = u; })
      .catch(() => { if (courante === id) $("#lecteur-erreur").textContent = "Bande vierge… (enregistrement manquant)"; });
    $("#lecteur").classList.remove("cache");
    $("#lecteur-titre").textContent = k.titre + (k.sousTitre ? " — " + k.sousTitre : "");
    $("#lecteur-erreur").textContent = "";
    rendreFinCassette();
    rendrePieceJointe();
    majCompteur(); rendreCassettes();
  }

  function majCompteur() {
    const t = audio.currentTime || 0, d = audio.duration || 0;
    $("#compteur").textContent = fmtS(t);
    $("#barre-k7").value = d ? (t / d) * 100 : 0;
  }
  audio.ontimeupdate = majCompteur;
  audio.onloadedmetadata = majCompteur;
  audio.onerror = () => { if (courante && audio.src) $("#lecteur-erreur").textContent = "Bande vierge… (enregistrement manquant)"; };
  audio.onplay = () => { $("#k7").classList.add("tourne"); $("#btn-lecture").textContent = "⏸"; };
  audio.onpause = () => { $("#k7").classList.remove("tourne"); $("#btn-lecture").textContent = "▶"; };
  audio.onended = () => {
    audio.onpause();
    if (courante && !etat.ecoutes.includes(courante)) { etat.ecoutes.push(courante); sauver(); }
    rendreFinCassette();
    const k = C.cassettes[courante];
    if (k && k.courrier) setTimeout(() => recevoirCourrier(k.courrier), 2500);
  };
  function rendreFinCassette() {
    const k = C.cassettes[courante];
    $("#lecteur-fin").innerHTML = k && k.aLaFin && etat.ecoutes.includes(courante) ? msg("info", k.aLaFin) : "";
  }

  $("#barre-k7").oninput = (e) => { if (audio.duration) audio.currentTime = (e.target.value / 100) * audio.duration; };
  $$("[data-k7]").forEach((b) => (b.onclick = () => {
    const a = b.dataset.k7;
    if (a === "lecture") audio.paused ? audio.play().catch(() => {}) : audio.pause();
    if (a === "recul") audio.currentTime = Math.max(0, audio.currentTime - 5);
    if (a === "avance") audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5);
    if (a === "stop") { audio.pause(); audio.currentTime = 0; }
    majCompteur();
  }));

  // ---------- Images chiffrées dans un message (attribut data-media) ----------
  function afficherImages(zone) {
    zone.querySelectorAll("[data-media]").forEach((el) => {
      media(el.dataset.media).then((u) => {
        if (el.tagName === "IMG") el.src = u;
        else { el.style.backgroundImage = `url('${u}')`; el.classList.add("avec-image"); }
      }).catch(() => {});
    });
  }

  // ---------- Pièce jointe de la cassette (📎 scène de crime) et visionneuse plein écran ----------
  function rendrePieceJointe() {
    const zone = $("#piece-jointe"), k = C.cassettes[courante], p = k && k.photo && (C.photos || {})[k.photo];
    zone.classList.toggle("cache", !p);
    if (!p) { zone.innerHTML = ""; return; }
    zone.innerHTML = `<button class="btn-jointe" id="btn-jointe"><span class="trombone-ico">📎</span>
        <span><b>Scène de crime</b><br><span class="petit">${esc(p.titre)} · voir en grand</span></span></button>
      <div id="jointe-photos" class="cache"></div>`;
    $("#btn-jointe").onclick = () => {
      const d = $("#jointe-photos");
      if (!d.innerHTML) {
        d.innerHTML = `<div class="photo-grille">${p.images.map((i) => `<img class="agrandissable" alt="" data-media="${i}">`).join("")}</div>
          <p class="msg-discret">Touchez une photo pour l'afficher en plein écran.</p>`;
        afficherImages(d);
      }
      d.classList.toggle("cache");
    };
  }
  document.addEventListener("click", (e) => {
    const img = e.target.closest("img.agrandissable");
    if (!img || !img.src) return;
    const v = $("#visionneuse");
    v.querySelector("img").src = img.src;
    v.classList.remove("cache");
  });
  $("#visionneuse").onclick = () => $("#visionneuse").classList.add("cache");

  // ---------- Boîte postale ----------
  function recevoirCourrier(id) {
    if (!C.courriers[id] || etat.courriers.includes(id)) return;
    etat.courriers.push(id); sauver(); son("ok");
    majBadge();
    const t = $("#notif");
    t.innerHTML = `📬 Nouveau courrier : <b>${esc(C.courriers[id].de)}</b>`;
    t.classList.remove("cache", "apparait"); void t.offsetWidth; t.classList.add("apparait");
    clearTimeout(recevoirCourrier.minuteur);
    recevoirCourrier.minuteur = setTimeout(() => t.classList.add("cache"), 6000);
    t.onclick = () => { t.classList.add("cache"); ouvrirPanneau("courrier"); lireCourrier(id); };
  }
  function majBadge() {
    const n = etat.courriers.filter((c) => !etat.courriersLus.includes(c)).length;
    const b = $("#badge-courrier");
    b.textContent = n; b.classList.toggle("cache", !n);
  }
  function rendreCourrier() {
    const liste = $("#liste-courrier");
    if (!etat.courriers.length) {
      liste.innerHTML = `<p class="msg-discret">Aucun courrier pour l'instant.</p>`;
      $("#lettre-ouverte").innerHTML = "";
      return;
    }
    liste.innerHTML = etat.courriers.slice().reverse().map((id) => {
      const c = C.courriers[id], lu = etat.courriersLus.includes(id);
      return `<button class="enveloppe ${lu ? "" : "non-lu"}" data-id="${id}">
        <span class="env-de">${lu ? "✉️" : "📩"} ${esc(c.de)}</span><span class="petit">${esc(c.objet || "")}</span></button>`;
    }).join("");
    $$("#liste-courrier .enveloppe").forEach((b) => (b.onclick = () => lireCourrier(b.dataset.id)));
  }
  function lireCourrier(id) {
    const c = C.courriers[id];
    if (!etat.courriersLus.includes(id)) { etat.courriersLus.push(id); sauver(); majBadge(); }
    rendreCourrier();
    const zone = $("#lettre-ouverte");
    zone.innerHTML = `<div class="lettre">
      <p class="lettre-de">De : <b>${esc(c.de)}</b>${c.objet ? ` · ${esc(c.objet)}` : ""}</p>
      ${c.image ? `<div class="lettre-photo"><img class="agrandissable" data-media="${c.image}" alt=""><span>📷 photo jointe</span></div>${c.image ? `<p class="msg-discret centre">Touchez la photo pour l'agrandir.</p>` : ""}` : ""}
      <div class="texte">${c.texte}</div></div>`;
    zone.querySelectorAll("img[data-media]").forEach((img) =>
      media(img.dataset.media).then((u) => { img.src = u; img.parentElement.classList.add("chargee"); }).catch(() => {}));
    zone.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ---------- Outil scellé : la roue de César ----------
  const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let crans = 0; // nombre de crans tournés (cumulé, pour une rotation fluide)

  function rendreScelle() {
    $("#scelle-verrou").classList.toggle("cache", etat.cesar);
    $("#cesar").classList.toggle("cache", !etat.cesar);
    $("#ico-scelle").textContent = etat.cesar ? "🏛️" : "🔐";
    $("#nom-scelle").textContent = etat.cesar ? "César" : "Scellé";
    if (etat.cesar) majRoue();
  }

  $("#form-scelle").onsubmit = (e) => {
    e.preventDefault();
    if (norm($("#scelle-mdp").value) === norm(C.cesar.motDePasse)) {
      etat.cesar = true; sauver(); son("ok");
      rendreScelle();
      $("#cesar").classList.add("apparition");
    } else {
      son("ko");
      $("#scelle-resultat").innerHTML = msg("erreur", "Le sceau résiste. Mot de passe incorrect.");
    }
  };

  $("#cesar-texte").innerHTML = C.cesar.texte;
  const anneau = (el) => (el.innerHTML = [...ALPHA].map((l, i) => `<span style="--i:${i}">${l}</span>`).join(""));
  anneau($("#anneau-ext"));
  anneau($("#anneau-int"));

  const lettres = () => norm($("#cesar-lettres").value).replace(/[^A-Z]/g, "");
  const decaler = (mot, k) => [...mot].map((l) => ALPHA[(ALPHA.indexOf(l) - k + 26) % 26]).join("");

  function majRoue() {
    const k = ((crans % 26) + 26) % 26;
    const mot = lettres();
    $("#anneau-int").style.transform = `rotate(${crans * (360 / 26)}deg)`;
    $("#roue-mot").textContent = mot ? decaler(mot, k) : "· · ·";
    $("#roue-mot").classList.toggle("long", mot.length > 7);
    $("#roue-decalage").textContent = `décalage : ${k}`;
    $$("#anneau-ext span").forEach((s) => s.classList.toggle("allume", mot.includes(s.textContent)));
    // le nom du coupable apparaît : l'app indique la carte du cadenas final
    const final = Object.values(C.codes).find((c) => c.fin);
    const trouve = mot && final && C.cesar.trouve && decaler(mot, k) === norm(final.code);
    $("#cesar-trouve").innerHTML = trouve ? msg("succes", C.cesar.trouve) : "";
  }

  function tourner(pas) {
    crans += pas;
    son("clic");
    majRoue();
    const m = $("#roue-mot");
    m.classList.remove("flou"); void m.offsetWidth; m.classList.add("flou");
  }

  $("#cesar-lettres").oninput = (e) => { e.target.value = lettres(); majRoue(); };
  $("#roue").onclick = () => tourner(1);
  $$(".roue-fleche").forEach((b) => (b.onclick = () => tourner(Number(b.dataset.pas))));

  // ---------- Fin : épilogue puis rapport ----------
  function finir() {
    audio.pause(); arreterMachine();
    const t = ecouleMs(), minutes = t / 60000;
    const nbIndices = Object.values(etat.indicesVus).reduce((a, b) => a + b, 0);
    const V = C.verdicts || [];
    const ici = Math.max(0, V.findIndex((v) => minutes <= v.jusqua));
    $("#fin-temps").textContent = fmtMs(t) + (etat.penalites ? ` (dont ${etat.penalites} min de pénalités)` : "");
    $("#fin-indices").textContent = nbIndices;
    $("#fin-erreurs").textContent = etat.erreurs;
    // l'échelle entière, avec sa position dedans
    $("#fin-echelle").innerHTML = V.map((v, i) => {
      const de = i ? V[i - 1].jusqua : 0;
      const tranche = v.jusqua === Infinity ? `plus de ${de} min` : i ? `${de} à ${v.jusqua} min` : `moins de ${v.jusqua} min`;
      return `<li class="${i === ici ? "ici" : ""}"><span class="tranche">${tranche}</span><span class="verdict">${esc(v.texte)}</span>${i === ici ? `<span class="vous">◀ vous</span>` : ""}</li>`;
    }).join("");
    afficher("ecran-fin");
    ecrireEpilogue(etat.epilogueVu);
  }

  // la photo souvenir, posée comme un polaroid après le « Fine. »
  function montrerPhotoFin() {
    const f = C.photoFin, fig = $("#photo-fin");
    if (!f || !fig.classList.contains("cache")) return;
    fig.querySelector("figcaption").textContent = f.legende || "";
    media(f.image).then((u) => {
      fig.querySelector("img").src = u;
      fig.classList.remove("cache");
    }).catch(() => {});
  }

  function ecrireEpilogue(instantane) {
    const zone = $("#epilogue");
    zone.innerHTML = "";
    const paras = C.epilogue.map((p) => {
      const el = document.createElement("p");
      if (p.style) el.className = p.style;
      zone.appendChild(el);
      return { el, texte: p.texte };
    });
    let minuteur, termine = false;

    const terminer = () => {
      if (termine) return;
      termine = true;
      clearTimeout(minuteur);
      paras.forEach((p) => { p.el.textContent = p.texte; p.el.classList.remove("en-cours"); });
      $("#btn-passer").classList.add("cache");
      montrerPhotoFin();
      $("#rapport").classList.remove("cache");
      if (!etat.epilogueVu) { etat.epilogueVu = true; sauver(); }
    };
    $("#btn-passer").onclick = terminer;
    if (instantane) return terminer();

    let i = 0, j = 0;
    const suivant = () => {
      if (i >= paras.length) return terminer();
      const p = paras[i];
      if (j < p.texte.length) {
        j++;
        p.el.textContent = p.texte.slice(0, j);
        p.el.classList.add("en-cours");
        const c = p.texte[j - 1];
        minuteur = setTimeout(suivant, ".…!?".includes(c) ? 260 : p.el.classList.contains("grand") ? 140 : 32);
      } else {
        p.el.classList.remove("en-cours");
        i++; j = 0;
        minuteur = setTimeout(suivant, 800);
      }
    };
    minuteur = setTimeout(suivant, 600);
  }

  // ---------- Démarrage ----------
  rendreScelle();
  majBadge();
  rendreRaccourcis();
  if (etat.fin) finir();
  else if (etat.debut) { afficher("ecran-jeu"); tick(); if (etat.pause) afficherPause(); }
  else afficher("ecran-intro");
  }
})();

// Numéros de carte cités dans les textes du jeu → pastille ronde (« carte 22 », « carte <b>22</b> », « (93) »)
function marquerCartes(o) {
  const rond = (n) => `<span class="num-carte">${n}</span>`;
  const liste = /(cartes?\s*)((?:<b>)?\d{1,2}(?:<\/b>)?(?:\s*(?:,|et)\s*(?:<b>)?\d{1,2}(?:<\/b>)?)*)(?![\d\/])/g;
  const marquer = (t) => t
    .replace(liste, (m, mot, nums) => mot + nums.replace(/(?:<b>)?(\d{1,2})(?:<\/b>)?/g, (x, n) => rond(n)))
    .replace(/\((?:<b>)?(\d{1,2})(?:<\/b>)?\)/g, (m, n) => rond(n));
  for (const k in o) {
    if (typeof o[k] === "string" && !/^(medias\/|fichier|image)/.test(o[k]) && k !== "code" && k !== "motDePasse") o[k] = marquer(o[k]);
    else if (o[k] && typeof o[k] === "object") marquerCartes(o[k]);
  }
}
