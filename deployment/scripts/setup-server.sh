#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production Server Setup & Hardening Script (Ubuntu LTS)
# ==============================================================================

set -euo pipefail

# Ensure script is run with sudo or as root
if [ "$EUID" -ne 0 ]; then
    echo "[-] Error: This setup script must be run as root or with sudo." >&2
    exit 1
fi

echo "======================================================================"
echo " Starting RBG Institute Production Server Setup & Hardening"
echo "======================================================================"

# 1. Update system packages
echo "[+] Updating apt repositories and packages..."
apt-get update -y
DEBIAN_FRONTEND=noninteractive apt-get upgrade -y

# 2. Install essential dependencies
echo "[+] Installing core utilities (curl, git, ufw, unattended-upgrades)..."
apt-get install -y \
    apt-transport-https \
    ca-certificates \
    curl \
    gnupg \
    lsb-release \
    git \
    ufw \
    unattended-upgrades \
    fail2ban \
    htop

# 3. Configure Automatic Security Updates
echo "[+] Configuring unattended security upgrades..."
echo 'APT::Periodic::Update-Package-Lists "1";' > /etc/apt/apt.conf.d/20auto-upgrades
echo 'APT::Periodic::Unattended-Upgrade "1";' >> /etc/apt/apt.conf.d/20auto-upgrades
systemctl restart unattended-upgrades

# 4. Configure UFW Firewall (Hardened Network Boundaries)
echo "[+] Hardening firewall with UFW..."
ufw default deny incoming
ufw default allow outgoing

# Allow only SSH, HTTP, and HTTPS
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP Nginx'
ufw allow 443/tcp comment 'HTTPS Nginx'

# Explicitly deny direct external access to internal ports
ufw deny 3306/tcp comment 'Block External MySQL'
ufw deny 8080/tcp comment 'Block External Spring Boot'

# Enable UFW
echo "y" | ufw enable
ufw status verbose

# 5. Install Official Docker Engine & Docker Compose Plugin
echo "[+] Installing official Docker Engine..."
if ! command -v docker &> /dev/null; then
    install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg --yes
    chmod a+r /etc/apt/keyrings/docker.gpg

    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

    apt-get update -y
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    systemctl enable docker
    systemctl start docker
    echo "[+] Docker successfully installed."
else
    echo "[+] Docker is already installed: $(docker --version)"
fi

# 6. Configure Global Docker Log Rotation (Prevent Disk Space Exhaustion)
echo "[+] Configuring Docker daemon log rotation..."
mkdir -p /etc/docker
cat <<EOF > /etc/docker/daemon.json
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "20m",
    "max-file": "5"
  }
}
EOF
systemctl restart docker

# 7. Configure Sudo User for Docker (if running with SUDO_USER)
if [ -n "${SUDO_USER:-}" ] && [ "${SUDO_USER}" != "root" ]; then
    echo "[+] Adding user ${SUDO_USER} to docker group..."
    usermod -aG docker "${SUDO_USER}"
fi

echo "======================================================================"
echo " Server Hardening & Tooling Setup Completed Successfully!"
echo " Public Ports Open: 22 (SSH), 80 (HTTP), 443 (HTTPS)"
echo " Blocked Ports: 3306 (MySQL), 8080 (Spring Boot)"
echo " Docker Version: $(docker --version)"
echo " Compose Version: $(docker compose version)"
echo "======================================================================"
