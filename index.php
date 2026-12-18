<?php
// Page de connexion / inscription Novaris
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Novaris - Connexion</title>
    <link rel="stylesheet" href="CSS/inscription.css">
</head>
<body>
    <!-- Fond étoilé (dessiné par login.js) -->
    <canvas id="etoiles"></canvas>

    <main class="carte" id="carte">
        <section class="panneau panneau-formulaire">

            <!-- Formulaire de connexion (envoyé en JS vers connexion.php) -->
            <form class="formulaire actif" id="form-connexion" method="POST" action="connexion.php">
                <h1>Connexion à NOVARIS</h1>
                <p class="sous-titre">Content de te revoir, entre tes infos</p>

                <div class="champ">
                    <label for="connexion-email">Adresse e-mail</label>
                    <input type="email" id="connexion-email" name="email" placeholder="moi@gmail.com" autocomplete="email" required>
                </div>

                <div class="champ">
                    <label for="connexion-mdp">Mot de passe</label>
                    <input type="password" id="connexion-mdp" name="mdp" autocomplete="current-password" required>
                </div>

                <div class="options">
                    <label class="case">
                        <input type="checkbox" name="souvenir"> se souvenir de moi
                    </label>
                    <a href="mdp.php" id="lien-oublie">Mot de passe oublié</a>
                </div>

                <p class="erreur" id="erreur-connexion" aria-live="polite"></p>
                <button type="submit" class="bouton-principal">Se connecter</button>
            </form>

            <!-- Formulaire d'inscription (envoyé en JS vers traitement.php) -->
            <form class="formulaire" id="form-inscription" method="POST" action="traitement.php">
                <h1>Créer un compte</h1>
                <p class="sous-titre">Quelques secondes suffisent pour commencer.</p>

                <div class="champ">
                    <label for="inscription-nom">Nom d'utilisateur</label>
                    <input type="text" id="inscription-nom" name="nom" placeholder="Moi" autocomplete="username" required>
                </div>

                <div class="champ">
                    <label for="inscription-email">Adresse e-mail</label>
                    <input type="email" id="inscription-email" name="email" placeholder="moi@gmail.com" autocomplete="email" required>
                </div>

                <div class="champ">
                    <label for="inscription-mdp">Mot de passe</label>
                    <input type="password" id="inscription-mdp" name="mdp" autocomplete="new-password" required>
                </div>

                <div class="champ">
                    <label for="inscription-mdp2">Confirmer mon mot de passe</label>
                    <input type="password" id="inscription-mdp2" name="mdp2" autocomplete="new-password" required>
                </div>

                <p class="erreur" id="erreur-inscription" aria-live="polite"></p>
                <button type="submit" class="bouton-principal">Créer un compte</button>
            </form>
        </section>

        <section class="panneau panneau-bienvenue">
            <div class="texte-bienvenue actif" id="texte-connexion">
                <img src="novarislogo.png"   id="image" alt="" srcset="">
                <h2>Content de te revoir</h2>
                <p>Tu fais déjà partie de NOVARIS ? Reconnecte-toi pour retrouver tes conversations.</p>
                <button type="button" class="bouton-fantome" id="btn-vers-inscription">Pas encore de compte</button>
            </div>

            <div class="texte-bienvenue" id="texte-inscription">
            <img src="novarislogo.png" alt="" srcset="" id="image">
                <h2>Bienvenue sur NOVARIS</h2>
                <p>Pas encore de compte ? Rejoins l'aventure et discute avec NOVARIS en quelques clics.</p>
                <button type="button" class="bouton-fantome" id="btn-vers-connexion">J'ai déjà un compte</button>
            </div>
        </section>
    </main>

    <script src="JAVASCRIPT/login.js"></script>
</body>
</html>
