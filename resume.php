<?php
session_start();
require 'sql.php';
require 'config.php';
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['id'])) {
    echo json_encode(['resume' => 'Connecte-toi d\'abord.']);
    exit;
}

$id = $_SESSION['id'];
$MIN_MESSAGES = 1; // nombre minimum de messages pour faire un résumé

// Nom du user
$stmt = $pdo->prepare('SELECT nom FROM utilisateur WHERE id = ?');
$stmt->execute([$id]);
$nom = $stmt->fetchColumn();

// Ses 40 derniers messages (on remet dans l'ordre chronologique après)
$stmt = $pdo->prepare('SELECT contenu FROM messages WHERE user_id = ? AND role = "user" ORDER BY id DESC LIMIT 40');
$stmt->execute([$id]);
$messages = array_reverse($stmt->fetchAll(PDO::FETCH_COLUMN));

// Pas assez de discussions → message fixe, pas d'appel à l'API
if (count($messages) < $MIN_MESSAGES) {
    echo json_encode(['resume' => "Je te connais pas encore, le mieux c'est qu'on apprenne à se connaître d'abord 😊"]);
    exit;
}

// On limite la taille de chaque message pour ne pas exploser la requête
$texte = implode("\n- ", array_map(fn($m) => mb_substr($m, 0, 300), $messages));

$consigne = "Tu es Novaris, une IA. Voici des messages que l'utilisateur ($nom) t'a envoyés. "
          . "Rédige un petit résumé (4 à 6 phrases max) de ce que tu penses de lui : ses centres d'intérêt, "
          . "sa façon de parler, ce qu'il semble chercher. Parle-lui directement en disant \"tu\", "
          . "ton chaleureux, en français. Base-toi UNIQUEMENT sur les messages, n'invente rien.";

// Appel à l'API Groq
$payload = json_encode([
    'model' => GROQ_MODEL,
    'messages' => [
        ['role' => 'system', 'content' => $consigne],
        ['role' => 'user', 'content' => "Messages :\n- " . $texte],
    ],
    'temperature' => 0.7,
]);

$ch = curl_init('https://api.groq.com/openai/v1/chat/completions');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . GROQ_KEY,
    ],
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_TIMEOUT => 30,
]);
$reponse = curl_exec($ch);
curl_close($ch);

$json = json_decode($reponse, true);
$resume = $json['choices'][0]['message']['content'] ?? "Oups, je n'arrive pas à réfléchir là, réessaie plus tard.";

echo json_encode(['resume' => $resume]);
