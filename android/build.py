"""Package the final Day Watch renderer as a private, signed Android APK."""

import argparse
import hashlib
import os
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile
import zipfile


ROOT = Path(__file__).resolve().parents[1]
def add_phone_layout(game, expected_digest):
    source = game.read_bytes()
    upstream = hashlib.sha256(source).hexdigest()
    if expected_digest and upstream != expected_digest:
        raise ValueError("The supplied renderer differs from its expected SHA-256")
    marker = b"</style></head>"
    if source.count(marker) != 1:
        raise ValueError("Cannot identify the shared renderer's stylesheet")
    css = (ROOT / "android/phone.css").read_text(encoding="utf-8").encode("utf-8")
    formatted = source.replace(marker, b"\n" + css + marker, 1)
    game.write_bytes(formatted)
    print("Shared renderer SHA-256", upstream)
    return hashlib.sha256(formatted).hexdigest()


def launcher_icon(output):
    """Reuse the original, full-size PNG inside the game's existing Windows icon."""
    data = (ROOT / "desktop/InfinityGalaxy.ico").read_bytes()
    reserved, kind, count = struct.unpack_from("<HHH", data)
    if reserved or kind != 1:
        raise ValueError("Invalid game icon")
    for index in range(count):
        size, height, _, _, _, _, length, offset = struct.unpack_from(
            "<BBBBHHII", data, 6 + index * 16
        )
        png = data[offset : offset + length]
        if size == height == 0 and png.startswith(b"\x89PNG\r\n\x1a\n"):
            output.write_bytes(png)
            return
    raise ValueError("Missing 256-pixel game icon")


def build(args, tmp):
    environment = dict(os.environ, JAVA_HOME=str(args.jdk))
    environment["PATH"] = str(args.jdk / "bin") + os.pathsep + environment["PATH"]

    def run(*command):
        subprocess.run([str(x) for x in command], check=True, env=environment)

    windows = os.name == "nt"
    exe = ".exe" if windows else ""
    batch = ".bat" if windows else ""
    aapt = args.tools / ("aapt2" + exe)
    signer = args.tools / ("apksigner" + batch)
    assets = tmp / "assets"
    resources = tmp / "res/drawable-nodpi"
    classes = tmp / "classes"
    dex = tmp / "dex"
    for directory in (assets, resources, classes, dex):
        directory.mkdir(parents=True)

    game = assets / "game.html"
    if args.game:
        shutil.copyfile(args.game, game)
    else:
        run("node", ROOT / "desktop/build-game.mjs", game)
    installed_digest = add_phone_layout(game, args.game_sha256)
    shutil.copyfile(ROOT / "LICENSE", assets / "LICENSE.txt")
    shutil.copyfile(ROOT / "public/THIRD_PARTY_NOTICES.txt", assets / "THIRD_PARTY_NOTICES.txt")
    launcher_icon(resources / "galaxy.png")
    compiled_res = tmp / "resources.zip"
    unsigned = tmp / "unsigned.apk"
    aligned = tmp / "aligned.apk"
    run(aapt, "compile", "--dir", tmp / "res", "-o", compiled_res)
    run(aapt, "link", "-I", args.platform, "--manifest", ROOT / "android/AndroidManifest.xml",
        "-A", assets, "-0", "html", "-o", unsigned, compiled_res)

    source = ROOT / "android/src/galaxy/infinity/game/GameActivity.java"
    run(args.jdk / "bin" / ("javac" + exe), "-encoding", "UTF-8", "--release", "8",
        "-classpath", args.platform, "-d", classes, source)
    compiled = tmp / "host.jar"
    with zipfile.ZipFile(compiled, "w") as archive:
        for item in sorted(classes.rglob("*.class")):
            archive.write(item, item.relative_to(classes).as_posix())
    run(args.tools / ("d8" + batch), "--release", "--min-api", "26",
        "--lib", args.platform, "--output", dex, compiled)
    with zipfile.ZipFile(unsigned, "a") as archive:
        entry = zipfile.ZipInfo("classes.dex", date_time=(1980, 1, 1, 0, 0, 0))
        archive.writestr(entry, (dex / "classes.dex").read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
    run(args.tools / ("zipalign" + exe), "-f", "4", unsigned, aligned)
    signed = tmp / "signed.apk"
    run(signer, "sign", "--ks", args.keystore, "--ks-key-alias", "infinity-galaxy",
        "--ks-pass", "env:ANDROID_KEYSTORE_PASSWORD", "--key-pass", "env:ANDROID_KEYSTORE_PASSWORD",
        "--v1-signing-enabled", "false", "--v4-signing-enabled", "false",
        "--out", signed, aligned)
    run(signer, "verify", "--verbose", "--print-certs", signed)
    run(args.tools / ("zipalign" + exe), "-c", "4", signed)
    with zipfile.ZipFile(signed) as archive, archive.open("assets/game.html") as bundled:
        if hashlib.file_digest(bundled, "sha256").hexdigest() != installed_digest:
            raise ValueError("The signed asset differs from the prepared Android game")
    os.replace(signed, args.output)
    with args.output.open("rb") as stream:
        print("APK SHA-256", hashlib.file_digest(stream, "sha256").hexdigest(), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ("jdk", "tools", "platform", "keystore", "output"):
        parser.add_argument("--" + arg, required=True, type=Path)
    parser.add_argument("--game", type=Path, help="Prebuilt shared renderer")
    parser.add_argument("--game-sha256", help="Expected SHA-256 of the prebuilt renderer")
    args = parser.parse_args()
    if bool(args.game) != bool(args.game_sha256):
        parser.error("--game and --game-sha256 must be supplied together")
    if not os.environ.get("ANDROID_KEYSTORE_PASSWORD"):
        parser.error("Provide the owner's private signing password via ANDROID_KEYSTORE_PASSWORD")
    args.output = args.output.resolve()
    args.output.parent.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(prefix="android-build-", dir=args.output.parent) as tmp:
        build(args, Path(tmp))


if __name__ == "__main__":
    main()
