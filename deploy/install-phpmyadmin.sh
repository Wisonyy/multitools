#!/usr/bin/env bash
# =====================================================================
#  phpMyAdmin OPCIONAL y PRIVADO: no se publica en internet. Solo responde en
#  127.0.0.1:8081 del VPS y se abre desde tu PC con un túnel SSH:
#
#     ssh -L 8081:127.0.0.1:8081 root@IP_DEL_VPS
#     (y en el navegador de tu PC)  http://localhost:8081
#
#  Usuario: multitools · Contraseña: la de DATABASE_URL en backend/.env
#  Uso (como root):  bash /var/www/multitools/deploy/install-phpmyadmin.sh
# =====================================================================
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Ejecuta este script como root (o con sudo)."; exit 1; }
export DEBIAN_FRONTEND=noninteractive

# Sin Apache: phpMyAdmin con PHP-FPM detrás de nginx
echo "phpmyadmin phpmyadmin/reconfigure-webserver multiselect none" | debconf-set-selections
echo "phpmyadmin phpmyadmin/dbconfig-install boolean false" | debconf-set-selections
apt-get update
apt-get install -y --no-install-recommends phpmyadmin php-fpm php-mysql php-mbstring php-zip php-gd php-curl php-xml

SOCK="$(ls /run/php/php*-fpm.sock | head -n1)"
[ -S "$SOCK" ] || { echo "No se encontró el socket de PHP-FPM."; exit 1; }

cat > /etc/nginx/sites-available/phpmyadmin-local <<NGINX
# phpMyAdmin solo accesible desde el propio VPS (túnel SSH)
server {
    listen 127.0.0.1:8081;
    root /usr/share/phpmyadmin;
    index index.php;
    location / { try_files \$uri \$uri/ =404; }
    location ~ \.php\$ {
        include snippets/fastcgi-php.conf;
        fastcgi_pass unix:${SOCK};
    }
    location ~ /(libraries|setup|templates|tmp) { deny all; }
}
NGINX
ln -sf /etc/nginx/sites-available/phpmyadmin-local /etc/nginx/sites-enabled/phpmyadmin-local
nginx -t
systemctl reload nginx
echo "phpMyAdmin listo en 127.0.0.1:8081 (ábrelo con el túnel SSH indicado arriba)."
