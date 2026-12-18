<?php
session_start();
require 'sql.php';
if (!isset($_SESSION['id'])) {
  header ('location: index.php'); exit;
} 
$req = $pdo->prepare("SELECT nom, conditions_acceptees FROM utilisateur WHERE  id = ?");
$req->execute([$_SESSION['id']]);
$user = $req->fetch(PDO::FETCH_ASSOC);
if (!$user || !$user['conditions_acceptees']) {
  header('location:condition.php'); exit;
}
?>

<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Novaris — Discussion</title>
  <link rel="stylesheet" href="CSS/chat.css">
  <link rel="stylesheet" href="CSS/pieces.css">
</head>
<body>



  <canvas id="etoiles" aria-hidden="true"></canvas>

  <div class="app">

    <!-- ===== Barre latérale : historique des conversations ===== -->
    <aside class="sidebar" id="sidebar">
      <div class="marque">
        <!-- Logo constellation : moitié verte / moitié violette -->
       <img src="novarislogo.png" alt="" srcset="" id="logo">
        <span class="nom">Novaris</span>
      </div>

      <button class="btn-nouveau" id="btnNouveau">+ Nouvelle discussion</button>

      <nav class="historique" id="historique" aria-label="Discussions précédentes"></nav>

      <button class="btn-effacer" id="btnEffacer">Effacer l'historique</button>
    </aside>
    <!-- ===== Zone principale ===== -->
    <main class="chat">
      <header class="chat-entete">
        <button class="btn-menu" id="btnMenu" aria-label="Ouvrir le menu">☰</button>
        <div class="entete-titre">
          <img src="novarislogo.png" alt="" srcset="" id="logoentete">
        </div>
        <div class="entete-actions">
          <!-- Accès à la section compte -->

          <a href="compte.php" class="btn-icone" aria-label="Mon compte" title="Mon compte">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/>
              <path d="M4 21a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </a>
          <!-- Lire les réponses à voix haute -->
          <button class="btn-icone" id="btnVoix" aria-label="Lire les réponses à voix haute" aria-pressed="false" title="Réponses vocales">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor"/>
              <path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </button>
          <!-- Mode conversation : on parle, Novaris répond, et ça repart -->
          <button class="btn-icone" id="btnConv" aria-label="Mode conversation vocale" aria-pressed="false" title="Mode conversation">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M4 14v-2a8 8 0 0 1 16 0v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              <rect x="3" y="13" width="4" height="7" rx="1.5" fill="currentColor"/>
              <rect x="17" y="13" width="4" height="7" rx="1.5" fill="currentColor"/>
            </svg>
          </button>
        </div>
      </header>

      <!-- Messages -->
      <section class="messages" id="messages" aria-live="polite"></section>

      <!-- Zone de saisie -->
      <footer class="saisie">
        <!-- Aperçu des fichiers / photos choisis avant l'envoi -->
        <div class="pieces-jointes" id="piecesJointes" hidden></div>

        <div class="saisie-boite">
          <!-- Bouton pour joindre une photo ou un fichier -->
          <input type="file" id="entreeFichier" multiple hidden
                 accept="image/*,.txt,.md,.csv,.json,.html,.css,.js,.ts,.php,.py,.java,.c,.cpp,.cs,.xml,.yml,.yaml,.sql,.ini,.log">
          <button id="btnJoindre" class="btn-micro btn-joindre" type="button" aria-label="Joindre un fichier ou une photo" title="Joindre un fichier ou une photo">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M21 11.5 12.5 20a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.2-8.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
          <textarea id="champ" rows="1" placeholder="Pose ta question à Novaris…" aria-label="Ton message"></textarea>
          <button id="btnMicro" class="btn-micro" aria-label="Parler" title="Parler">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <rect x="9" y="3" width="6" height="12" rx="3" fill="currentColor"/>
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
          </button>
          <button id="btnEnvoyer" class="btn-envoyer" aria-label="Envoyer">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M3 11.5 21 3l-8.5 18-2-7.5z" fill="currentColor"/>
            </svg>
          </button>
        </div>
        <p class="note">Entrée pour envoyer · Maj + Entrée pour aller à la ligne · 📎 pour joindre · 🎤 pour parler</p>
      </footer>
    </main>
  </div>

  <script>const NOM_UTILISATEUR =  <?= json_encode($user['nom']) ?>
  </script>
  <script src="JAVASCRIPT/chat.js"></script>
</body>
</html>
