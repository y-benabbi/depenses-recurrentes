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

## Interface

- Navigation : les trois onglets de `.dock` (`TABS` dans `app.js`). L'ajout est un bouton à part, jamais un onglet.
- Le style des boutons suit l'appareil : `data-os` vaut `ios` (par défaut) ou `android`. Tout nouveau bouton doit convenir aux deux.
- Nouveau réglage : l'ajouter à `PREFS` et à `cleanPrefs()`, avec une valeur par défaut qui ne change rien aux données déjà enregistrées. Le modifier avec `setPref()`.
- Tout montant affiché porte la classe `secret`, pour pouvoir être masqué.
- Verre (`data-glass`, iPhone et iPad seulement) : une surface qui flotte au-dessus du contenu reçoit un vrai flou et `--float` ; une surface posée sur la page reçoit seulement `--shine`, sans `backdrop-filter`.
