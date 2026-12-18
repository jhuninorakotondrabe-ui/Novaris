<?php
require 'sql.php'; // connexion PDO ($pdo)

// true en local (XAMPP) : affiche le lien car mail() ne marche pas
$MODE_DEV = true;

$message = '';
$lienDev = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = trim($_POST['email'] ?? '');

    // On cherche l'utilisateur
    $req = $pdo->prepare("SELECT id FROM utilisateur WHERE email = ?");
    $req->execute([$email]);
    $user = $req->fetch();

    if ($user) {
        // Token aléatoire : on envoie le brut, on stocke seulement le hash
        $token = bin2hex(random_bytes(32));
        $hash = hash('sha256', $token);

        // On supprime les anciens tokens de cet utilisateur
        $pdo->prepare("DELETE FROM reset_mdp WHERE user_id = ?")->execute([$user['id']]);

        // Nouveau token valable 1h
        $pdo->prepare("INSERT INTO reset_mdp (user_id, token_hash, expire_le) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 1 HOUR))")
            ->execute([$user['id'], $hash]);

        $lien = "http://localhost/novaris/reinitialiser.php?token=" . $token; // adapte le chemin

        if ($MODE_DEV) {
            $lienDev = $lien;
        } else {
            mail($email, "Réinitialisation de ton mot de passe Novaris",
                 "Clique ici pour choisir un nouveau mot de passe (valable 1h) :\n" . $lien);
        }
    }

    // Même message dans tous les cas (on ne révèle pas si l'email existe)
    $message = "Si ce compte existe, un lien de réinitialisation a été envoyé.";
}
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Mot de passe oublié - Novaris</title>
    <link rel="stylesheet" href="CSS/mdp.css">
</head>
<body>
    <div class="carte">
        <h1>Mot de passe oublié</h1>
        <p class="sous-titre">Entre ton email, on t'envoie un lien.</p>

        <?php if ($message): ?>
            <p class="info"><?= htmlspecialchars($message) ?></p>
        <?php endif; ?>

        <?php if ($lienDev): ?>
            <p class="info dev">Mode dev : <a href="<?= htmlspecialchars($lienDev) ?>">ouvrir le lien</a></p>
        <?php endif; ?>

        <form method="post">
            <input type="email" name="email" placeholder="Ton email" required>
            <button type="submit">Envoyer le lien</button>
        </form>
        <a href="index.php" class="retour">← Retour à la connexion</a>
    </div>
</body>
</html>