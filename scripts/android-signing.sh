#!/usr/bin/env bash
# Assinatura fixa do APK de debug: o SHA-1 precisa ser estavel para o
# login Google nativo (cliente OAuth Android registrado no Firebase).
# A keystore fica criptografada na branch android-signing-key; a senha
# de criptografia vem do secret SALUVE_KEYSTORE_ENCRYPTION_PASSWORD.
set -euo pipefail
mkdir -p ~/.android
if git fetch --depth=1 origin android-signing-key 2>/dev/null && git cat-file -e FETCH_HEAD:debug.keystore.enc 2>/dev/null; then
  git show FETCH_HEAD:debug.keystore.enc > /tmp/debug.keystore.enc
  openssl enc -d -aes-256-cbc -pbkdf2 -pass env:KEYSTORE_PASSWORD -in /tmp/debug.keystore.enc -out ~/.android/debug.keystore
  echo "Keystore fixa restaurada da branch android-signing-key."
else
  keytool -genkeypair -v -keystore ~/.android/debug.keystore -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -storepass android -keypass android -dname "CN=Android Debug,O=Saluve,C=BR"
  openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:KEYSTORE_PASSWORD -in ~/.android/debug.keystore -out /tmp/debug.keystore.enc
  rm -rf /tmp/signing && mkdir /tmp/signing && cd /tmp/signing
  git init -q
  git config user.name "github-actions[bot]"
  git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
  cp /tmp/debug.keystore.enc .
  git add debug.keystore.enc
  git commit -qm "chore: keystore de debug criptografada (SHA-1 estavel)"
  git push -f "https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" HEAD:android-signing-key
  cd - >/dev/null
  echo "Keystore fixa gerada e guardada criptografada na branch android-signing-key."
fi
echo "Impressoes digitais da assinatura do APK:"
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android | grep -E "SHA1|SHA256"
