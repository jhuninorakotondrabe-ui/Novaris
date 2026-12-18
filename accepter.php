<?php
session_start();
require 'sql.php';
if (!isset($_SESSION['id'])) {
    http_response_code(401); exit;
} 
$req = $pdo->prepare("UPDATE utilisateur SET conditions_acceptees = 1,date_accepration = 1 WHERE id = ?");
$req->execute([$_SESSION['id']]);
echo json_encode(['ok' => true]);
?>