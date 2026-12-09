# Franc-Jeu : domaines ONISEP des formations

Franc-Jeu est un outil d'aide à l'orientation pour les lycéens. Il range les formations en
Sûr, Réaliste et Ambitieux d'après les données publiques Parcoursup.

Pour rapprocher les envies d'un élève (« Social, aide », « Sport »…) des formations, il utilise
les domaines que l'ONISEP attribue à chaque formation. Ce dépôt publie cette table, et le
script qui la construit, comme le demande la licence ODbL.

## Contenu

| Fichier | Rôle |
|---|---|
| `onisep-domaines.json` | La table : pour chaque formation (BUT, BTS / BTSA, licence), ses domaines ONISEP |
| `construire.mjs` | Le script qui produit la table (Node 18 ou plus, aucune dépendance) |
| `mentions.json` | Les formations de l'outil : identifiant et noms, utilisés pour le rapprochement |

## Refaire la table

```bash
node construire.mjs
```

Le script télécharge la dernière version du jeu ONISEP sur data.gouv.fr. Pour partir d'un
fichier déjà téléchargé : `node construire.mjs fichier.json 2026` (l'année de mise à jour).

## Méthode

1. Pour chaque formation de `mentions.json`, on cherche les formations ONISEP du même type de
   diplôme dont l'intitulé (sans « BUT », « BTS », « BTSA », « licence mention ») commence par
   un des noms de la formation.
2. On garde les domaines présents dans au moins la moitié de ces variantes (options, parcours),
   et au moins le plus fréquent. Un parcours isolé ne classe donc pas toute la formation.

## Licence et attribution

Contient des données ONISEP (Idéo-Formations initiales en France) sous licence ODbL :
<https://www.data.gouv.fr/fr/datasets/ideo-formations-initiales-en-france/>.

`onisep-domaines.json` est une base de données dérivée, mise à disposition sous la même
licence, l'Open Database License 1.0 : <https://opendatacommons.org/licenses/odbl/1-0/>.
Voir `LICENCE.md`.
