# API du club

Base : `/api/v1`. Réponses en JSON. Les droits sont ceux des rôles du back-office (voir `README.md`).

## Connexion

```
POST /api/v1/auth/login   {"email": "…", "password": "…"}   → {"token", "expiresAt", "user"}
POST /api/v1/auth/logout
```

Envoyer ensuite `Authorization: Bearer <token>` (valable 14 jours). Le cookie du navigateur n'est pas accepté.
Après un changement de mot de passe, il faut se reconnecter.

## Écrire

Corps en JSON, ou `multipart/form-data` dès qu'il y a un fichier. `true` coche une case.
Un `PUT` remplace toute la fiche : un champ omis est vidé.
Succès : `{"ok": "…"}` (avec `id` à la création d'une course, d'un membre ou d'un sondage). Refus : `{"error": "…"}`, statut 400, 401, 403, 404 ou 429.

## Adresses

« public » : sans connexion. « compte » : toute personne connectée. Sinon, le droit nécessaire.

| Méthode et adresse | Accès | Champs |
|---|---|---|
| `GET /me` | compte | |
| `PUT /me` | compte | `firstName`, `lastName`, `phone`, `showOnSite`, `photo` (fichier), `removePhoto`, `current` + `password` |
| `GET /runs` (`?past`) | public ; l'encadrement est ajouté avec le droit `encadrement` | |
| `POST /runs` | sorties | `dates` (liste `AAAA-MM-JJ`), `time`, `place`, `note`, `theme`, `eventTitle`, `kind: "off"` pour « pas de run » |
| `PUT /runs/:id` | sorties | `date`, `time`, `place`, `note`, `theme`, `eventTitle` |
| `POST /runs/:id/toggle` | sorties | annule ou rétablit ; `note` |
| `POST /runs/:id/alert` | sorties | `alert` (vide pour retirer) |
| `DELETE /runs/:id` | sorties | |
| `PUT` · `DELETE /runs/:id/coaching` | encadrement (pour soi uniquement) | `pace` : `5'00`, `5'30`, `6'00`, `6'30`, `7'00` |
| `GET /races` (`?past`) | public | |
| `GET /races/:id` | public ; participants et messages avec un compte | |
| `POST /races` · `PUT /races/:id` | courses | `name`, `date`, `place`, `link`, `description`, `distance` (liste), `photo` (fichier), `removePhoto` |
| `DELETE /races/:id` | courses | |
| `PUT` · `DELETE /races/:id/entry` | compte | `status` : `PARTICIPE` ou `INTERESSE`, `distance` ; `userId` avec le droit `courses` |
| `POST /races/:id/messages` | compte | `text` |
| `DELETE /messages/:id` | compte (le sien) ; tous avec le droit `courses` | |
| `GET /polls` | sondages | |
| `POST /polls` | sonder | `question`, `options` (liste), `multiple` |
| `PUT /polls/:id/answer` | sondages | `option` (identifiant ou liste) |
| `POST /polls/:id/close` · `/reopen`, `DELETE /polls/:id` | sonder | |
| `GET /media`, `GET /team` | public | |
| `POST /media` | medias | `slot`, `files` (fichiers), `alt` |
| `PUT /media/:id`, `POST /media/:id/top`, `DELETE /media/:id` | medias | `alt` |
| `DELETE /media/slots/:slot` | medias | rétablit le fichier d'origine |
| `GET /members`, `GET /members/:id` | annuaire | |
| `POST /members` · `PUT /members/:id` | membres | `firstName`, `lastName`, `email`, `role`, `title`, `phone`, `showOnSite`, `photo`, `invite` |
| `DELETE /members/:id`, `POST /members/:id/invite` | membres | |
| `GET /applications`, `GET /applications/:id` | candidatures | |
| `PUT /applications/:id/vote` | candidatures | `value` : `POUR`, `CONTRE`, `NEUTRE` ; `comment` |
| `POST /applications/:id/decision` | decider | `status` : `EN_ATTENTE`, `ACCEPTEE`, `REFUSEE` |
| `DELETE /applications/:id` | decider | |

## Exemple

```bash
curl -s http://localhost:3000/api/v1/runs
```
