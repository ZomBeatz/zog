#!/usr/bin/env bash
# Puts the app on the repository's Releases page, once for each version, as ZOG-2.9.apk and so on. GitHub runs this after a build on main.
#   android/release.sh ZOG.apk    (with SIGNED=yes if it has the real key, so it updates the ZOG people have)
set -euo pipefail
HERE="$(git rev-parse --show-toplevel)"; MANIFEST=android/AndroidManifest.xml; V="$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' "$HERE/$MANIFEST")"; [ "$V" ] || { echo "no version in $MANIFEST"; exit 1; }
W="$(mktemp -d)"; APK="ZOG-$V.apk"; cp "$1" "$W/$APK"; ALONE="can't update an older ZOG"
{
  echo "Tap **$APK** below to download the Android app."; echo
  if [ "${SIGNED:-}" ]; then echo "From 8.0 on, each new ZOG installs right over the one you have and keeps your progress. If you got 7.9 or older from this page, that one can't be updated, so this once: tap **Move your progress** at the bottom of its home screen and keep the code somewhere safe, uninstall it, install this one, and load the code in it. (2.8 has no such code, so its progress can't move.)"
  else echo "This one $ALONE by itself. If you got yours from this page, first tap **Move your progress** at the bottom of its home screen and keep the code (new in 2.9), then uninstall it. A ZOG from before this page stays as it is, next to the new one."; fi
  printf '\n### New in this version\n\n'
  LAST="$(git -C "$HERE" describe --tags --abbrev=0 --match 'v*' --exclude "v$V" 2> /dev/null || true)" # what changed since the version posted before this one
  SEEN=' '; for C in $(git -C "$HERE" log ${LAST:+"$LAST..HEAD"} $([ "$LAST" ] || echo -1) --format=%H -G'versionName' -- "$MANIFEST"); do # newest first, so a version that was stamped twice only tells its last news
    N="$(git -C "$HERE" show "$C:$MANIFEST" | sed -n 's/.*versionName="\([^"]*\)".*/\1/p')"; case "$SEEN" in *" $N "*) continue;; esac; SEEN="$SEEN$N "
    git -C "$HERE" log -1 --format='>>>%B' "$C" | sed '/^>>>/d; /^$/d' | grep -vE '^(Co-Authored-By|Claude-Session):' || true
  done
} > "$W/notes.md"
if gh release view "v$V" --json body --jq .body > "$W/old.md" 2> /dev/null; then
  if [ -z "${SIGNED:-}" ] || ! grep -q "This one $ALONE" "$W/old.md"; then echo "ZOG $V is already up"; exit 0; fi
  gh release upload "v$V" "$W/$APK" --clobber; gh release edit "v$V" --notes-file "$W/notes.md"; echo "ZOG $V now has the real key"; exit 0
fi
gh release create "v$V" "$W/$APK" --target "$GITHUB_SHA" --title "ZOG $V" --notes-file "$W/notes.md" --latest; echo "posted ZOG $V"
