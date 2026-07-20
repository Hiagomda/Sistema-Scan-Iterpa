#!/bin/bash
set -euo pipefail

# Script to deploy and run the Scan app directly on a VM ("maria").
# Run as a non-root user with sudo when needed.

APP_DIR="/opt/Scan"
NODE_VERSION="24"

echo "Creating app directory $APP_DIR"
sudo mkdir -p "$APP_DIR"
sudo chown "$USER":"$USER" "$APP_DIR"

# Copy current repo to /opt/Scan if running from repo root
if [ -f "package.json" ]; then
  echo "Copying files to $APP_DIR"
  rsync -a --exclude 'node_modules' --exclude 'uploads' --exclude 'logs' --exclude '.git' . "$APP_DIR/"
fi

cd "$APP_DIR"

# Ensure uploads and logs directories
mkdir -p uploads logs

# Install Node (Debian/Ubuntu)
if ! command -v node >/dev/null 2>&1; then
  echo "Installing Node.js $NODE_VERSION (NodeSource)"
  curl -fsSL https://deb.nodesource.com/setup_$NODE_VERSION.x | sudo -E bash -
  sudo apt-get install -y nodejs build-essential
fi

# Install MariaDB client (optional)
sudo apt-get update
sudo apt-get install -y mariadb-client 

# Install dependencies
npm ci --only=production

# Ensure .env exists
if [ ! -f .env ]; then
  echo ".env not found. Copy .env.example to .env and edit it with production values." >&2
  cp .env.example .env || true
  echo "Please edit .env and ensure DB credentials and JWT_SECRET are correct." >&2
  exit 1
fi

# Run DB seed (optional)
if [ -f seed-usuarios.js ]; then
  echo "Running seed-usuarios.js"
  node seed-usuarios.js || true
fi

# Create systemd service file (local copy)
cat > deploy/scan-app.service <<'EOF'
[Unit]
Description=Scan App (Node.js)
After=network.target mariadb.service

[Service]
Type=simple
WorkingDirectory=/opt/Scan
EnvironmentFile=/opt/Scan/.env
ExecStart=/usr/bin/env node server.js
Restart=always
RestartSec=5
User=$USER

[Install]
WantedBy=multi-user.target
EOF

sudo cp deploy/scan-app.service /etc/systemd/system/scan-app.service
sudo systemctl daemon-reload
sudo systemctl enable --now scan-app.service

echo "Deployment complete. Service: scan-app.service"
sudo systemctl status scan-app.service --no-pager
