"""Verify the complete MkDocs output against the recorded GitHub Pages tree."""

from __future__ import annotations

import hashlib
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PUBLISHED = "58c8408bb949c04e6d50ac108e40685269153da5"
# The published sitemap records 2026-10-26 (UTC).
BUILD_EPOCH = "1792972800"


def published_files() -> dict[str, str]:
    tree = subprocess.check_output(
        ["git", "ls-tree", "-rz", PUBLISHED], cwd=ROOT
    )
    files = {}
    for record in tree.split(b"\0"):
        if record:
            attrs, name = record.split(b"\t", 1)
            files[name.decode()] = attrs.split()[-1].decode()
    return files


def blob_id(path: Path) -> str:
    digest = hashlib.sha1(usedforsecurity=False)
    digest.update(f"blob {path.stat().st_size}\0".encode())
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    expected = published_files()
    with tempfile.TemporaryDirectory(prefix="maple-rebuild-") as directory:
        subprocess.run(
            [sys.executable, "-m", "mkdocs", "build", "--strict", "-d", directory],
            cwd=ROOT,
            env={**os.environ, "SOURCE_DATE_EPOCH": BUILD_EPOCH},
            check=True,
        )
        site = Path(directory)
        actual = {
            path.relative_to(site).as_posix(): blob_id(path)
            for path in site.rglob("*") if path.is_file()
        }
    if actual != expected:
        for label, paths in (
            ("Missing", expected.keys() - actual.keys()),
            ("Extra", actual.keys() - expected.keys()),
            ("Changed", {p for p in actual.keys() & expected.keys() if actual[p] != expected[p]}),
        ):
            if paths:
                print(f"{label} ({len(paths)}):", *sorted(paths)[:12], sep="\n  ")
        return 1
    print(f"Verified all {len(expected)} files against gh-pages at {PUBLISHED[:12]}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
