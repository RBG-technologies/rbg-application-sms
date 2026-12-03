#!/usr/bin/env bash
# ==============================================================================
# RBG Technologies / RBG Institute Student Management System
# Production Security & Secret Scanner
# ==============================================================================

set -euo pipefail

SCAN_DIR="${1:-.}"
FAILURES=0

echo "======================================================================"
echo " RBG Technologies - CI/CD Security & Secret Audit Scanner"
echo " Target Directory: $SCAN_DIR"
echo " Date: $(date -u +"%Y-%m-%dT%H:%M:%SZ")"
echo "======================================================================"

check_pattern() {
    local pattern_name="$1"
    local regex="$2"
    local file_filter="$3"

    echo "[*] Scanning for $pattern_name..."
    
    # Run grep excluding .git, node_modules, target, dist, and .example files
    MATCHES=$(grep -rInE --exclude-dir={.git,node_modules,target,dist,.idea,.vscode} \
                 --exclude="*.example" \
                 --exclude="*.log" \
                 --exclude=".env*" \
                 --exclude="scan-secrets.sh" \
                 "$regex" "$SCAN_DIR" 2>/dev/null || true)

    if [ -n "$MATCHES" ]; then
        echo "  [-] POTENTIAL SECRET DETECTED ($pattern_name):"
        echo "$MATCHES" | head -n 10 | sed 's/^/      /'
        FAILURES=$((FAILURES + 1))
    else
        echo "  [✓] None found."
    fi
}

# 1. Check for Private Keys
check_pattern "Private Keys" "-----BEGIN [A-Z ]*PRIVATE KEY-----" "*"

# 2. Check for AWS Access Key IDs
check_pattern "AWS Access Key IDs" "(A3T[A-Z0-9]|AKIA|AGPA|AIDA|AROA|AIPA|ANPA|ANVA|ASIA)[A-Z0-9]{16}" "*"

# 3. Check for Github Personal Access Tokens
check_pattern "GitHub Tokens" "(ghp_[a-zA-Z0-9]{36}|github_pat_[a-zA-Z0-9_]{82})" "*"

# 4. Check for Slack Webhooks / Bot Tokens
check_pattern "Slack Webhook / Tokens" "https://hooks\.slack\.com/services/T[a-zA-Z0-9_]+/B[a-zA-Z0-9_]+/[a-zA-Z0-9_]+" "*"

# 5. Check .gitignore rules for essential secrets
echo "[*] Verifying .gitignore covers all sensitive files..."
REQUIRED_IGNORES=(".env" ".env.production" "*.pem" "*.key" "backups/" "backend/target/" "frontend/node_modules/")
for RULE in "${REQUIRED_IGNORES[@]}"; do
    if grep -qF "$RULE" .gitignore 2>/dev/null; then
        echo "  [✓] Ignore rule '$RULE' present"
    else
        echo "  [-] Missing critical ignore rule: '$RULE'"
        FAILURES=$((FAILURES + 1))
    fi
done

# 7. Check if unencrypted .env.production exists in Git index
echo "[*] Checking Git index for tracked sensitive files..."
if git ls-files | grep -E "(\.env|\.env\.production|.*\.pem|.*\.key)$" 2>/dev/null; then
    echo "  [-] CRITICAL SECURITY LEAK: Sensitive files are tracked in Git index!"
    FAILURES=$((FAILURES + 1))
else
    echo "  [✓] No sensitive environment or key files tracked in Git index."
fi

echo "======================================================================"
if [ "$FAILURES" -eq 0 ]; then
    echo " SECURITY SCAN PASSED: Zero secret leaks detected."
    echo "======================================================================"
    exit 0
else
    echo " SECURITY SCAN FAILED: $FAILURES issue(s) discovered!"
    echo "======================================================================"
    exit 1
fi
