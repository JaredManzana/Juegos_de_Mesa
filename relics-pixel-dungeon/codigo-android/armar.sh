#!/bin/bash
# Arma RelicsPixelDungeon.apk con el juego dentro. No publica nada. Los cambios de la web llegan solos a la app: esto solo hace
# falta si cambia la parte de Android (src/, res/); entonces, subir VERSION.
# OJO con clave/: sin ella no se puede actualizar la app ya instalada. No subirla ni compartirla nunca.
set -e
cd "$(dirname "$0")"
VERSION=3
SDK="$HOME/Android/Sdk"; T="$SDK/build-tools/35.0.0"; JAR="$SDK/platforms/android-34/android.jar"
B=$(mktemp -d); trap 'rm -rf "$B"' EXIT
if [ ! -f clave/relics.jks ]; then
  mkdir -p clave
  head -c 24 /dev/urandom | base64 | tr -d '/+=' > clave/clave.txt
  keytool -genkeypair -keystore clave/relics.jks -alias relics -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass:file clave/clave.txt -keypass:file clave/clave.txt -dname "CN=Relics Pixel Dungeon"
fi
mkdir -p "$B/a" "$B/obj" "$B/dex" "$B/gen/pe"
SIN_APK=1 DESTINO="$B/a/web" bash ../herramientas/copiar-a-la-web.sh
mkdir -p "$B/a/web/comun"; cp -r "../../Comunidad Pixel Dungeon/repos/Juegos_de_Mesa/comun/"{cuenta.js,avatares} "$B/a/web/comun/"
echo "package pe.jaredmanzana.relicspd; class BuildInfo { static final int VERSION = $VERSION; }" > "$B/gen/BuildInfo.java"
"$T/aapt2" compile --dir res -o "$B/res.zip"
"$T/aapt2" link -I "$JAR" --manifest AndroidManifest.xml -o "$B/base.apk" --java "$B/gen" -A "$B/a" -0 mp3 -0 ogg \
  --min-sdk-version 26 --target-sdk-version 34 --version-code $VERSION --version-name 1.$((VERSION-1)) "$B/res.zip"
javac -nowarn --release 8 -classpath "$JAR" -d "$B/obj" src/*.java $(find "$B/gen" -name '*.java')
"$T/d8" --release --lib "$JAR" --min-api 26 --output "$B/dex" $(find "$B/obj" -name '*.class')
(cd "$B/dex" && zip -q "$B/base.apk" classes.dex)
"$T/zipalign" -p -f 4 "$B/base.apk" "$B/alineado.apk"
"$T/apksigner" sign --ks clave/relics.jks --ks-pass file:clave/clave.txt --out RelicsPixelDungeon.apk "$B/alineado.apk"
rm -f RelicsPixelDungeon.apk.idsig; echo $VERSION > apk-version.txt
"$T/apksigner" verify RelicsPixelDungeon.apk && echo "APK lista: $PWD/RelicsPixelDungeon.apk"
