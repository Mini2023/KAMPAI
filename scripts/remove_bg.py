#!/usr/bin/env python3
"""
Optional helper for KAMPAI! bartender sprites.
Removes solid neutral gray backgrounds from dropped-in Illustrious PNGs under
public/assets/bartenders/{aoi,vexy,nyx}/*.png.

Usage:
    python3 scripts/remove_bg.py

Uses `rembg` (ISNet-anime / u2net) if installed for ultra-crisp hair edges,
or falls back to an edge-connected flood-fill neutral-gray remover using Pillow.
Originals are safely backed up in public/assets/_originals/ before modification.
"""

from collections import deque
from pathlib import Path
import shutil
import sys

ASSETS_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "bartenders"
BACKUP_DIR = Path(__file__).resolve().parent.parent / "public" / "assets" / "_originals"


def remove_with_rembg(src: Path) -> bool:
    try:
        from rembg import new_session, remove  # type: ignore
    except ImportError:
        return False

    try:
        session = new_session("isnet-anime")
    except Exception:
        session = new_session("u2net")

    data = src.read_bytes()
    output = remove(data, session=session)
    src.write_bytes(output)
    return True


def remove_gray_floodfill(src: Path, tolerance: int = 38) -> None:
    try:
        from PIL import Image
    except ImportError:
        print("Install either `rembg` (recommended) or `pillow`: pip install pillow", file=sys.stderr)
        sys.exit(1)

    img = Image.open(src).convert("RGBA")
    w, h = img.size
    px = img.load()
    if px is None:
        return

    # Sample border corners to determine the exact studio gray color
    corners = [px[0, 0], px[w - 1, 0], px[0, h - 1], px[w - 1, h - 1]]
    # Skip if already transparent
    if all(c[3] < 20 for c in corners):
        return

    avg_r = sum(c[0] for c in corners) // 4
    avg_g = sum(c[1] for c in corners) // 4
    avg_b = sum(c[2] for c in corners) // 4

    visited = [[False] * h for _ in range(w)]
    q: deque[tuple[int, int]] = deque()

    def matches_bg(r: int, g: int, b: int, a: int) -> bool:
        if a < 20:
            return True
        dist = abs(r - avg_r) + abs(g - avg_g) + abs(b - avg_b)
        saturation = max(r, g, b) - min(r, g, b)
        return dist <= tolerance * 3 and saturation <= 35

    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))

    while q:
        x, y = q.popleft()
        if x < 0 or x >= w or y < 0 or y >= h or visited[x][y]:
            continue
        visited[x][y] = True
        r, g, b, a = px[x, y]
        if matches_bg(r, g, b, a):
            px[x, y] = (r, g, b, 0)
            q.append((x + 1, y))
            q.append((x - 1, y))
            q.append((x, y + 1))
            q.append((x, y - 1))

    img.save(src, "PNG")


def main() -> None:
    pngs = sorted(ASSETS_DIR.glob("*/*.png"))
    if not pngs:
        print(f"No bartender PNGs found in {ASSETS_DIR}")
        return

    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    for png in pngs:
        rel = png.relative_to(ASSETS_DIR)
        backup = BACKUP_DIR / rel
        if not backup.exists():
            backup.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(png, backup)

        used_rembg = remove_with_rembg(png)
        if not used_rembg:
            remove_gray_floodfill(png)
        method = "rembg (isnet-anime)" if used_rembg else "pillow gray floodfill"
        print(f"Cleaned {rel} via {method}")


if __name__ == "__main__":
    main()
