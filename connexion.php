<?php
// Connexion : appelé par login.js, répond en JSON
header('Content-Type: application/json; charset=utf-8');
ini_set('display_errors', '0'); // aucun avertissement PHP ne doit casser le JSON

function repondre($ok, $message, $extra = []) {
    echo json_encode(array_merge(['ok' => $ok, 'message' => $message], $extra));
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    repondre(false, "Requête invalide.");
}

require 'sql.php'; 
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$email = strtolower(trim($_POST['email'] ?? ''));
$mdp = $_POST['mdp'] ?? '';
$souvenir = isset($_POST['souvenir']); // case "se souvenir de moi"

// ----- Vérifications -----
if ($email === '' || $mdp === '') {
    repondre(false, "Remplis ton e-mail et ton mot de passe.");
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    repondre(false, "Adresse e-mail invalide.");
}

try {
    $stmt = $pdo->prepare("SELECT id, nom, mdp FROM utilisateur WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
} catch (PDOException $e) {
    repondre(false, "Erreur du serveur, réessaie plus tard.");
}

// Même message si l'email n'existe pas ou si le mot de passe est faux (plus sûr)
if (!$user || !password_verify($mdp, $user['mdp'])) {
    usleep(400000); // petite pause pour freiner les essais en boucle
    repondre(false, "E-mail ou mot de passe incorrect.");
}

// Connexion réussie : session (30 jours si "se souvenir de moi")
if ($souvenir) {
    session_set_cookie_params(60 * 60 * 24 * 30);
}
session_start();
session_regenerate_id(true);
$_SESSION['id'] = $user['id'];      // utilisé par chat.php
$_SESSION['user_id'] = $user['id']; // utilisé par compte.php
$_SESSION['nom'] = $user['nom'];

repondre(true, "Connecté ! Redirection...", ['redirection' => 'chat.php']);
