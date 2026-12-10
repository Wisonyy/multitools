#!/usr/bin/env bash
# =====================================================================
#  Instalación completa de MultiTools Online en un VPS Ubuntu 24.04
#  (también vale 22.04) recién creado. Se ejecuta UNA vez, como root:
#
#     apt-get update && apt-get install -y git
#     git clone https://github.com/Wisonyy/multitools.git /var/www/multitools
#     bash /var/www/multitools/deploy/install.sh
#
#  Instala: nginx, MariaDB, Python, Node.js 22, LibreOffice, HTTPS (Let's Encrypt),
#  cortafuegos, la API como servicio y el borrado automático de archivos caducados.
#  Se puede volver a ejecutar sin perder datos: no sobrescribe backend/.env.
# =====================================================================
set -euo pipefail

DOMAIN="${DOMAIN:-multitoools.com}"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_USER="multitools"
DATA_DIR="/var/lib/multitools"
ENV_FILE="$APP_DIR/backend/.env"

say() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
warn() { printf '\n\033[1;33m[!] %s\033[0m\n' "$*"; }

[ "$(id -u)" -eq 0 ] || { echo "Ejecuta este script como root (o con sudo)."; exit 1; }
. /etc/os-release
[ "${ID:-}" = "ubuntu" ] || warn "Este script está pensado para Ubuntu; tu sistema es ${PRETTY_NAME:-desconocido}."

# ---------- Preguntas ----------
GOOGLE_CLIENT_ID="${GOOGLE_CLIENT_ID:-}"
if [ ! -f "$ENV_FILE" ] && [ -z "$GOOGLE_CLIENT_ID" ]; then
  read -rp "ID de cliente de Google (termina en .apps.googleusercontent.com): " GOOGLE_CLIENT_ID
fi
CERT_EMAIL="${CERT_EMAIL:-}"
[ -n "$CERT_EMAIL" ] || read -rp "Correo para avisos del certificado HTTPS (Let's Encrypt): " CERT_EMAIL
DOWNLOAD_MODELS="${DOWNLOAD_MODELS:-}"
[ -n "$DOWNLOAD_MODELS" ] || read -rp "¿Descargar ahora los modelos de traducción (~1,1 GB)? [S/n]: " DOWNLOAD_MODELS

# ---------- Paquetes del sistema ----------
say "Instalando paquetes del sistema (puede tardar varios minutos)"
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get -y upgrade
apt-get install -y nginx mariadb-server python3-venv python3-pip git curl ca-certificates gnupg openssl \
  ufw certbot python3-certbot-nginx unattended-upgrades \
  libreoffice-nogui fonts-dejavu fonts-liberation fonts-crosextra-carlito fonts-crosextra-caladea

# Node.js 22 desde el repositorio oficial firmado de NodeSource (Ubuntu trae una versión antigua)
if ! node -v 2>/dev/null | grep -qE '^v(2[2-9]|[3-9][0-9])\.'; then
  say "Instalando Node.js 22"
  install -d -m 0755 /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor --yes -o /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_22.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
  apt-get update
  apt-get install -y nodejs
fi

# Actualizaciones de seguridad automáticas
dpkg-reconfigure -f noninteractive unattended-upgrades

# ---------- Usuario y carpetas ----------
say "Creando el usuario del servicio y las carpetas de datos"
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --home-dir "$DATA_DIR" --shell /usr/sbin/nologin "$APP_USER"
install -d -o "$APP_USER" -g "$APP_USER" -m 0750 "$DATA_DIR" "$DATA_DIR/files"

# ---------- Base de datos y configuración ----------
if [ -f "$ENV_FILE" ]; then
  say "Ya existe backend/.env: se conserva (base de datos y clave de cifrado intactas)"
else
  say "Creando la base de datos MariaDB y backend/.env"
  DB_PASS="$(openssl rand -hex 24)"
  mysql <<SQL
CREATE DATABASE IF NOT EXISTS multitools CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'multitools'@'localhost' IDENTIFIED BY '${DB_PASS}';
ALTER USER 'multitools'@'localhost' IDENTIFIED BY '${DB_PASS}';
GRANT ALL PRIVILEGES ON multitools.* TO 'multitools'@'localhost';
FLUSH PRIVILEGES;
SQL
  FILES_KEY="$(openssl rand -base64 32)"
  umask 077
  cat > "$ENV_FILE" <<ENV
# Configuración de producción. NO subir a git. Generado por deploy/install.sh el $(date -I).
ALLOWED_ORIGINS=https://${DOMAIN}
GOOGLE_CLIENT_ID=${GOOGLE_CLIENT_ID}
# Clave de cifrado de los archivos guardados: haz una copia segura. Si se pierde, no se pueden leer.
FILES_KEY=${FILES_KEY}
FILES_DIR=${DATA_DIR}/files
DATABASE_URL=mysql+pymysql://multitools:${DB_PASS}@127.0.0.1:3306/multitools?charset=utf8mb4
MAX_UPLOAD_MB=100
MAX_CONCURRENT_JOBS=2
TRANSLATE_THREADS=2
TRANSLATE_MAX_MODELS=3
ENV
  umask 022
fi
chown root:"$APP_USER" "$ENV_FILE"
chmod 0640 "$ENV_FILE"

# ---------- Backend ----------
say "Instalando el backend de Python"
python3 -m venv "$APP_DIR/backend/.venv"
"$APP_DIR/backend/.venv/bin/pip" install --upgrade pip
"$APP_DIR/backend/.venv/bin/pip" install -r "$APP_DIR/backend/requirements.txt"

case "${DOWNLOAD_MODELS,,}" in
  n|no) warn "Modelos de traducción sin descargar. Hazlo luego con: $APP_DIR/backend/.venv/bin/python $APP_DIR/backend/scripts/download_models.py" ;;
  *) say "Descargando los modelos de traducción"; (cd "$APP_DIR/backend" && .venv/bin/python scripts/download_models.py) ;;
esac

# ---------- Frontend ----------
say "Compilando la web (frontend)"
(cd "$APP_DIR/frontend" && npm ci && VITE_BACKEND=on npm run build)

# ---------- Servicio de la API ----------
say "Configurando la API como servicio (systemd)"
sed "s|__APP_DIR__|$APP_DIR|g; s|__DATA_DIR__|$DATA_DIR|g; s|__APP_USER__|$APP_USER|g" \
  "$APP_DIR/deploy/multitools-api.service" > /etc/systemd/system/multitools-api.service
systemctl daemon-reload
systemctl enable multitools-api
systemctl restart multitools-api

# Borrado de archivos caducados cada hora (además del que hace la propia API)
cat > /etc/cron.d/multitools <<CRON
# MultiTools Online: borra los archivos guardados que ya caducaron
0 * * * * ${APP_USER} cd ${APP_DIR}/backend && set -a && . ./.env && set +a && .venv/bin/python -m scripts.purge_expired >/dev/null 2>&1
CRON
chmod 0644 /etc/cron.d/multitools

# ---------- nginx ----------
say "Configurando nginx para ${DOMAIN}"
sed "s|__DOMAIN__|$DOMAIN|g; s|__APP_DIR__|$APP_DIR|g" "$APP_DIR/deploy/nginx.conf" > /etc/nginx/sites-available/multitools
ln -sf /etc/nginx/sites-available/multitools /etc/nginx/sites-enabled/multitools
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

# ---------- Cortafuegos ----------
say "Activando el cortafuegos (solo SSH, HTTP y HTTPS)"
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

# ---------- HTTPS ----------
say "Pidiendo el certificado HTTPS"
if certbot --nginx --non-interactive --agree-tos --redirect -m "$CERT_EMAIL" -d "$DOMAIN" -d "www.$DOMAIN"; then
  SITE_URL="https://${DOMAIN}"
else
  SITE_URL="http://${DOMAIN}  (sin HTTPS todavía)"
  warn "No se pudo obtener el certificado. Suele ser porque el DNS de ${DOMAIN} aún no apunta a este VPS.
    Cuando apunte, ejecuta:  certbot --nginx --redirect -d ${DOMAIN} -d www.${DOMAIN}"
fi

# ---------- Comprobación ----------
sleep 3
say "Comprobando la API"
if curl -fsS http://127.0.0.1:8000/api/health >/dev/null; then echo "API: funcionando"; else warn "La API no responde. Mira el registro con: journalctl -u multitools-api -n 50"; fi

cat <<FIN

====================================================================
  Instalación terminada.
  Web:       ${SITE_URL}
  Registro:  journalctl -u multitools-api -f
  Actualizar tras subir cambios a GitHub:  bash ${APP_DIR}/deploy/update.sh

  IMPORTANTE: guarda una copia segura de FILES_KEY (está en ${ENV_FILE}).
====================================================================
FIN
