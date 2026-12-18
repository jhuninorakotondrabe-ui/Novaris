// Éléments de la page
const infos = document.getElementById('infos');
const form = document.getElementById('form-modifier');
const btnModifier = document.getElementById('btn-modifier');
const btnAnnuler = document.getElementById('btn-annuler');

// Clic sur "Modifier" : on cache les infos et on montre le formulaire
btnModifier.addEventListener('click', function () {
  infos.classList.add('cache');
  form.classList.remove('cache');
});

// Clic sur "Annuler" : on revient à l'affichage normal
btnAnnuler.addEventListener('click', function () {
  form.classList.add('cache');
  infos.classList.remove('cache');
});

// Bouton "Que pense Novaris de moi ?"
const btnPensee = document.getElementById('btn-pensee');
const textePensee = document.getElementById('texte-pensee');

btnPensee.addEventListener('click', async function () {
  textePensee.classList.remove('cache');
  textePensee.textContent = 'Novaris réfléchit...';
  btnPensee.disabled = true;

  try {
    const rep = await fetch('resume.php');
    const data = await rep.json();
    textePensee.textContent = data.resume;
  } catch (err) {
    textePensee.textContent = 'Erreur, réessaie plus tard.';
  }

  btnPensee.disabled = false;
});
