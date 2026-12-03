#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies - Let's Encrypt SSL/TLS Certificate Initialization
# ==============================================================================

set -euo pipefail

ENV_FILE=".env.production"
if [ ! -f "$ENV_FILE" ]; then
    echo "[-] Error: $ENV_FILE not found. Please create it from .env.production.example" >&2
    exit 1
fi

# Load environment variables
# shellcheck disable=SC1090
export $(grep -v '^#' "$ENV_FILE" | xargs)

if [ -z "${DOMAIN_NAME:-}" ] || [ "$DOMAIN_NAME" = "localhost" ]; then
    echo "[-] Error: DOMAIN_NAME must be set to a valid domain in $ENV_FILE" >&2
    exit 1
fi

if [ -z "${CERTBOT_EMAIL:-}" ]; then
    echo "[-] Error: CERTBOT_EMAIL must be set in $ENV_FILE" >&2
    exit 1
fi

echo "[+] Initializing Let's Encrypt SSL Certificate for domain: $DOMAIN_NAME"

mkdir -p deployment/certbot/conf
mkdir -p deployment/certbot/www

# Step 1: Temporarily use HTTP-only Nginx configuration to satisfy ACME challenge
echo "[+] Copying initial HTTP configuration for ACME verification..."
cp deployment/nginx/nginx.init-ssl.conf deployment/nginx/nginx.prod.conf.active

# Step 2: Start frontend with HTTP-only configuration
echo "[+] Starting frontend container for ACME challenge..."
docker compose -f docker-compose.prod.yml up -d frontend

# Step 3: Request Certificate from Let's Encrypt
echo "[+] Requesting certificate from Let's Encrypt..."
docker compose -f docker-compose.prod.yml run --rm --entrypoint "\
  certbot certonly --webroot -w /var/www/certbot \
    -d ${DOMAIN_NAME} \
    --email ${CERTBOT_EMAIL} \
    --agree-tos \
    --no-eff-email \
    --non-interactive" certbot

echo "[+] Certificate obtained successfully!"

# Step 4: Restore full HTTPS production Nginx configuration
echo "[+] Activating full HTTPS production Nginx configuration..."
cp deployment/nginx/nginx.prod.conf deployment/nginx/nginx.prod.conf.active

# Step 5: Reload frontend Nginx
docker compose -f docker-compose.prod.yml exec frontend nginx -s reload

echo "======================================================================"
echo "[+] HTTPS / SSL Setup Complete for https://$DOMAIN_NAME"
echo "======================================================================"
