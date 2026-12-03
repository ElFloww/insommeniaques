#!/bin/sh
# À lancer UNE fois, en root, sur la VM Debian (12 ou 13) qui hébergera le site — pas sur l'hôte Proxmox.
# Usage : sh preparer-serveur.sh "ssh-ed25519 AAAA... deploiement"
set -eu
cle="${1:?Passe la clé publique de déploiement en argument}"
apt-get update
apt-get install -y ca-certificates curl
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
cat > /etc/apt/sources.list.d/docker.sources <<SOURCES
Types: deb
URIs: https://download.docker.com/linux/debian
Suites: $(. /etc/os-release && echo "$VERSION_CODENAME")
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
SOURCES
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin openssh-server
id deploy >/dev/null 2>&1 || useradd --create-home --shell /bin/bash deploy
usermod -aG docker deploy # droit équivalent à root sur cette VM : d'où une VM dédiée
install -m 700 -o deploy -g deploy -d /home/deploy/.ssh
grep -qxF "$cle" /home/deploy/.ssh/authorized_keys 2>/dev/null || echo "$cle" >> /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys
echo "Prêt. Empreinte à placer dans le secret SSH_KNOWN_HOSTS (remplace l'adresse par SSH_HOST) :"
echo "ADRESSE_DU_SERVEUR $(cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub)"
