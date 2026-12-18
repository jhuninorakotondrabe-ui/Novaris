/* ===== Configuration ===== */
// La clé API et la personnalité de l'IA sont gérées côté serveur (config.php et novaris-api.php)
const URL_API = "novaris-api.php";

const CLE_STOCKAGE = "novaris_conversations";
const CLE_VOIX = "novaris_voix"; // mémorise le réglage "réponses vocales"

// Pièces jointes : limites
const MAX_PIECES = 4;               // nombre max de fichiers par message
const TAILLE_MAX_IMAGE = 1024;      // les photos sont réduites à 1024 px max (envoi plus léger)
const MAX_CARACTERES_FICHIER = 20000; // un fichier texte plus long est coupé
const MAX_OCTETS_FICHIER = 2 * 1024 * 1024; // 2 Mo max pour un fichier texte

/* ===== Éléments du DOM ===== */
const zoneMessages = document.getElementById("messages");
const champ = document.getElementById("champ");
const btnEnvoyer = document.getElementById("btnEnvoyer");
const btnNouveau = document.getElementById("btnNouveau");
const btnEffacer = document.getElementById("btnEffacer");
const btnMenu = document.getElementById("btnMenu");
const sidebar = document.getElementById("sidebar");
const historiqueEl = document.getElementById("historique");
const btnMicro = document.getElementById("btnMicro");
const btnVoix = document.getElementById("btnVoix");
const btnConv = document.getElementById("btnConv");
const btnJoindre = document.getElementById("btnJoindre");
const entreeFichier = document.getElementById("entreeFichier");
const zonePieces = document.getElementById("piecesJointes");

/* ===== État de l'application ===== */
let conversations = [];   // [{ id, titre, messages: [{ role: "user"|"model", texte }] }]
let convActive = null;    // la conversation affichée
let enAttente = false;    // true pendant qu'on attend la réponse
let piecesEnAttente = []; // fichiers choisis mais pas encore envoyés : [{ nom, type: "image"|"texte", contenu }]

/* ===== Sauvegarde en base (par utilisateur, via sauvegarder.php) ===== */
async function sauvegardermessage(role, contenu) {
  try {
    const donnees = new FormData();
    donnees.append('role', role);       // 'user' ou 'assistant'
    donnees.append('contenu', contenu);
    await fetch('sauvegarder.php', { method: 'POST', body: donnees });
  } catch (e) {
    console.warn("Sauvegarde en base impossible :", e);
  }
}

// Ancien stockage navigateur supprimé : tout est en base maintenant
function sauvegarder() {}

/* ===== Gestion des conversations ===== */
function nouvelleConversation() {
  // Si la conversation actuelle est vide, on la réutilise
  if (convActive && convActive.messages.length === 0) {
    afficherConversation();
    return;
  }
  convActive = { id: Date.now(), titre: "Nouvelle discussion", messages: [] };
  conversations.unshift(convActive);
  sauvegarder();
  afficherHistorique();
  afficherConversation();
}

function ouvrirConversation(id) {
  convActive = conversations.find((c) => c.id === id);
  afficherHistorique();
  afficherConversation();
  sidebar.classList.remove("ouverte");
}

function supprimerConversation(id) {
  // Un seul historique par user en base : supprimer une discussion avec messages l'efface en base
  const c = conversations.find((x) => x.id === id);
  if (c && c.messages.length > 0) fetch('effacer.php', { method: 'POST' });
  conversations = conversations.filter((c) => c.id !== id);
  if (convActive && convActive.id === id) {
    convActive = conversations[0] || null;
  }
  if (!convActive) {
    nouvelleConversation();
    return;
  }
  sauvegarder();
  afficherHistorique();
  afficherConversation();
}

/* ===== Affichage ===== */
function afficherHistorique() {
  historiqueEl.innerHTML = "";
  conversations.forEach((c) => {
    const ligne = document.createElement("div");
    ligne.className = "conv" + (convActive && c.id === convActive.id ? " active" : "");

    const titre = document.createElement("span");
    titre.textContent = c.titre;

    const btnSuppr = document.createElement("button");
    btnSuppr.textContent = "×";
    btnSuppr.setAttribute("aria-label", "Supprimer cette discussion");
    btnSuppr.addEventListener("click", (e) => {
      e.stopPropagation();
      supprimerConversation(c.id);
    });

    ligne.append(titre, btnSuppr);
    ligne.addEventListener("click", () => ouvrirConversation(c.id));
    historiqueEl.appendChild(ligne);
  });
}

function afficherConversation() {
  zoneMessages.innerHTML = "";
  if (!convActive || convActive.messages.length === 0) {
    afficherAccueil();
  } else {
    convActive.messages.forEach((m) => ajouterBulle(m.role === "user" ? "user" : "bot", m.texte, false, m.pieces || []));
  }
  descendre();
  champ.focus();
}

function afficherAccueil() {
  const bloc = document.createElement("div");
  bloc.className = "accueil";
  bloc.innerHTML = `
    <h2>Bienvenue sur Novaris</h2>
    <p>Pose une question, demande de l'aide pour du code ou lance une idée. Je suis là.</p>
    <div class="suggestions"></div>
  `;
  const exemples = [
    "Explique-moi le CSS flexbox",
    "Donne-moi une idée de projet web",
    "Résume l'histoire de l'espace",
  ];
  const conteneur = bloc.querySelector(".suggestions");
  exemples.forEach((txt) => {
    const b = document.createElement("button");
    b.textContent = txt;
    b.addEventListener("click", () => envoyer(txt));
    conteneur.appendChild(b);
  });
  zoneMessages.appendChild(bloc);
}

// Échappe le HTML pour éviter d'injecter du code dans la page
function echapper(texte) {
  return texte
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Mini-formatage : blocs de code, code en ligne, gras, paragraphes
function formater(texte) {
  let html = echapper(texte);
  html = html.replace(/```(?:\w+)?\n?([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);
  html = html.replace(/`([^`\n]+)`/g, "<code>$1</code>");
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  // Paragraphes (on ne touche pas aux blocs <pre>)
  return html
    .split(/(<pre>[\s\S]*?<\/pre>)/g)
    .map((morceau) =>
      morceau.startsWith("<pre>")
        ? morceau
        : morceau
            .split(/\n{2,}/)
            .filter((p) => p.trim())
            .map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`)
            .join("")
    )
    .join("");
}

function ajouterBulle(type, texte, estErreur = false, pieces = []) {
  // Retire l'écran d'accueil s'il est affiché
  const accueil = zoneMessages.querySelector(".accueil");
  if (accueil) accueil.remove();

  const msg = document.createElement("div");
  msg.className = `msg ${type}` + (estErreur ? " erreur" : "");

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  if (type === "user") {
    avatar.textContent = "Moi";
  } else {
    // Avatar de Novaris = ton logo
    avatar.classList.add("avatar-logo");
    avatar.innerHTML = '<img src="novarislogo.png" alt="Novaris">';
  }

  const bulle = document.createElement("div");
  bulle.className = "bulle";
  if (type === "user") {
    bulle.textContent = texte; // texte brut pour les messages de l'utilisateur
    // Photos et fichiers joints au message
    if (pieces.length > 0) {
      const bloc = document.createElement("div");
      bloc.className = "pieces-msg";
      pieces.forEach((p) => {
        if (p.type === "image") {
          const im = document.createElement("img");
          im.src = p.contenu;
          im.alt = p.nom;
          bloc.appendChild(im);
        } else {
          const f = document.createElement("span");
          f.className = "puce-fichier";
          f.textContent = "📄 " + p.nom;
          bloc.appendChild(f);
        }
      });
      bulle.prepend(bloc);
    }
  } else {
    bulle.innerHTML = formater(texte);
  }

  msg.append(avatar, bulle);
  zoneMessages.appendChild(msg);
  descendre();
  return msg;
}

function afficherEcriture() {
  const msg = document.createElement("div");
  msg.className = "msg bot";
  msg.id = "ecriture";
  msg.innerHTML = `
    <div class="avatar avatar-logo"><img src="novarislogo.png" alt="Novaris"></div>
    <div class="bulle">
      <!-- Animation d'attente : constellation qui tourne et scintille -->
      <svg class="const" viewBox="0 0 64 64" aria-label="Novaris réfléchit">
        <line x1="12" y1="14" x2="34" y2="10"/><line x1="34" y1="10" x2="52" y2="28"/>
        <line x1="52" y1="28" x2="40" y2="52"/><line x1="40" y1="52" x2="14" y2="44"/>
        <line x1="14" y1="44" x2="12" y2="14"/><line x1="34" y1="10" x2="40" y2="52"/>
        <circle cx="12" cy="14" r="3"/><circle cx="34" cy="10" r="3"/><circle cx="52" cy="28" r="3"/>
        <circle cx="40" cy="52" r="3"/><circle cx="14" cy="44" r="3"/>
      </svg>
    </div>
  `;
  zoneMessages.appendChild(msg);
  descendre();
}

function retirerEcriture() {
  const el = document.getElementById("ecriture");
  if (el) el.remove();
}

function descendre() {
  zoneMessages.scrollTop = zoneMessages.scrollHeight;
}

/* ===== Appel à l'API (via novaris-api.php) ===== */
async function demanderReponse(historique) {
  // Seule l'image du dernier message qui en contient une est envoyée à l'IA (sinon trop lourd)
  let dernierAvecImage = -1;
  historique.forEach((m, i) => {
    if (m.pieces && m.pieces.some((p) => p.type === "image")) dernierAvecImage = i;
  });

  // Groq attend "assistant" au lieu de "model"
  const messages = historique.map((m, i) => {
    const role = m.role === "model" ? "assistant" : "user";
    const pieces = m.pieces || [];
    let texte = m.texte;

    // Les fichiers texte sont collés à la suite du message
    pieces
      .filter((p) => p.type === "texte")
      .forEach((p) => {
        texte += `\n\n[Fichier joint : ${p.nom}]\n${p.contenu}\n[Fin du fichier]`;
      });

    const images = pieces.filter((p) => p.type === "image");
    if (images.length === 0) return { role, content: texte };

    // Image d'un ancien message : on garde juste une mention
    if (i !== dernierAvecImage) {
      return { role, content: texte + "\n" + images.map((p) => `[Image jointe : ${p.nom}]`).join("\n") };
    }

    // Dernière image : format "vision" (texte + images)
    return {
      role,
      content: [
        { type: "text", text: texte.trim() || "Regarde cette image." },
        ...images.map((p) => ({ type: "image_url", image_url: { url: p.contenu } })),
      ],
    };
  });

  const reponse = await fetch(URL_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });

  // Le PHP doit renvoyer du JSON ; sinon on affiche une erreur claire
  let donnees;
  try {
    donnees = await reponse.json();
  } catch {
    throw new Error("Le serveur a renvoyé une réponse invalide (voir novaris-api.php).");
  }

  if (!donnees.ok) throw new Error(donnees.erreur || "Erreur du serveur.");
  return donnees.reponse;
}

/* ===== Pièces jointes (photos et fichiers texte) ===== */
function signaler(message) {
  ajouterBulle("bot", message, true);
}

// Lit un fichier texte
function lireTexte(fichier) {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader();
    lecteur.onload = () => resolve(String(lecteur.result));
    lecteur.onerror = () => reject(new Error("Lecture impossible : " + fichier.name));
    lecteur.readAsText(fichier);
  });
}

// Réduit une photo (canvas) et la renvoie en JPEG base64
function reduireImage(fichier) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      const ratio = Math.min(1, TAILLE_MAX_IMAGE / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * ratio);
      c.height = Math.round(img.height * ratio);
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff"; // fond blanc pour les PNG transparents
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Image illisible : " + fichier.name));
    };
    img.src = url;
  });
}

function estFichierTexte(f) {
  return (
    f.type.startsWith("text/") ||
    f.type === "application/json" ||
    /\.(txt|md|csv|json|html?|css|js|ts|php|py|java|c|cpp|cs|xml|yml|yaml|sql|ini|log)$/i.test(f.name)
  );
}

// Ajoute des fichiers à la liste en attente
async function ajouterFichiers(liste) {
  for (const f of liste) {
    if (piecesEnAttente.length >= MAX_PIECES) {
      signaler("Maximum " + MAX_PIECES + " fichiers par message.");
      break;
    }
    try {
      if (f.type.startsWith("image/")) {
        const contenu = await reduireImage(f);
        piecesEnAttente.push({ nom: f.name || "photo.jpg", type: "image", contenu });
      } else if (estFichierTexte(f)) {
        if (f.size > MAX_OCTETS_FICHIER) {
          signaler(f.name + " est trop gros (2 Mo max).");
          continue;
        }
        let contenu = await lireTexte(f);
        if (contenu.length > MAX_CARACTERES_FICHIER) {
          contenu = contenu.slice(0, MAX_CARACTERES_FICHIER) + "\n[... fichier coupé ...]";
          signaler(f.name + " est long : seul le début a été joint.");
        }
        piecesEnAttente.push({ nom: f.name, type: "texte", contenu });
      } else {
        signaler("Format non pris en charge : " + f.name + " (photos et fichiers texte/code seulement).");
      }
    } catch (e) {
      signaler(e.message);
    }
  }
  majPieces();
}

// Affiche les aperçus au-dessus du champ de saisie
function majPieces() {
  zonePieces.innerHTML = "";
  zonePieces.hidden = piecesEnAttente.length === 0;
  piecesEnAttente.forEach((p, i) => {
    const puce = document.createElement("div");
    puce.className = "piece";

    if (p.type === "image") {
      const mini = document.createElement("img");
      mini.src = p.contenu;
      mini.alt = "";
      puce.appendChild(mini);
    } else {
      const icone = document.createElement("span");
      icone.textContent = "📄";
      puce.appendChild(icone);
    }

    const nom = document.createElement("span");
    nom.className = "nom";
    nom.textContent = p.nom;
    puce.appendChild(nom);

    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.textContent = "×";
    retirer.setAttribute("aria-label", "Retirer " + p.nom);
    retirer.addEventListener("click", () => {
      piecesEnAttente.splice(i, 1);
      majPieces();
    });
    puce.appendChild(retirer);

    zonePieces.appendChild(puce);
  });
}

// Texte enregistré en base (les fichiers eux-mêmes ne sont pas stockés, juste leur nom)
function texteAvecMarqueurs(texte, pieces) {
  const marques = pieces.map((p) => `[${p.type === "image" ? "Image" : "Fichier"} joint : ${p.nom}]`);
  return (marques.join("\n") + "\n" + texte).trim();
}

/* ===== Envoi d'un message ===== */
async function envoyer(texteForce) {
  const texte = (texteForce ?? champ.value).trim();
  const pieces = texteForce === undefined ? piecesEnAttente.slice() : [];
  if ((!texte && pieces.length === 0) || enAttente) return;

  // Message dicté au micro ? Alors Novaris répond aussi à voix haute
  const vocal = dernierEnvoiVocal;
  dernierEnvoiVocal = false;

  if (!convActive) nouvelleConversation();

  // Ajoute le message de l'utilisateur
  convActive.messages.push({ role: "user", texte, pieces });
  if (convActive.messages.length === 1) {
    // Le titre = début du premier message (ou nom du premier fichier)
    const base = texte || pieces[0].nom;
    convActive.titre = base.length > 32 ? base.slice(0, 32) + "…" : base;
    afficherHistorique();
  }
  const bulleUser = ajouterBulle("user", texte, false, pieces);
  sauvegarder();

  champ.value = "";
  ajusterChamp();
  piecesEnAttente = [];
  majPieces();

  enAttente = true;
  btnEnvoyer.disabled = true;
  afficherEcriture();

  let texteReponse = null;
  try {
    const reponse = await demanderReponse(convActive.messages);
    texteReponse = reponse;
    retirerEcriture();
    convActive.messages.push({ role: "model", texte: reponse });
    ajouterBulle("bot", reponse);
    // Sauvegarde en base : message du user puis réponse de l'IA
    await sauvegardermessage('user', texteAvecMarqueurs(texte, pieces));
    await sauvegardermessage('assistant', reponse);
  } catch (e) {
    retirerEcriture();
    // On retire le dernier message et on remet le texte + les fichiers pour réessayer
    convActive.messages.pop();
    bulleUser.remove();
    champ.value = texte;
    ajusterChamp();
    piecesEnAttente = pieces;
    majPieces();
    sauvegarder();
    ajouterBulle("bot", e.message || "Une erreur est survenue. Réessaie.", true);
  } finally {
    enAttente = false;
    btnEnvoyer.disabled = false;
    if (!vocal) champ.focus(); // en vocal, on évite d'ouvrir le clavier
  }

  // Lecture vocale de la réponse (après le finally, pour que enAttente soit déjà false)
  if (texteReponse !== null) {
    if (modeConv) lire(texteReponse, demarrerEcoute); // conversation : on relance le micro après
    else if (voixActive || vocal) lire(texteReponse);
  } else if (modeConv) {
    arreterConversation(); // erreur : on sort du mode conversation
  }
}

/* ===== Fonctions vocales (Web Speech API) ===== */
const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
const synth = window.speechSynthesis;
const PLACEHOLDER = champ.placeholder;

let reco = null;                  // reconnaissance vocale en cours
let ecoute = false;               // true pendant que le micro écoute
let modeConv = false;             // mode conversation actif ?
let dernierEnvoiVocal = false;    // le dernier message vient du micro ?
let annule = false;               // écoute annulée (on n'envoie pas le texte)
let silences = 0;                 // nombre d'écoutes sans parole d'affilée
let idLecture = 0;                // identifiant de la lecture en cours
let voixActive = false;           // lire toutes les réponses à voix haute ?
try { voixActive = localStorage.getItem(CLE_VOIX) === "1"; } catch {}

// Nettoie le texte pour la lecture (pas de symboles, pas de code lu à voix haute)
function nettoyerPourLecture(texte) {
  return texte
    .replace(/```[\s\S]*?```/g, " (bloc de code) ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/https?:\/\/\S+/g, " lien ")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/[*#_>~]/g, "")
    .replace(/([.!?:;])\s*\n+/g, "$1 ")
    .replace(/\n+/g, ". ")
    .replace(/\s+/g, " ")
    .trim();
}

// Découpe en morceaux d'environ 180 caractères (Chrome coupe les lectures trop longues)
function decouperPourLecture(texte) {
  const phrases = nettoyerPourLecture(texte).match(/[^.!?]+[.!?]*\s*/g) || [];
  const morceaux = [];
  let courant = "";
  phrases.forEach((p) => {
    if ((courant + p).length > 180 && courant) {
      morceaux.push(courant);
      courant = p;
    } else {
      courant += p;
    }
  });
  if (courant.trim()) morceaux.push(courant);
  return morceaux;
}

function choisirVoixFr() {
  const voix = synth.getVoices();
  return voix.find((v) => v.lang === "fr-FR") || voix.find((v) => v.lang.startsWith("fr")) || null;
}

// Lit un texte à voix haute ; quandFini est appelé à la fin de la lecture
function lire(texte, quandFini) {
  if (!synth) { if (quandFini) quandFini(); return; }
  const moi = ++idLecture;   // invalide les lectures précédentes
  synth.cancel();
  synth.resume();            // Chrome reste parfois bloqué en "pause"

  const morceaux = decouperPourLecture(texte);
  if (morceaux.length === 0) { if (quandFini) quandFini(); return; }

  const voix = choisirVoixFr();
  document.body.classList.add("parle");

  // Petit délai : Chrome ignore parfois un speak() collé juste après un cancel()
  setTimeout(() => {
    if (moi !== idLecture) return; // lecture déjà remplacée ou arrêtée
    morceaux.forEach((m, i) => {
      const u = new SpeechSynthesisUtterance(m);
      u.lang = "fr-FR";
      if (voix) u.voice = voix;
      if (i === morceaux.length - 1) {
        const fin = () => {
          if (moi !== idLecture) return;
          document.body.classList.remove("parle");
          if (quandFini) quandFini();
        };
        u.onend = fin;
        u.onerror = fin;
      }
      synth.speak(u);
    });
  }, 80);
}

function arreterLecture() {
  idLecture++;
  if (synth) synth.cancel();
  document.body.classList.remove("parle");
}

// Vérifie que le micro peut fonctionner ; renvoie un message si ce n'est pas le cas
function problemeMicro() {
  if (!window.isSecureContext) {
    return "Le micro ne marche que sur une page en HTTPS (ou sur localhost). Ouvre le site avec https:// ou via localhost.";
  }
  if (!Reco) {
    return "Ton navigateur ne gère pas la reconnaissance vocale. Utilise Chrome ou Edge (Firefox ne la supporte pas).";
  }
  return "";
}

// Démarre l'écoute du micro
function demarrerEcoute() {
  if (!Reco || ecoute || enAttente) return;
  arreterLecture(); // Novaris se tait avant d'écouter (sinon il s'entend lui-même)

  reco = new Reco();
  reco.lang = "fr-FR";
  reco.interimResults = true;   // affiche le texte pendant que tu parles
  reco.continuous = false;      // s'arrête tout seul après ta phrase

  let erreur = "";
  annule = false;

  reco.onstart = () => {
    ecoute = true;
    btnMicro.classList.add("ecoute");
    champ.placeholder = "Je t'écoute…";
  };

  // On reconstruit tout le texte à chaque fois (évite les doublons sur Chrome Android)
  reco.onresult = (e) => {
    let texte = "";
    for (let i = 0; i < e.results.length; i++) texte += e.results[i][0].transcript;
    champ.value = texte.trim();
    ajusterChamp();
  };

  reco.onerror = (e) => { erreur = e.error; };

  reco.onend = () => {
    ecoute = false;
    btnMicro.classList.remove("ecoute");
    champ.placeholder = PLACEHOLDER;
    if (annule) return;

    // Erreurs bloquantes : on explique et on arrête
    if (erreur === "not-allowed" || erreur === "service-not-allowed") {
      arreterConversation("Micro refusé : autorise le micro pour ce site (cadenas à côté de l'adresse), puis réessaie. Il faut aussi être en HTTPS ou sur localhost.");
      return;
    }
    if (erreur === "audio-capture") {
      arreterConversation("Aucun micro détecté sur cet appareil.");
      return;
    }
    if (erreur === "network") {
      arreterConversation("La reconnaissance vocale a besoin d'internet (elle passe par les serveurs de Google). Vérifie ta connexion. Sur Brave elle est bloquée : utilise Chrome ou Edge.");
      return;
    }
    if (erreur === "language-not-supported") {
      arreterConversation("La langue française n'est pas disponible pour la reconnaissance vocale sur cet appareil.");
      return;
    }

    const texte = champ.value.trim();
    if (texte) {
      silences = 0;
      dernierEnvoiVocal = true;
      envoyer();
    } else if (modeConv) {
      // Rien entendu : on réessaie, mais pas indéfiniment
      silences++;
      if (silences >= 3) arreterConversation("Mode conversation arrêté : je n'ai rien entendu.");
      else setTimeout(demarrerEcoute, 300);
    } else if (erreur !== "aborted") {
      ajouterBulle("bot", "Je n'ai rien entendu. Vérifie que le bon micro est sélectionné, puis réessaie.", true);
    }
  };

  try {
    reco.start();
  } catch (e) {
    console.warn("Écoute impossible :", e);
  }
}

// Quitte le mode conversation (et coupe micro + voix)
function arreterConversation(message) {
  modeConv = false;
  btnConv.classList.remove("actif");
  btnConv.setAttribute("aria-pressed", "false");
  arreterLecture();
  if (ecoute && reco) {
    annule = true;
    reco.abort();
  }
  if (message) ajouterBulle("bot", message, true);
}

// Affiche l'état du bouton "réponses vocales"
function majBoutonVoix() {
  btnVoix.classList.toggle("actif", voixActive);
  btnVoix.setAttribute("aria-pressed", String(voixActive));
}

// Pas de synthèse vocale : on cache seulement le bouton "réponses vocales"
// (les boutons micro restent visibles et expliquent le problème au clic)
if (!synth) btnVoix.style.display = "none";
majBoutonVoix();

btnMicro.addEventListener("click", () => {
  const pb = problemeMicro();
  if (pb) { signaler(pb); return; }
  if (ecoute) { reco.stop(); return; }                 // 2e clic : fin de l'écoute, envoi
  if (document.body.classList.contains("parle")) {     // Novaris parle : on le coupe
    arreterLecture();
    if (modeConv) demarrerEcoute();
    return;
  }
  demarrerEcoute();
});

btnConv.addEventListener("click", () => {
  if (modeConv) {
    arreterConversation();
  } else {
    const pb = problemeMicro();
    if (pb) { signaler(pb); return; }
    modeConv = true;
    silences = 0;
    btnConv.classList.add("actif");
    btnConv.setAttribute("aria-pressed", "true");
    demarrerEcoute();
  }
});

btnVoix.addEventListener("click", () => {
  voixActive = !voixActive;
  try { localStorage.setItem(CLE_VOIX, voixActive ? "1" : "0"); } catch {}
  if (!voixActive && !modeConv) arreterLecture();
  majBoutonVoix();
});

/* ===== Boutons et événements des pièces jointes ===== */
btnJoindre.addEventListener("click", () => entreeFichier.click());
entreeFichier.addEventListener("change", () => {
  ajouterFichiers(Array.from(entreeFichier.files));
  entreeFichier.value = ""; // permet de rechoisir le même fichier
});

// Coller une image (Ctrl+V) dans le champ
champ.addEventListener("paste", (e) => {
  const fichiers = Array.from(e.clipboardData ? e.clipboardData.files : []);
  if (fichiers.length > 0) {
    e.preventDefault();
    ajouterFichiers(fichiers);
  }
});

// Glisser-déposer un fichier n'importe où sur la page
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener("drop", (e) => {
  e.preventDefault();
  if (e.dataTransfer && e.dataTransfer.files.length > 0) ajouterFichiers(Array.from(e.dataTransfer.files));
});

/* ===== Champ de saisie : hauteur auto + touche Entrée ===== */
function ajusterChamp() {
  champ.style.height = "auto";
  champ.style.height = Math.min(champ.scrollHeight, 160) + "px";
}

champ.addEventListener("input", ajusterChamp);
champ.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    envoyer();
  }
});

btnEnvoyer.addEventListener("click", () => envoyer());
btnNouveau.addEventListener("click", () => {
  nouvelleConversation();
  sidebar.classList.remove("ouverte");
});
btnMenu.addEventListener("click", () => sidebar.classList.toggle("ouverte"));

btnEffacer.addEventListener("click", async () => {
  if (confirm("Supprimer toutes les discussions ?")) {
    await fetch('effacer.php', { method: 'POST' }); // efface l'historique du user en base
    conversations = [];
    convActive = null;
    sauvegarder();
    nouvelleConversation();
  }
});

/* ===== Fond étoilé (canvas) ===== */
function lancerEtoiles() {
  const canvas = document.getElementById("etoiles");
  const ctx = canvas.getContext("2d");
  let etoiles = [];

  function redimensionner() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const nombre = Math.floor((canvas.width * canvas.height) / 9000);
    etoiles = Array.from({ length: nombre }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.4 + 0.3,
      phase: Math.random() * Math.PI * 2,
      vitesse: Math.random() * 0.02 + 0.005,
      couleur: ["#ffffff", "#86efc0", "#a99bf5", "#a8b8e8"][Math.floor(Math.random() * 4)],
    }));
  }

  function dessiner() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    etoiles.forEach((e) => {
      e.phase += e.vitesse; // scintillement léger
      ctx.globalAlpha = 0.45 + Math.sin(e.phase) * 0.35;
      ctx.fillStyle = e.couleur;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(dessiner);
  }

  redimensionner();
  window.addEventListener("resize", redimensionner);

  // Si l'utilisateur préfère moins d'animations : étoiles fixes
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    etoiles.forEach((e) => (e.vitesse = 0));
  }
  dessiner();
}

/* ===== Démarrage ===== */
lancerEtoiles();
const consigneNom = "L'utilisateur s'appelle " + NOM_UTILISATEUR + "." + "Appelle le par ce nom de temps en temps, de façon naturelle, sans le répéte à chaque phrase.";

// Charge l'historique du user connecté depuis la base (charger.php)
async function demarrer() {
  // Nettoie l'ancien stockage navigateur (partagé entre comptes)
  try { localStorage.removeItem(CLE_STOCKAGE); } catch {}

  conversations = [];
  try {
    const rep = await fetch('charger.php');
    if (rep.ok) {
      const lignes = await rep.json();
      if (lignes.length > 0) {
        convActive = {
          id: Date.now(),
          titre: "Ma discussion",
          // en base : 'assistant' -> dans le code : 'model'
          messages: lignes.map((m) => ({ role: m.role === "assistant" ? "model" : "user", texte: m.contenu })),
        };
        conversations = [convActive];
      }
    }
  } catch (e) {
    console.warn("Chargement de l'historique impossible :", e);
  }

  if (conversations.length === 0) {
    nouvelleConversation();
  } else {
    afficherHistorique();
    afficherConversation();
  }
}
demarrer();
