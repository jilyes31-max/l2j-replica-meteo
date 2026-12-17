# L2J Météo

Démo de reconstruction propre : le parcours d'une app météo (aujourd'hui, 24 h, 7-10 jours, détails, soleil, recherche de ville) réécrit entièrement, avec un design system mesuré.

- En ligne : https://jilyes31-max.github.io/l2j-replica-meteo/
- Données : Open-Meteo (prévisions et géocodage), sans clé.
- Design system : voir `DESIGN.md` (rôles de couleur, échelle typographique, espacement, matériaux, mouvement, états, accessibilité).

## Construit avec
- `apple-design` (emilkowalski/skills) : ressorts, matériaux translucides, typographie optique, principes.
- `replica` (Jakeschincariol/replica-skill) : recon, tokens mesurés, construction écran par écran, score de parité.
- `replica-suite` (yazzang-homelab/replica-suite) : porte de preuve, spécification, vérification.
- `logo-design` (kaankiziltug/logo-design-skill) : discipline de marque, pas de reprise d'assets.

## Périmètre honnête
Aucune ligne de l'app d'origine, aucun asset, aucune police propriétaire, aucun texte repris. Les icônes sont dessinées ici en SVG. Les données de l'app Météo d'Apple sont inaccessibles sans WeatherKit : Open-Meteo les remplace. Le radar, les alertes et les widgets système sont hors périmètre. Parité fonctionnelle : 83 %, aucune fonction must manquante.
