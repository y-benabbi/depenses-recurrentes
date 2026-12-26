# Règles du projet

## Animations

Chaque apparition, disparition ou modification d'état doit se faire de façon fluide, via une animation. Cela vaut aussi pour les déplacements.

En pratique, dans `app.js` :

- Mise à jour de la page : passer par `render()` ou `month()`, qui animent les blocs et les lignes.
- Mise à jour dans un formulaire : passer par `inSheet(id, miseAJour)`.
- Volets : `open(id)` et `close(id)`, jamais `showModal()` ni `.close()` directement. Ils bloquent aussi le défilement de la page et gèrent la fermeture par glissement vers le bas.
- Nouveau bloc ou nouvelle liste : l'ajouter à `blocks()` et donner à chaque élément une clé stable (`dataset.key` ou `id`).
- Simple changement de couleur ou de bordure : une transition CSS suffit.
- Toujours respecter le réglage « Réduire les animations » du téléphone (`calm.matches`).
