<?php
require 'sql.php';          // connexion PDO ($pdo)
require 'config_mail.php';
require 'PHPMailer/src/Exception.php';
require 'PHPMailer/src/PHPMailer.php';
require 'PHPMailer/src/SMTP.php';

use PHPMailer\PHPMailer\PHPMailer;

$message = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = trim($_POST['email'] ?? '');

    // On cherche le compte, sauf si un lien a été envoyé il y a moins de 2 minutes
    $req = $pdo->prepare('SELECT id, nom FROM utilisateur WHERE email = ?
        AND (reset_expire IS NULL OR reset_expire < NOW() + INTERVAL 28 MINUTE)');
    $req->execute([$email]);
    $user = $req->fetch(PDO::FETCH_ASSOC);

    if ($user) {
        // Jeton aléatoire : on ne stocke que son empreinte en base
        $token = bin2hex(random_bytes(32));
        $maj = $pdo->prepare('UPDATE utilisateur SET reset_token = ?,
            reset_expire = NOW() + INTERVAL 30 MINUTE WHERE id = ?');
        $maj->execute([hash('sha256', $token), $user['id']]);

        $lien = BASE_URL . '/reinitialiser.php?token=' . $token;

        try {
            $mail = new PHPMailer(true);
            $mail->isSMTP();
           
            $mail->Host       = 'smtp.gmail.com';
            $mail->SMTPAuth   = true;
            $mail->Username   = MAIL_USER;
            $mail->Password   = MAIL_PASS;
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port       = 587;
            $mail->CharSet    = 'UTF-8';

            $mail->setFrom(MAIL_USER, 'Novaris');
            $mail->addAddress($email, $user['nom']);
            $mail->isHTML(true);
            $mail->Subject = 'Réinitialise ton mot de passe Novaris';
            $mail->Body    = '<p>Bonjour ' . htmlspecialchars($user['nom']) . ',</p>
                <p><a href="' . $lien . '">Choisir un nouveau mot de passe</a></p>
                <p>Ce lien expire dans 30 minutes. Si tu n\'as rien demandé, ignore ce mail.</p>';
            $mail->AltBody = "Nouveau mot de passe (30 min) : $lien";
            $mail->send();
        } catch (Exception $e) {
            // Détail écrit dans les logs, jamais affiché à l'écran
            error_log('Mail Novaris : ' . $mail->ErrorInfo);
        }
    }

    // Même message que le compte existe ou non
    $message = 'Si un compte existe avec cet email, un lien vient d\'être envoyé. Regarde aussi les spams.';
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
    <main class="carte">
        <img src="novarislogo.png" alt="Novaris">
        <h1>Mot de passe oublié</h1>
        <?php if ($message): ?>
            <p class="info"><?= htmlspecialchars($message) ?></p>
        <?php endif; ?>
        <form method="post">
            <label for="email">Ton email</label>
            <input type="email" id="email" name="email" required>
            <button type="submit">Envoyer le lien</button>
        </form>
        <a href="index.php">Retour à la connexion</a>
    </main>
</body>
</html>
