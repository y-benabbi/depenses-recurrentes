# Dépenses récurrentes

Application web installable (PWA) pour suivre ses dépenses récurrentes, en ligne ou hors ligne.
HTML, CSS et JavaScript simples, sans dépendance ni étape de construction.

- **Données** : enregistrées dans le stockage local de l'appareil. L'application n'envoie rien et le dépôt ne contient aucune donnée personnelle.
- **Hors ligne** : `sw.js` met tous les fichiers en cache à la première ouverture.

## Mise en ligne

GitHub Pages, branche `main`, dossier racine.

## Modifier

Après tout changement d'un fichier, augmenter `VERSION` dans `sw.js` : sans cela, les téléphones gardent l'ancienne version.

Essai local : `python3 -m http.server`, puis http://localhost:8000.

Police : Figtree, licence OFL (`figtree-LICENSE.txt`).

Icônes : Lucide, licence ISC (`lucide-LICENSE.txt`), déduites de l'intitulé (table `ICONS` dans `app.js`).
