<?php 
// connexion a la base
$host= "localhost";
$dbname= "novaris";
$user= "root";
$pass= "mmmddf";

$pdo = new PDO ("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $user, $pass);
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION); //AFFICHAGES DES ERREURS SQL
?>