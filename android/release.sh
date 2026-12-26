#!/usr/bin/env bash
# Puts the app on the repository's Releases page, once for each version. GitHub runs this after a build on main.
#   android/release.sh ZOG.apk    (or ZOG-Test.apk)
set -euo pipefail
APK="$1"; cd "$(dirname "$APK")"; APK="$(basename "$APK")"; HERE="$(git -C "$OLDPWD" rev-parse --show-toplevel)"; MANIFEST=android/AndroidManifest.xml
V="$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' "$HERE/$MANIFEST")"; [ "$V" ] || { echo "no version in $MANIFEST"; exit 1; }
if gh release view "v$V" --json assets --jq '.assets[].name' > /tmp/have 2> /dev/null; then
  if grep -qx "$APK" /tmp/have; then echo "ZOG $V is already up"; exit 0; fi
  gh release upload "v$V" "$APK"; echo "added $APK to ZOG $V"; exit 0
fi
{
  if [ "$APK" = ZOG.apk ]; then echo "Tap **ZOG.apk** below to download the Android app. It installs over the ZOG you have and keeps your progress."
  else echo "Tap **$APK** below to download the Android app. This is ZOG Test, which sits next to the real app. If you have an older ZOG Test, uninstall it first. That erases its progress, so before you do, tap **Move your progress** at the bottom of its home screen and keep the code. (ZOG Test 2.8 and older don't have that yet.)"; fi
  printf '\n### New in this version\n\n'
  LAST="$(git -C "$HERE" describe --tags --abbrev=0 --match 'v*' 2> /dev/null || true)" # what changed since the version posted before this one
  git -C "$HERE" log ${LAST:+"$LAST..HEAD"} $([ "$LAST" ] || echo -1) --format=%b -G'versionName' -- "$MANIFEST" | sed '/^$/d' | grep -vE '^(Co-Authored-By|Claude-Session):' || true
} > /tmp/notes.md
gh release create "v$V" "$APK" --target "$GITHUB_SHA" --title "ZOG $V" --notes-file /tmp/notes.md --latest; echo "posted ZOG $V"
