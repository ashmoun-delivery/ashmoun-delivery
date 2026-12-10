#!/usr/bin/env bash
# Usage: eas-build-android.sh <eas.json build profile> <fingerprint hash>, with EXPO_TOKEN and EXPO_PROJECT_URL set.
# Builds the APK on the runner and records it on EAS as a build of the profile, so it installs from expo.dev
# and eas-find-build.sh finds it by fingerprint.
set -euo pipefail

profile=$1
fingerprint=$2
apk=$RUNNER_TEMP/$profile.apk

# A failed `eas build --local` prints its job payload, which holds the keystore and its passwords, and this repo's
# Actions logs are public.
redact() {
  sed -E -e 's|[A-Za-z0-9+/_=-]{100,}|[redacted]|g' \
    -e 's|([Pp]assword[\\"'"'"']*[[:space:]]*[:=][[:space:]]*)("[^"]*"\|[^[:space:],}]+)|\1[redacted]|g'
}

ORG_GRADLE_PROJECT_reactNativeArchitectures=arm64-v8a,armeabi-v7a \
  eas build --local --platform android --profile "$profile" --non-interactive --output "$apk" 2>&1 | redact

# Not `eas upload`: it records no build profile or channel. The API takes them only when the build is created.
gql() {
  local response
  response=$(curl -sS https://api.expo.dev/graphql -H 'content-type: application/json' \
    -H "authorization: Bearer $EXPO_TOKEN" -d @-) || true
  jq -er "$1" <<< "$response" 2> /dev/null || { echo "EAS API call failed: $response" >&2; exit 1; }
}
session=$(jq -n '{
  query: "mutation($type: UploadSessionType!, $filename: String) { uploadSession { createUploadSession(type: $type, filename: $filename) } }",
  variables: { type: "EAS_SHARE_GCS_APP_ARCHIVE", filename: "build.apk" }
}' | gql '.data.uploadSession.createUploadSession')
headers=()
while IFS= read -r header; do headers+=(-H "$header"); done < <(jq -r '.headers // {} | to_entries[] | "\(.key): \(.value)"' <<< "$session")
curl -sS --fail-with-body -X PUT "$(jq -r .url <<< "$session")" "${headers[@]}" \
  -H "Content-MD5: $(openssl md5 -binary "$apk" | base64)" --upload-file "$apk" > /dev/null

metadata=$(jq -c --arg p "$profile" --arg fingerprint "$fingerprint" --arg sha "$GITHUB_SHA" \
  --arg version "$(jq -er .expo.version app.json)" '.build[$p] |
  {distribution: "INTERNAL", fingerprintHash: $fingerprint, runtimeVersion: $fingerprint, appVersion: $version,
   buildProfile: $p, gitCommitHash: $sha,
   developmentClient: (.developmentClient // false)} + (if .channel then {channel} else {} end)' eas.json)
id=$(jq -n --arg app "$(jq -er .expo.extra.eas.projectId app.json)" --arg key "$(jq -r .bucketKey <<< "$session")" \
  --argjson metadata "$metadata" '{
  query: "mutation($app: ID!, $job: LocalBuildJobInput!, $source: LocalBuildArchiveSourceInput!, $metadata: BuildMetadataInput) { build { createLocalBuild(appId: $app, job: $job, artifactSource: $source, metadata: $metadata) { build { id } } } }",
  variables: { app: $app, job: { platform: "ANDROID", developmentClient: $metadata.developmentClient }, source: { type: "GCS", bucketKey: $key }, metadata: $metadata }
}' | gql '.data.build.createLocalBuild.build.id')

echo "Android $profile build: $EXPO_PROJECT_URL/builds/$id" | tee -a "$GITHUB_STEP_SUMMARY"
