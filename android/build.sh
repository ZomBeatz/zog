#!/bin/bash
# Builds the Android app from the games in this repository. Needs the Android SDK, a JDK and zip.
#   android/build.sh ZOG.apk
# With ZOG_KEYSTORE (a file) and ZOG_KEYSTORE_PASSWORD set, it makes the real app, which updates the one people have.
# Without them it makes "ZOG Test", a separate app with its own saves, signed with a key that is thrown away.
# DEBUG=1 lets a computer look inside the running app, for tests.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=$(realpath -m "${1:-ZOG.apk}"); W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
SDK=${ANDROID_HOME:-$HOME/Android/Sdk}; TOOLS=$SDK/build-tools/$(ls "$SDK/build-tools" | grep -E '^[0-9.]+$' | sort -V | tail -1); JAR=$(ls -d "$SDK"/platforms/android-3[5-9]/android.jar | sort -V | tail -1)

# The app holds the same files as the website, less the parts only a browser needs.
mkdir -p "$W/assets/games" "$W/classes" "$W/gen"
sed -E '/<meta name="(description|theme-color|mobile-web-app-capable|apple-mobile-web-app-[a-z-]+)"/d; /<link rel="(apple-touch-icon|icon|manifest)"/d; /serviceWorker/d' index.html > "$W/assets/index.html"
for f in zog.css WORDS-LICENSE.txt $(grep -oE '<script src="[^"]+"' index.html | cut -d'"' -f2); do cp "$f" "$W/assets/$f"; done
if [ "${ASSETS_ONLY:-}" ]; then rm -rf "$OUT"; cp -r "$W/assets" "$OUT"; exit; fi

cp android/AndroidManifest.xml "$W/AndroidManifest.xml"; NAME=()
if [ "${ZOG_KEYSTORE:-}" ]; then KEY=$ZOG_KEYSTORE; export ZOG_KEYSTORE_PASSWORD
else
  KEY=$W/test.jks; export ZOG_KEYSTORE_PASSWORD=throwaway; NAME=(--rename-manifest-package com.zombeatz.zog.test); sed -i 's/android:label="ZOG"/android:label="ZOG Test"/' "$W/AndroidManifest.xml"
  keytool -genkeypair -keystore "$KEY" -storepass throwaway -alias test -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=ZOG Test" 2>/dev/null
fi
"$TOOLS/aapt2" compile --dir android/res -o "$W/res.zip"
"$TOOLS/aapt2" link -I "$JAR" --manifest "$W/AndroidManifest.xml" -A "$W/assets" --java "$W/gen" "${NAME[@]}" ${DEBUG:+--debug-mode} -o "$W/app.apk" "$W/res.zip"
javac --release 11 -Xlint:-options -cp "$JAR" -d "$W/classes" android/src/com/zombeatz/zog/*.java
"$TOOLS/d8" --release --min-api 26 --lib "$JAR" --output "$W" $(find "$W/classes" -name '*.class')
(cd "$W" && zip -q app.apk classes.dex)
"$TOOLS/zipalign" -f 4 "$W/app.apk" "$W/aligned.apk"
"$TOOLS/apksigner" sign --ks "$KEY" --ks-pass env:ZOG_KEYSTORE_PASSWORD --out "$OUT" "$W/aligned.apk"; rm -f "$OUT.idsig"
"$TOOLS/aapt2" dump badging "$OUT" | grep -E "^package|^application-label:"
"$TOOLS/apksigner" verify --print-certs "$OUT" | grep 'SHA-256' | head -1
