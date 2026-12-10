#!/usr/bin/env bash
# Actualiza el VPS con lo último de GitHub. Uso (como root):  bash /var/www/multitools/deploy/update.sh
set -euo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
[ "$(id -u)" -eq 0 ] || { echo "Ejecuta este script como root (o con sudo)."; exit 1; }

echo "==> Descargando cambios de GitHub"
git -C "$APP_DIR" pull --ff-only

echo "==> Actualizando dependencias de Python"
"$APP_DIR/backend/.venv/bin/pip" install -r "$APP_DIR/backend/requirements.txt"

# Solo si este VPS también sirve la web (si la web está en el hosting compartido, se publica sola desde GitHub)
if [ -e /etc/nginx/sites-enabled/multitools ]; then
  echo "==> Compilando la web"
  (cd "$APP_DIR/frontend" && npm ci && VITE_BACKEND=on npm run build)
fi

echo "==> Reiniciando la API"
systemctl restart multitools-api
sleep 3
if curl -fsS http://127.0.0.1:8000/api/health >/dev/null; then
  echo "Listo: web y API actualizadas."
else
  echo "[!] La API no responde. Mira: journalctl -u multitools-api -n 50"
  exit 1
fi
