#!/usr/bin/env bash
# Builds the signed release APK and copies it to the project folder.
set -euo pipefail
cd "$(dirname "$0")"
./gradlew assembleRelease "$@"
version=$(sed -n 's/.*versionName "\(.*\)".*/\1/p' app/build.gradle)
cp app/build/outputs/apk/release/app-release.apk "../wayword-$version.apk"
echo "Built wayword-$version.apk"
