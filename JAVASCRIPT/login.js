/* ===== Réglages ===== */
const MDP_MIN = 8; // même valeur que dans traitement.php
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ===== Éléments de la page ===== */
const carte = document.getElementById("carte");
const formConnexion = document.getElementById("form-connexion");
const formInscription = document.getElementById("form-inscription");
const texteConnexion = document.getElementById("texte-connexion");
const texteInscription = document.getElementById("texte-inscription");
const erreurConnexion = document.getElementById("erreur-connexion");
const erreurInscription = document.getElementById("erreur-inscription");
const boutonConnexion = formConnexion.querySelector(".bouton-principal");
const boutonInscription = formInscription.querySelector(".bouton-principal");

/* ===== Affichage des messages (rouge = erreur, vert = succès) ===== */
function afficherMessage(zone, texte, succes = false) {
  zone.classList.toggle("succes", succes);
  zone.textContent = texte;
}

/* ===== Bascule connexion <-> inscription ===== */
function afficherMode(modeInscription) {
  carte.classList.toggle("mode-inscription", modeInscription);
  formConnexion.classList.toggle("actif", !modeInscription);
  formInscription.classList.toggle("actif", modeInscription);
  texteConnexion.classList.toggle("actif", !modeInscription);
  texteInscription.classList.toggle("actif", modeInscription);

  // On efface les messages quand on change de mode
  afficherMessage(erreurConnexion, "");
  afficherMessage(erreurInscription, "");
}
document.getElementById("btn-vers-inscription").addEventListener("click", () => afficherMode(true));
document.getElementById("btn-vers-connexion").addEventListener("click", () => afficherMode(false));



/* ===== Afficher / masquer le mot de passe ===== */
// Icônes SVG (style Feather) : oeil ouvert = mdp masqué, oeil barré = mdp visible
const SVG_OEIL = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const SVG_OEIL_BARRE = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

function ajouterOeil(input) {
  // On entoure le champ d'un conteneur pour pouvoir poser le bouton dessus
  const conteneur = document.createElement("div");
  conteneur.className = "champ-mdp";
  input.parentNode.insertBefore(conteneur, input);
  conteneur.appendChild(input);

  const bouton = document.createElement("button");
  bouton.type = "button"; // sinon il enverrait le formulaire
  bouton.className = "bouton-oeil";
  bouton.setAttribute("aria-label", "Afficher le mot de passe");
  bouton.innerHTML = SVG_OEIL;
  conteneur.appendChild(bouton);

  bouton.addEventListener("click", () => {
    // On bascule entre password (masqué) et text (visible)
    const estMasque = input.type === "password";
    input.type = estMasque ? "text" : "password";
    bouton.innerHTML = estMasque ? SVG_OEIL_BARRE : SVG_OEIL;
    bouton.setAttribute("aria-label", estMasque ? "Masquer le mot de passe" : "Afficher le mot de passe");
  });
}

// Tous les champs mot de passe de la page (connexion + inscription) reçoivent l'oeil
document.querySelectorAll('input[type="password"]').forEach(ajouterOeil);

/* ===== Envoi d'un formulaire vers PHP (sans recharger la page) ===== */
async function envoyerVersPhp(form, url, zone, bouton) {
  const texteBouton = bouton.textContent;
  bouton.disabled = true; // évite le double clic
  bouton.textContent = "Patiente...";

  try {
    const reponse = await fetch(url, { method: "POST", body: new FormData(form) });
    const data = await reponse.json(); // PHP répond en JSON : { ok, message, redirection }
    afficherMessage(zone, data.message, data.ok);

    if (data.ok && data.redirection) {
      setTimeout(() => { window.location.href = data.redirection; }, 600);
      return; // le bouton reste bloqué pendant la redirection
    }
  } catch (err) {
    console.error(err); // détails dans la console (F12)
    afficherMessage(zone, "Erreur du serveur, réessaie dans un instant.");
  }

  bouton.disabled = false;
  bouton.textContent = texteBouton;
}

/* ===== Connexion ===== */
formConnexion.addEventListener("submit", (e) => {
  e.preventDefault(); // on gère l'envoi nous-mêmes
  const email = document.getElementById("connexion-email").value.trim();
  const mdp = document.getElementById("connexion-mdp").value;

  if (!email || !mdp) {
    return afficherMessage(erreurConnexion, "Remplis ton e-mail et ton mot de passe.");
  }
  if (!REGEX_EMAIL.test(email)) {
    return afficherMessage(erreurConnexion, "Adresse e-mail invalide.");
  }

  afficherMessage(erreurConnexion, "");
  envoyerVersPhp(formConnexion, "connexion.php", erreurConnexion, boutonConnexion);
});

/* ===== Inscription ===== */
formInscription.addEventListener("submit", (e) => {
  e.preventDefault();
  const nom = document.getElementById("inscription-nom").value.trim();
  const email = document.getElementById("inscription-email").value.trim();
  const mdp = document.getElementById("inscription-mdp").value;
  const mdp2 = document.getElementById("inscription-mdp2").value;

  if (!nom || !email || !mdp || !mdp2) {
    return afficherMessage(erreurInscription, "Tous les champs sont obligatoires.");
  }
  if (nom.length < 2 || nom.length > 50) {
    return afficherMessage(erreurInscription, "Le nom doit faire entre 2 et 50 caractères.");
  }
  if (!REGEX_EMAIL.test(email)) {
    return afficherMessage(erreurInscription, "Adresse e-mail invalide.");
  }
  if (mdp.length < MDP_MIN) {
    return afficherMessage(erreurInscription, `Mot de passe trop court (${MDP_MIN} caractères min).`);
  }
  if (mdp !== mdp2) {
    return afficherMessage(erreurInscription, "Les deux mots de passe ne sont pas identiques.");
  }

  afficherMessage(erreurInscription, "");
  envoyerVersPhp(formInscription, "traitement.php", erreurInscription, boutonInscription);
});

/* ===== Fond étoilé (canvas) ===== */
function lancerEtoiles() {
  const canvas = document.getElementById("etoiles");
  const ctx = canvas.getContext("2d");
  let etoiles = [];

  function redimensionner() {
    // Taille des pixels = taille d'affichage (le CSS met 100% x 100%) : pas d'étirement
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const nombre = Math.floor((canvas.width * canvas.height) / 9000);
    etoiles = Array.from({ length: nombre }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.2 + 0.3,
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

lancerEtoiles();
