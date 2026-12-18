<?php 
session_start();
require 'sql.php';
if (!isset($_SESSION['id'])) {
    http_response_code(401); exit;
}
$stmt = $pdo->prepare('SELECT role, contenu FROM messages WHERE user_id = ? ORDER BY id');
$stmt->execute([$_SESSION['id']]);
header('content-type: application/json');
echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));