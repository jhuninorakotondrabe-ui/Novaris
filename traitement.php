<?php
// Inscription : appelé par login.js, répond en JSON (aucune page blanche)
header('Content-Type: application/json; charset=utf-8');

function repondre($ok, $message, $extra = []) {
    echo json_encode(array_merge(['ok' => $ok, 'message' => $message], $extra));
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    repondre(false, "Requête invalide.");
}

require 'sql.php'; // doit définir la connexion PDO : $pdo
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$nom = trim($_POST['nom'] ?? '');
$email = strtolower(trim($_POST['email'] ?? '')); // minuscules pour bien comparer
$mdp = $_POST['mdp'] ?? '';
$mdp2 = $_POST['mdp2'] ?? '';

// ----- Vérifications -----
if ($nom === '' || $email === '' || $mdp === '' || $mdp2 === '') {
    repondre(false, "Tous les champs sont obligatoires.");
}
if (mb_strlen($nom) < 2 || mb_strlen($nom) > 50) {
    repondre(false, "Le nom doit faire entre 2 et 50 caractères.");
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    repondre(false, "Adresse e-mail invalide.");
}
if (strlen($mdp) < 8) {
    repondre(false, "Mot de passe trop court (8 caractères min).");
}
if ($mdp !== $mdp2) {
    repondre(false, "Les deux mots de passe ne sont pas identiques.");
}

try {
    // L'email existe déjà ?
    $verif = $pdo->prepare("SELECT id FROM utilisateur WHERE email = ?");
    $verif->execute([$email]);
    if ($verif->fetch()) {
        repondre(false, "Ce compte existe déjà, connecte-toi.");
    }

    // Création du compte (mot de passe hashé)
    $stmt = $pdo->prepare("INSERT INTO utilisateur(nom, email, mdp) VALUES (?, ?, ?)");
    $stmt->execute([$nom, $email, password_hash($mdp, PASSWORD_DEFAULT)]);
    $id = $pdo->lastInsertId();
} catch (PDOException $e) {
    // 23000 = doublon (si tu as mis l'index UNIQUE sur email)
    if ($e->getCode() === '23000') {
        repondre(false, "Ce compte existe déjà, connecte-toi.");
    }
    repondre(false, "Erreur du serveur, réessaie plus tard.");
}

// On connecte directement la personne
session_start();
session_regenerate_id(true);
$_SESSION['id'] = $id;
$_SESSION['nom'] = $nom;

repondre(true, "Compte créé ! bienvenue...", ['redirection' => 'condition.php']);
