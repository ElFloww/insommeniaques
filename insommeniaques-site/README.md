# Les Insommeniaques : site et back-office

Il faut Node 22.12 ou plus récent (`nvm use` prend la version de `.nvmrc`) et Docker.

```bash
npm run dev     # démarre PostgreSQL (Docker Desktop doit être ouvert) puis http://localhost:3000 · back-office : /admin
npm test
npm run build && npm start
```

- Base PostgreSQL. En local, `.env` contient `POSTGRES_PASSWORD` et `DATABASE_URL` (voir `.env.example`).
- Après un changement de `prisma/schema.prisma` : `npx prisma migrate dev --name ce-qui-change`.
- API : voir `API.md`.
- Au premier passage sur `/admin`, on crée le compte administrateur. En production, définir la variable `SETUP_CODE` (demandée à ce moment-là).
- La production doit être servie en HTTPS (cookie de session sécurisé).
- Espace bénévole : lien « Espace bénévole » sur le site (ou `/admin`). On reste connecté 90 jours.
- Application et notifications : depuis le tableau de bord, on ajoute le back-office à l'écran d'accueil et on active les notifications (sorties, encadrement, courses, sondages, candidatures, selon le rôle). **HTTPS obligatoire** hors `localhost` ; sur iPhone (iOS 16.4 ou plus), il faut d'abord l'ajouter à l'écran d'accueil. Les clés d'envoi sont créées toutes seules dans `data/vapid.json`.
- Mot de passe oublié : lien envoyé par e-mail depuis la page de connexion (demande les variables d'envoi de `.env.example`), un au plus par quart d'heure.
- Notifications : chacun choisit ses sujets dans « Mon profil ».
- Agenda d'encadrant : dans « Encadrement », un lien personnel ajoute ses créneaux à l'agenda du téléphone.
- Membres : on les ajoute, ils reçoivent un lien (7 jours, usage unique) pour choisir leur mot de passe. L'envoi automatique demande les variables de `.env.example` dans `.env` ; sans elles, le lien s'affiche pour être transmis à la main.
- Le calendrier des sorties affiche les vacances scolaires de l'académie d'Amiens (source : data.education.gouv.fr).
- À sauvegarder : la base et `data/` (photos et vidéos envoyées ; la base n'en garde que l'adresse). Rien de cela n'est dans git.
  Copie de la base : `docker compose exec -T db pg_dump -U insomnie -Fc insommeniaques > sauvegarde.dump`
- Mise en ligne (Docker, GitHub Actions, WireGuard) : voir `deploy/README.md`.

| Rôle | Accès au back-office |
|---|---|
| Administrateur | tout, dont la gestion des membres |
| Bureau | sorties, courses, sondages (création), son propre encadrement, photos et vidéos, candidatures (vote et décision), annuaire |
| Bénévole | encadrement, sondages (réponse), courses, candidatures (vote), annuaire |
| Membre | tableau de bord, courses (participation et échanges), son profil |
