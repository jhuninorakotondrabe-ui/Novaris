<?php
session_start();
require 'sql.php'; // connexion PDO ($pdo)

// Pas connecté → retour à la page de connexion
if (!isset($_SESSION['id'])) {
    header('Location: index.php');
    exit;
}

$id = $_SESSION['id'];
$message = '';
$erreur = '';

// Traitement du formulaire de modification
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $nom   = trim($_POST['nom'] ?? '');
    $email = trim($_POST['email'] ?? '');

    if ($nom === '' || $email === '') {
        $erreur = 'Remplis tous les champs.';
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $erreur = 'Email invalide.';
    } else {
        // Vérifie que l'email n'est pas déjà pris par un AUTRE compte
        $stmt = $pdo->prepare('SELECT id FROM utilisateur WHERE email = ? AND id != ?');
        $stmt->execute([$email, $id]);

        if ($stmt->fetch()) {
            $erreur = 'Cet email est déjà utilisé.';
        } else {
            $stmt = $pdo->prepare('UPDATE utilisateur SET nom = ?, email = ? WHERE id = ?');
            $stmt->execute([$nom, $email, $id]);
            $message = 'Compte mis à jour ✔';
        }
    }
}

// Récupère les infos actuelles du user
$stmt = $pdo->prepare('SELECT nom, email, date_creation FROM utilisateur WHERE id = ?');
$stmt->execute([$id]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);
?>
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Novaris - Mon compte</title>
  <link rel="stylesheet" href="CSS/compte.css">
</head>
<body>
  <main class="carte">
    <h1>Mon compte</h1>

    <?php if ($message): ?>
      <p class="alerte ok"><?= htmlspecialchars($message) ?></p>
    <?php endif; ?>
    <?php if ($erreur): ?>
      <p class="alerte ko"><?= htmlspecialchars($erreur) ?></p>
    <?php endif; ?>

    <!-- Affichage des infos -->
    <section id="infos" <?= $erreur ? 'class="cache"' : '' ?>>
      <div class="ligne"><span>Nom</span><strong><?= htmlspecialchars($user['nom']) ?></strong></div>
      <div class="ligne"><span>Email</span><strong><?= htmlspecialchars($user['email']) ?></strong></div>
      <div class="ligne"><span>Inscrit le</span><strong><?= htmlspecialchars($user['date_creation']) ?></strong></div>
      <button id="btn-modifier" class="btn">Modifier</button>
    </section>

    <!-- Formulaire de modification (caché par défaut) -->
    <form id="form-modifier" method="post" <?= $erreur ? '' : 'class="cache"' ?>>
      <label for="nom">Nom</label>
      <input type="text" id="nom" name="nom" value="<?= htmlspecialchars($user['nom']) ?>" required>

      <label for="email">Email</label>
      <input type="email" id="email" name="email" value="<?= htmlspecialchars($user['email']) ?>" required>

      <div class="boutons">
        <button type="submit" class="btn">Enregistrer</button>
        <button type="button" id="btn-annuler" class="btn secondaire">Annuler</button>
      </div>
    </form>

    <!-- Que pense Novaris de moi -->
    <section class="pensee">
      <button id="btn-pensee" class="btn">Que pense Novaris de moi ?</button>
      <p id="texte-pensee" class="cache"></p>
    </section>

    <div class="bas">
      <a href="chat.php" class="lien">← Retour au chat</a>
      <a href="deconnexion.php" class="lien deco">Se déconnecter</a>
    </div>
  </main>

  <script src="JAVASCRIPT/compte.js"></script>
</body>
</html>
