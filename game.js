(() => {
  "use strict";
  const C = window.CONFIG;
  const CLE = "amore-etat-v2";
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
    pause: null, pauseTotal: 0,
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
  const restantMs = () => C.dureeMinutes * 60000
    - ((etat.fin || etat.pause || Date.now()) - etat.debut - etat.pauseTotal)
    - etat.penalites * 60000;

  function tick() {
    const r = restantMs(), el = $("#chrono");
    el.textContent = fmtMs(r);
    el.classList.toggle("depasse", r < 0);
    el.classList.toggle("urgent", r >= 0 && r < 5 * 60000);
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
      `<div class="sceau">⏸</div><h2 class="centre">Enquête en pause</h2>
       <p class="centre">Le chrono est arrêté. Prenez un café, les indices ne s'envoleront pas.</p>`,
      [{ texte: "Reprendre l'enquête", action: reprendre }], false);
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

  // ---------- Menu ----------
  let arreterMachine = () => {};
  function ouvrirPanneau(nom) {
    $$(".panneau").forEach((p) => p.classList.toggle("cache", p.id !== "panneau-" + nom));
    $$(".menu button").forEach((b) => b.classList.toggle("actif", b.dataset.panneau === nom));
    arreterMachine();
    if (nom !== "cassettes") audio.pause();
    if (nom === "cassettes") rendreCassettes();
    if (nom === "scelle") rendreScelle();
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
    etat.penalites += C.penaliteMinutes; etat.erreurs++; sauver();
    son("ko"); tick();
    $("#chrono").classList.remove("penalite"); void $("#chrono").offsetWidth; $("#chrono").classList.add("penalite");
    zone.innerHTML = msg("erreur", `Code erroné. Pénalité : −${C.penaliteMinutes} minutes.`);
  };

  function resoudre(carte, cad, zone) {
    const nouvelles = [];
    if (!etat.resolus.includes(carte)) {
      etat.resolus.push(carte);
      (cad.debloque || []).forEach((k) => { if (!etat.cassettes.includes(k)) { etat.cassettes.push(k); nouvelles.push(k); } });
      sauver(); son("ok");
    }
    zone.innerHTML = msg("succes", cad.message || "Code correct !")
      + nouvelles.map((k) => msg("info", `📼 Nouvelle pièce à conviction : <b>${esc(C.cassettes[k].titre)}</b>`)).join("");
    $("#code-valeur").value = "";
    if (cad.fin) {
      if (!etat.fin) { etat.fin = Date.now(); sauver(); }
      setTimeout(finir, 2500);
    }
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
    MACHINES[m.type](zone, m);
  };

  const MACHINES = {
    // Téléviseur : lit une vidéo
    video(zone, m) {
      zone.innerHTML = `
        <div class="machine">
          <p class="machine-titre">${esc(m.titre || "Téléviseur")}</p>
          <p>${m.texte || ""}</p>
          <video class="ecran-video" controls playsinline preload="metadata" src="${m.fichier}"></video>
          <p class="msg-discret etat-machine"></p>
        </div>`;
      const v = zone.querySelector("video");
      v.onerror = () => (zone.querySelector(".etat-machine").textContent = "Signal perdu… (vidéo manquante)");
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
        const r = await fetch(m.fichier);
        if (!r.ok) throw new Error("absent");
        endroit = await ctx.decodeAudioData(await r.arrayBuffer());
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
    audio.src = k.fichier;
    $("#lecteur").classList.remove("cache");
    $("#lecteur-titre").textContent = k.titre + (k.sousTitre ? " — " + k.sousTitre : "");
    $("#lecteur-erreur").textContent = "";
    rendreFinCassette();
    majCompteur(); rendreCassettes();
  }

  function majCompteur() {
    const t = audio.currentTime || 0, d = audio.duration || 0;
    $("#compteur").textContent = fmtS(t);
    $("#barre-k7").value = d ? (t / d) * 100 : 0;
  }
  audio.ontimeupdate = majCompteur;
  audio.onloadedmetadata = majCompteur;
  audio.onerror = () => { if (courante) $("#lecteur-erreur").textContent = "Bande vierge… (enregistrement manquant)"; };
  audio.onplay = () => { $("#k7").classList.add("tourne"); $("#btn-lecture").textContent = "⏸"; };
  audio.onpause = () => { $("#k7").classList.remove("tourne"); $("#btn-lecture").textContent = "▶"; };
  audio.onended = () => {
    audio.onpause();
    if (courante && !etat.ecoutes.includes(courante)) { etat.ecoutes.push(courante); sauver(); }
    rendreFinCassette();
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
    const r = restantMs();
    const nbIndices = Object.values(etat.indicesVus).reduce((a, b) => a + b, 0);
    let etoiles = 5 - (r < 0 ? 2 : 0) - Math.floor(nbIndices / 3) - Math.floor(etat.erreurs / 3);
    etoiles = Math.max(1, Math.min(5, etoiles));
    $("#fin-temps").textContent = r >= 0 ? fmtMs(r) + " restantes" : "Dépassé de " + fmtMs(r).slice(1);
    $("#fin-indices").textContent = nbIndices;
    $("#fin-erreurs").textContent = etat.erreurs;
    $("#fin-etoiles").textContent = "★".repeat(etoiles) + "☆".repeat(5 - etoiles);
    afficher("ecran-fin");
    ecrireEpilogue(etat.epilogueVu);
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
  if (etat.fin) finir();
  else if (etat.debut) { afficher("ecran-jeu"); tick(); if (etat.pause) afficherPause(); }
  else afficher("ecran-intro");
})();
