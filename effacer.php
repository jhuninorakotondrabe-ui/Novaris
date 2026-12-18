<?php
session_start();
require 'sql.php'; // connexion PDO ($pdo)

// Il faut être connecté
if (!isset($_SESSION['id'])) { http_response_code(401); exit; }

// On efface uniquement les messages de CE user
$stmt = $pdo->prepare('DELETE FROM messages WHERE user_id = ?');
$stmt->execute([$_SESSION['id']]);
