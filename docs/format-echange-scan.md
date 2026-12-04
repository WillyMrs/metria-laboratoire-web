# Format d'échange « scan » (F1) — `metria-scan`, schéma 1

Fichier JSON produit par un outil de scan (future app iOS RoomPlan / LiDAR) et lu par MÉTRIA Web via **Importer une sauvegarde**. L'import crée un nouveau relevé ; les relevés existants ne sont pas modifiés. Exemple : `docs/exemple-releve-scan.json`.

```json
{
  "app": "metria-scan", "schema": 1, "units": "m",
  "title": "Nom du relevé",
  "source": { "tool": "…", "scannedAt": "2026-12-04T09:00:00Z" },
  "rooms": [{
    "name": "Salon",
    "height": 2.5,
    "corners": [[x, y], …],
    "openings": [{ "wall": 1, "type": "Porte", "width": 0.83, "height": 2.04, "offset": 1.0, "sill": 0 }]
  }]
}
```

| Champ | Règle |
|---|---|
| `app`, `schema` | Obligatoires : `"metria-scan"` et `1`. Un autre schéma est refusé. |
| `units` | `"m"` (défaut et seule valeur acceptée). |
| `rooms[].corners` | Obligatoire, 3 à 100 coins du plan, en mètres, `[x, y]` ou `{x, y}`, dans l'ordre du contour (horaire ou anti-horaire). Le dernier coin se raccorde au premier. |
| `rooms[].height` | Hauteur sous plafond (m), facultative. Absente → « à saisir » (jamais 0). |
| `openings[].wall` | Numéro du mur à partir de 1 : le mur *i* va du coin *i* au coin *i+1*. |
| `openings[].offset` | Distance (m) depuis le coin de départ du mur jusqu'au bord de l'ouverture. |
| `openings[].type` | `Porte`, `Fenêtre`, `Baie` ou `Autre` (sinon classé « Autre », avec avertissement). |
| `width`, `height`, `sill`, `offset` | Facultatifs ; une valeur absente reste « non renseignée » et l'ouverture n'est pas déduite. |

Conversion : chaque mur reçoit sa longueur (arrondie au mm) et l'angle de rotation vers le mur suivant. Si les coins sont en sens horaire, l'ordre est inversé pour respecter la convention de MÉTRIA (les numéros de mur et les positions des ouvertures sont ajustés automatiquement, avec un avertissement). Un fichier inutilisable (coins invalides, mur de longueur nulle, surface nulle, trop de pièces) est refusé en entier. Les anomalies mineures sont listées après l'import. Implémentation : `MetriaCore.scanToState`.
