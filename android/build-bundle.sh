#!/usr/bin/env bash
# Builds the signed App Bundle (.aab) that Google Play asks for, checks it, and copies it to the project folder.
# For a phone in your hand use build-apk.sh: a bundle can only be installed through Play.
set -euo pipefail
cd "$(dirname "$0")"
signing="${WAYWORD_SIGNING:-$HOME/Downloads/wayword-signing}"
[ -f "$signing/release.p12" ] || { echo "No signing key in $signing. Play refuses an unsigned bundle." >&2; exit 1; }
target=$(sed -n 's/^ *targetSdk \([0-9]*\).*/\1/p' app/build.gradle)
[ "${target:-0}" -ge 36 ] || { echo "targetSdk is ${target:-missing}. Play needs 36 or higher." >&2; exit 1; }
! grep -q 'PUT-YOUR-EMAIL-HERE' ../privacy.html || { echo "Put your contact address into privacy.html first." >&2; exit 1; }
./gradlew bundleRelease "$@"
version=$(sed -n 's/.*versionName "\(.*\)".*/\1/p' app/build.gradle)
out=app/build/outputs/bundle/release/app-release.aab
jarsigner -verify "$out" >/dev/null || { echo "The bundle is not signed correctly." >&2; exit 1; }
cp "$out" "../wayword-$version.aab"
echo "Built wayword-$version.aab for Play Console"
