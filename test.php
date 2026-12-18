<?php
session_start();
require 'sql.php';
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$stmt = $pdo->prepare('INSERT INTO messages (user_id, role, contenu) VALUES (?, ?, ?)');
$stmt->execute([$_SESSION['id'], 'user' , 'message de test']);

echo 'insertion ok pour ke user' . $_SESSION['id'];