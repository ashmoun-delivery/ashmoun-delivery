#!/usr/bin/env bash
# Usage: eas-find-build.sh <eas.json build profile>, with EAS_ENVIRONMENT set.
# Writes to $GITHUB_OUTPUT:
#   fingerprint  the Android fingerprint
#   built        set when a finished build of the profile has the fingerprint, so its installs can take an update
#   installable  set when one of those builds can still be downloaded
set -euo pipefail

profile=$1

# eas prints log lines on stdout before the JSON.
json() { sed -n '/^[[{]/,$p'; }

hash=$(eas fingerprint:generate --environment "$EAS_ENVIRONMENT" --platform android --json --non-interactive | json | jq -er .hash)
builds=$(eas build:list --platform android --build-profile "$profile" --fingerprint-hash "$hash" --status finished \
  --limit 20 --json --non-interactive | json)
built=$(jq -r '.[0].id // empty' <<< "$builds")
installable=$(jq -r --arg now "$(date -u +%FT%TZ)" '[.[] | select((.expirationDate // "9") > $now)][0].id // empty' <<< "$builds")

echo "Android fingerprint $hash: built ${built:-no}, installable ${installable:-no}"
{
  echo "fingerprint=$hash"
  echo "built=$built"
  echo "installable=$installable"
} >> "$GITHUB_OUTPUT"
