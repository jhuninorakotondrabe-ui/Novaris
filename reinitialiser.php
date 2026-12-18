<?php
require 'sql.php'; // connexion PDO ($pdo)

$token   = $_POST['token'] ?? $_GET['token'] ?? '';
$erreur  = '';
$succes  = false;

// Le lien doit exister et ne pas être expiré
$req = $pdo->prepare('SELECT id FROM utilisateur WHERE reset_token = ? AND reset_expire > NOW()');
$req->execute([hash('sha256', $token)]);
$user = $req->fetch(PDO::FETCH_ASSOC);

if ($user && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $mdp  = $_POST['mdp'] ?? '';
    $mdp2 = $_POST['mdp2'] ?? '';

    if (strlen($mdp) < 8) {
        $erreur = 'Le mot de passe doit faire au moins 8 caractères.';
    } elseif ($mdp !== $mdp2) {
        $erreur = 'Les deux mots de passe sont différents.';
    } else {
        // Nouveau mot de passe, et le lien devient inutilisable
        $maj = $pdo->prepare('UPDATE utilisateur SET mdp = ?, reset_token = NULL,
            reset_expire = NULL WHERE id = ?');
        $maj->execute([password_hash($mdp, PASSWORD_DEFAULT), $user['id']]);
        $succes = true;
    }
}
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="referrer" content="no-referrer">
    <title>Nouveau mot de passe - Novaris</title>
    <link rel="stylesheet" href="CSS/mdp.css">
</head>
<body>
    <main class="carte">
        <img src="novarislogo.png" alt="Novaris">
        <h1>Nouveau mot de passe</h1>
        <?php if ($succes): ?>
            <p class="info">Mot de passe modifié. Tu peux te connecter.</p>
        <?php elseif (!$user): ?>
            <p class="info">Ce lien est invalide ou expiré.</p>
            <a href="mdp_oublie.php">Demander un nouveau lien</a>
        <?php else: ?>
            <?php if ($erreur): ?><p class="info"><?= $erreur ?></p><?php endif; ?>
            <form method="post">
                <input type="hidden" name="token" value="<?= htmlspecialchars($token) ?>">
                <label for="mdp">Nouveau mot de passe</label>
                <input type="password" id="mdp" name="mdp" minlength="8" required>
                <label for="mdp2">Confirmation</label>
                <input type="password" id="mdp2" name="mdp2" minlength="8" required>
                <button type="submit">Changer le mot de passe</button>
            </form>
        <?php endif; ?>
        <a href="index.php">Retour à la connexion</a>
    </main>
</body>
</html>
