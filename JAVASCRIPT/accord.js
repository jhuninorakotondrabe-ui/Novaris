// ===== Textes légaux =====
const DOCS = {
    conf: {
        titre: "Politique de confidentialité",
        html: `<p><em>Dernière mise à jour : 13 novembre 2026</em></p>
        <h3>1. Données collectées</h3><p>À la création du compte : adresse email, pseudo et mot de passe (stocké de façon chiffrée, jamais en clair).</p>
        <h3>2. Pourquoi on les utilise</h3><p>Uniquement pour créer ton compte, te connecter et faire fonctionner le service.</p>
        <h3>3. Partage des données</h3><p>On ne vend jamais tes données. Les messages, fichiers et photos que tu envoies dans le chat sont transmis à Groq, notre fournisseur d'IA, uniquement pour générer les réponses.</p>
        <h3>4. Durée de conservation</h3><p>Tant que ton compte existe. Après suppression, les données conservées par Novaris sont supprimées sous 30 jours.</p>
        <h3>5. Tes droits</h3><p>Tu peux demander l'accès, la modification ou la suppression de tes données à <strong>jhunino.rakotondrabe@gmail.com</strong></p>
        <h3>6. Sécurité</h3><p>On fait de notre mieux pour protéger tes données, mais aucun système n'est sûr à 100 %.</p>
        <h3>7. Modifications</h3><p>En cas de changement important, tu seras prévenu.</p>`
    },
    cgu: {
        titre: "Conditions d'utilisation",
        html: `<p><em>Dernière mise à jour : 13 novembre 2026</em></p>
        <h3>1. Acceptation</h3><p>En créant un compte, tu acceptes ces conditions.</p>
        <h3>2. Ton compte</h3><p>Tu es responsable de ton mot de passe et de tout ce qui se passe avec ton compte. Les informations données doivent être exactes.</p>
        <h3>3. Règles d'utilisation</h3><ul><li>Pas de contenu illégal, haineux ou harcelant</li><li>Pas de piratage ni de surcharge du service</li><li>Pas d'usurpation d'identité</li><li>Pas d'usage automatisé abusif (bots, scraping)</li></ul>
        <h3>4. Suspension</h3><p>Un compte qui ne respecte pas ces règles peut être suspendu ou banni, sans préavis si nécessaire.</p>
        <h3>5. Service « tel quel »</h3><p>Novaris est proposé sans garantie et peut être modifié ou interrompu à tout moment.</p>
        <h3>6. Contact</h3><p><strong>jhunino.rakotondrabe@gmail.com</strong></p>`
    }
};

// ==========étoiles===========
for (let i = 0; i <70; i++) {
const e = document.createElement('div');
const t = Math.random() * 2 + 1;
e.className = 'etoile';
e.style.cssText = `width:${t}px; height:${t}px; left:${Math.random()*100}%;top:${Math.random()*100}%;animation-delay:${Math.random()*3}s`;
document.body.appendChild(e);
}

// =================Case à cocher=================
const caseAccord = document.getElementById('accord');
const btnAccepter = document.getElementById('btnAccepter');
caseAccord.addEventListener('change', ()=>{
    btnAccepter.disabled = !caseAccord.checked;
});


//  Fenêtre des texte
const fenetre = document.getElementById('fenetre');
document.querySelectorAll('[data-doc]').forEach(lien =>{
    lien.addEventListener('click', ev =>{
        ev.preventDefault();
        ev.stopPropagation();
        const d = DOCS[lien.dataset.doc];
        document.getElementById('dlgTitre').textContent = d.titre;
        document.getElementById('dlgTexte').innerHTML = d.html;
        fenetre.showModal();
    })
})
document.getElementById('fermer').addEventListener('click', () => fenetre.close());


// Clic en dehors de la fenêtre = fermer
fenetre.addEventListener('click', ev => { if (ev.target === fenetre) fenetre.close(); });

// =========== Boutons =================
const msg = document.getElementById('message');

btnAccepter.addEventListener('click', async () => {
    if (!caseAccord.checked) return;
    btnAccepter.disabled = true; // évite les doubles clics

    try {
        // Envoie l'acceptation au serveur
        const rep = await fetch('accepter.php', { method: 'POST' });
        const data = await rep.json();

        if (data.ok) {
            msg.textContent = "MERCI, Bienvenue";
            window.location.href = './chat.php';
        } else {
            msg.textContent = "Erreur : " + (data.erreur || "réessaie.");
            btnAccepter.disabled = false;
        }
    } catch (e) {
        console.error(e); // détail visible dans F12 > Console
        msg.textContent = "Erreur, réessaie.";
        btnAccepter.disabled = false;
    }
});

// Refuser = vraie déconnexion
document.getElementById('btnRefuser').addEventListener('click', () => {
    window.location.href = 'deconnexion.php';
});
