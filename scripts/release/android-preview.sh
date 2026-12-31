#!/usr/bin/env bash
# Package the built, root-hosted Astro site into a local-only Android preview.
# Debug signature for sideload testing only. No publishing credentials are used.
set -euo pipefail
cd "$(dirname "$0")/../.."
site=${1:-dist}
test -s "$site/dashboard/index.html" || { echo "Run npm run build first." >&2; exit 1; }
grep -q 'data-base="/"' "$site/dashboard/index.html" || { echo "Build with an empty BASE_PATH." >&2; exit 1; }
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-"$HOME/.local/share/android-sdk"}}
tools=${ANDROID_BUILD_TOOLS:-$(find "$sdk/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)}
android=${ANDROID_JAR:-$(find "$sdk/platforms" -name android.jar | sort -V | tail -1)}
version=$(node -p "require('./package.json').version")
code=$(node -p "require('./package.json').version.split('.').reduce((code,n)=>100*code+Number(n),0)")
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work"/{assets/site,res/drawable-nodpi,classes,dex}
tar --exclude='./downloads' -C "$site" -cf - . | tar -C "$work/assets/site" -xf -
cp "$work/assets/site/assets/brand/icon-180.png" "$work/res/drawable-nodpi/mark.png"
"$tools/aapt2" compile --dir "$work/res" -o "$work/resources.zip"
"$tools/aapt2" link -I "$android" --manifest android/AndroidManifest.xml --version-code "$code" \
    --version-name "$version" -A "$work/assets" "$work/resources.zip" -o "$work/unsigned.apk"
javac --release 11 -classpath "$android" -d "$work/classes" android/MainActivity.java
"$tools/d8" --min-api 26 --lib "$android" --output "$work/dex" "$work"/classes/app/daymark/preview/*.class
(cd "$work/dex" && zip -q -X "$work/unsigned.apk" classes.dex)
"$tools/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"
key=${ANDROID_DEBUG_KEYSTORE:-"$HOME/.android/debug.keystore"}
if [[ ! -s "$key" ]]; then
  echo "No debug keystore at $key. Set ANDROID_DEBUG_KEYSTORE to a standard Android debug keystore." >&2
  exit 1
fi
"$tools/apksigner" sign --ks "$key" --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android \
    --out "$work/preview.apk" "$work/aligned.apk"
"$tools/apksigner" verify --verbose "$work/preview.apk"
"$tools/zipalign" -c 4 "$work/preview.apk"
"$tools/aapt2" dump badging "$work/preview.apk" > "$work/manifest"
grep -E '^(package:|minSdkVersion:|targetSdkVersion:|launchable-activity:)' "$work/manifest"
if grep '^uses-permission' "$work/manifest"; then echo "An offline preview requires no permissions." >&2; exit 1; fi
mkdir -p public/downloads
install -m 0644 "$work/preview.apk" "public/downloads/Daymark-$version.apk"
sha256sum "public/downloads/Daymark-$version.apk"
