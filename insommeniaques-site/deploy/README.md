# Déploiement sur Proxmox

```
release GitHub publiée sur main → tests + essai de l'image → tunnel WireGuard → SSH → docker compose sur la VM
```

Pousser du code ne déploie rien. Voir « Mettre en ligne une version » plus bas.

## 1. La VM (une fois)
VM Debian 12 ou 13 dédiée sur Proxmox : 2 vCPU, 4 Go de RAM (la construction en consomme), 20 Go de disque, adresse IP fixe, accès à internet.

Sur ton ordinateur, crée une clé réservée au déploiement (sans phrase de passe) :

```bash
ssh-keygen -t ed25519 -N "" -C deploiement -f ~/.ssh/insommeniaques_deploy
```

Copie `deploy/preparer-serveur.sh` sur la VM et lance-le en root avec la clé **publique** entre guillemets. Il installe Docker, crée l'utilisateur `deploy` et affiche la ligne pour `SSH_KNOWN_HOSTS`.

## 2. WireGuard
Crée un client réservé à GitHub. Dans sa configuration, `AllowedIPs` doit se limiter à la VM (ex. `192.168.1.50/32`) : surtout pas `0.0.0.0/0`.
Le port WireGuard doit être joignable depuis internet, et le serveur WireGuard doit router vers la VM.

## 3. Secrets GitHub
Dans GitHub : *Settings → Environments → New environment* `production`, puis y ajouter :

| Secret | Contenu |
|---|---|
| `WG_CONFIG` | le fichier de configuration complet du client WireGuard |
| `SSH_HOST` | adresse IP de la VM, vue à travers le tunnel |
| `SSH_USER` | `deploy` |
| `SSH_KEY` | la clé **privée** `~/.ssh/insommeniaques_deploy` |
| `SSH_KNOWN_HOSTS` | la ligne affichée par le script (avec la même adresse que `SSH_HOST`) |
| `APP_ENV` | le contenu du `.env` de production, sur le modèle de `../.env.example` (`POSTGRES_PASSWORD` obligatoire, à ne plus changer ensuite) |

Le dépôt étant public, dans l'environnement `production` : *Deployment branches and tags → Selected → Add rule*, type **Tag**, motif `v*`. Ajoute-toi en *Required reviewers* si tu veux valider chaque mise en ligne.

Exemple de `APP_ENV` (mot de passe à générer avec `openssl rand -hex 24`) :

```
POSTGRES_PASSWORD=
SITE_URL=https://ton-domaine
SETUP_CODE=
BREVO_API_KEY=
MAIL_FROM=
PORT=3000
```

## Mettre en ligne une version
1. Le code à publier doit être sur `main`.
2. GitHub → *Releases → Draft a new release* → *Choose a tag* : `v1.0.0` (créer le tag), *Target* : `main` → **Publish release**.
3. Suivre l'onglet *Actions*. Un tag qui n'est pas sur `main` ou mal formé est refusé.

Chaque version a son image sur le serveur (`insommeniaques-site:v1.0.0`). Pour revenir en arrière : *Actions* → l'exécution de l'ancienne release → *Re-run all jobs*. Cela remet l'ancien code, pas l'ancienne base.

## 4. Premier lancement
Ouvre `SITE_URL/admin` et crée le compte administrateur avec le `SETUP_CODE`. Le site démarre avec une base vide.

### Reprendre les données saisies en local
À faire après un premier déploiement réussi. **Remplace** la base du serveur. Depuis `insommeniaques-site/`, `VM` étant `deploy@adresse` :

```bash
docker compose exec -T db pg_dump -U insomnie -Fc insommeniaques > /tmp/base.dump
COPYFILE_DISABLE=1 tar --no-xattrs -czf /tmp/photos.tgz -C data uploads
scp /tmp/base.dump /tmp/photos.tgz VM:/tmp/
ssh VM 'cd insommeniaques/app && docker compose stop site && docker compose exec -T db pg_restore -U insomnie -d insommeniaques --clean --if-exists --no-owner < /tmp/base.dump && docker compose run --rm --no-deps -T --entrypoint sh site -c "tar -xzf - -C /app/data" < /tmp/photos.tgz && docker compose start site'
```

Tes comptes et mots de passe locaux sont repris tels quels. Efface ensuite les deux fichiers dans les dossiers `/tmp`.

## HTTPS
Le conteneur parle en http sur le port `PORT`. Pour un accès public, place devant un proxy qui gère le certificat (Nginx Proxy Manager, Caddy, Traefik), puis mets `SITE_URL=https://ton-domaine`.
Sans HTTPS, mots de passe et liens d'invitation circulent en clair : à réserver à un essai sur ton réseau.

## Entretien
- Journaux : `cd insommeniaques/app && docker compose logs -f`
- La base PostgreSQL est copiée au démarrage, chaque jour (volume `sauvegardes`) et avant chaque mise en ligne (`insommeniaques/sauvegardes`). Ces copies ne sont pas purgées et restent sur la même machine : active aussi la sauvegarde de la VM dans Proxmox.
