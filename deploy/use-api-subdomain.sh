#!/usr/bin/env bash
# =====================================================================
#  Deja este VPS solo como API en api.<dominio> (la web va en otro hosting).
#  Requisito: el registro DNS A de api.<dominio> apunta a este VPS.
#  Uso (como root):  CERT_EMAIL=tu@correo bash /var/www/multitools/deploy/use-api-subdomain.sh
#  Para quitar después el sitio web del VPS:  REMOVE_WEB=1 bash .../use-api-subdomain.sh
# =====================================================================
set -euo pipefail
DOMAIN="${DOMAIN:-multitoools.com}"
API_DOMAIN="api.${DOMAIN}"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
[ "$(id -u)" -eq 0 ] || { echo "Ejecuta este script como root (o con sudo)."; exit 1; }

# Solo se crea la primera vez: después certbot le añade el HTTPS y no hay que sobrescribirlo
if [ ! -f /etc/nginx/sites-available/multitools-api ]; then
  sed "s|__API_DOMAIN__|$API_DOMAIN|g" "$APP_DIR/deploy/nginx-api.conf" > /etc/nginx/sites-available/multitools-api
fi
ln -sf /etc/nginx/sites-available/multitools-api /etc/nginx/sites-enabled/multitools-api
nginx -t && systemctl reload nginx

if [ ! -d "/etc/letsencrypt/live/$API_DOMAIN" ]; then
  if [ -n "${CERT_EMAIL:-}" ]; then MAIL=(-m "$CERT_EMAIL"); else MAIL=(--register-unsafely-without-email); fi
  certbot --nginx --non-interactive --agree-tos --redirect "${MAIL[@]}" -d "$API_DOMAIN"
elif ! grep -q "listen 443" /etc/nginx/sites-available/multitools-api; then
  certbot install --nginx --non-interactive --redirect --cert-name "$API_DOMAIN" -d "$API_DOMAIN"
fi

if [ "${REMOVE_WEB:-0}" = "1" ]; then
  echo "==> Quitando el sitio web del VPS (la web ya está en el otro hosting)"
  rm -f /etc/nginx/sites-enabled/multitools
  nginx -t && systemctl reload nginx
  certbot delete --non-interactive --cert-name "$DOMAIN" || true
fi

curl -fsS "https://$API_DOMAIN/api/health" >/dev/null && echo "API lista en https://$API_DOMAIN"
