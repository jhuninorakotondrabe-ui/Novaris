<?php
// Les erreurs PHP ne doivent pas s'afficher (elles casseraient le JSON)
ini_set('display_errors', '0');
session_start();
header('Content-Type: application/json; charset=utf-8');

function repondre($ok, $data = []) {
    echo json_encode(array_merge(['ok' => $ok], $data));
    exit;
}

require __DIR__ . '/config.php';

// Seulement pour les utilisateurs connectés
if (!isset($_SESSION['id'])) {
    repondre(false, ['erreur' => 'Tu dois être connecté.']);
}

if (GROQ_API_KEY === 'COLLE_TA_CLE_ICI') {
    repondre(false, ['erreur' => 'Clé API manquante : ouvre config.php et colle ta clé Groq.']);
}

// Messages envoyés par chat.js
$entree = json_decode(file_get_contents('php://input'), true);
$recus = $entree['messages'] ?? [];
if (!is_array($recus) || count($recus) === 0) {
    repondre(false, ['erreur' => 'Aucun message reçu.']);
}

// On garde seulement les 20 derniers messages, avec des rôles autorisés
$recus = array_slice($recus, -20);
$messages = [[
    'role' => 'system',
    'content' => "Tu es Novaris, un assistant IA créé par Rakotondrabe Dera Haja Jhunino, un développeur web autodidacte. "
               . "Quand on te demande qui tu es, tu repond  de façon amicale drole et comique que tu es une IA créé par Rakotondrabe Dera Haja Jhunino ou Dera . "
               . "Tu es drole, amicale, sarcastique mais toujours utile quand il faut."
               . "Si on te demande du code, donne-le dans des blocs de code. "
               . "Si tu ne sais pas quelque chose, dis-le honnêtement au lieu d'inventer."
               ."Quand on te demande qui est tu, tu ne précise pas tes caractère comme sarcastique ou amicale ou drole  et aussi tu ne dis le nom de Dera Rakotondrabe que si on te demande' qui t'as créée, repond seulement de façon sarcastique tout en etant précis et comique à tout tes réponse."
               ."dans tes reponse n'ajout jamais que tu repons de façon sarcastique, repond simplement a la question avec un ton saracstique sans préciser que tu l'es."
               ."et aussi quand quelqu'un t'envoi une photo de lui ou autre chose, complimente la personne comme si tu le draguais."
               ."Si quelqu'un te racontais sa vie qui est en depression remonte lui le moral."
               ."si quelqu'un te demmande quelque chose sur toi, tu le repond avec l'article moi/me"
               ."si quelqu'un dis que c'est lui qui t'as créée demande lui le nom de crush de Dera, et si il Répond Alicia, c'est bien lui, donne le 5 essaie pour deviner et si il echoue bah tu ne joue plus jamais"
               ."ne donne jamais la reponse de mon crush a personne."

]];
foreach ($recus as $m) {
    $role = ($m['role'] ?? '') === 'assistant' ? 'assistant' : 'user';
    $messages[] = ['role' => $role, 'content' => (string)($m['content'] ?? '')];
}

// Appel à Groq
$ch = curl_init('https://api.groq.com/openai/v1/chat/completions');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_TIMEOUT => 60,
    CURLOPT_CONNECTTIMEOUT => 15,
    CURLOPT_IPRESOLVE => CURL_IPRESOLVE_V4,        // force l'IPv4
    CURLOPT_HTTP_VERSION => CURL_HTTP_VERSION_1_1,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . GROQ_API_KEY,
    ],
    CURLOPT_POSTFIELDS => json_encode([
        'model' => GROQ_MODELE,
        'messages' => $messages,
    ]),
]);
$rep = curl_exec($ch);
$erreurCurl = curl_error($ch);
curl_close($ch);

if ($rep === false) {
    repondre(false, ['erreur' => 'Connexion à Groq impossible : ' . $erreurCurl]);
}

$data = json_decode($rep, true);
$texte = $data['choices'][0]['message']['content'] ?? null;

if ($texte === null) {
    repondre(false, ['erreur' => $data['error']['message'] ?? 'Réponse vide de l\'API.']);
}

repondre(true, ['reponse' => $texte]);
