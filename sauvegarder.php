<?php
session_start();
require 'sql.php'; // connexion PDO ($pdo)

// Il faut être connecté
if (!isset($_SESSION['id'])) { http_response_code(401); exit; }

$role    = $_POST['role'] ?? '';
$contenu = trim($_POST['contenu'] ?? '');

// Vérifications de base
if (!in_array($role, ['user', 'assistant']) || $contenu === '') {
    http_response_code(400);
    exit;
}

$stmt = $pdo->prepare('INSERT INTO messages (user_id, role, contenu) VALUES (?, ?, ?)');
$stmt->execute([$_SESSION['id'], $role, $contenu]);
