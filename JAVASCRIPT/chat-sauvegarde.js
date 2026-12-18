// À COPIER dans ton chat.js (ce n'est pas un fichier à part)

// Envoie un message au serveur pour le sauvegarder
function sauvegarder(role, contenu) {
  const data = new FormData();
  data.append('role', role);       // 'user' ou 'assistant'
  data.append('contenu', contenu);
  fetch('sauvegarder.php', { method: 'POST', body: data });
}

// Exemples d'appel :
// sauvegarder('user', texteDuUser);          // qd le user envoie un message
// sauvegarder('assistant', reponseDeNovaris); // qd la réponse de Novaris arrive
