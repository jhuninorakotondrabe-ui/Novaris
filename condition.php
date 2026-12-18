<?php 
session_start();
require 'sql.php';
if (!isset($_SESSION['id'])) {
    header('location: index.php'); exit;
}
$req = $pdo->prepare("SELECT conditions_acceptees FROM utilisateur WHERE id = ?");
$req->execute([$_SESSION['id']]);
if ($req->fetchColumn()) {
    header('location:chat.php');exit;
}

?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="CSS/accords.css">
    <title>Document</title>
</head>
<body>
    <main class="carte">
        <img src="novarislogo.png" alt="" srcset="" id="logo">
        <h1>Une dernière étape vant de continuer! :) </h1>
        <p>Pour utiliser Novaris, tu dois accepeter nos conditions d'utilisation et notre politique de confidentialité.Prends un moment pour les lire, c'est pas très long ;)</p>

        <label for="" class="case">
            <input type="checkbox" id="accord">
            <span>J'ai lu et j'accepte les <a data-doc="cgu">conditions d'utilisation</a> et la <a data-doc="conf">Politique de confidentialité</a>.</span>
        </label>

        <button id="btnAccepter" disabled>Accepter et continuer</button>
        <button id="btnRefuser">Refuser et et se deconnecter</button>
        <div id="message" role="status"></div>
    </main>

    <!-- Fenêtre qui affiche les textes légaux -->
     <dialog id="fenetre">
        <div class="dlg-haut">
            <h2 id="dlgTitre"></h2>
            <button id="fermer" aria-label="Fermer">X</button>
        </div>
        <div class="dlg-corps" id="dlgTexte"></div>
        </dialog>


       
      

        <script src="JAVASCRIPT/accord.js"></script>
</body>
</html>