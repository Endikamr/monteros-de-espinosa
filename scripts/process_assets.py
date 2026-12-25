"""Process generated art and PBR textures into optimized game-ready assets.

- Optimizes cover art (1600px wide JPG) and character portraits (384x384 JPG).
- Makes 4 PBR textures seamless (half-offset diamond crossfade blend),
  resizes to 512x512, and generates tangent-space Normal Maps (Sobel) and
  Roughness Maps using Pillow.
- Generates PWA icons (192x192 and 512x512 PNG) cropped around the Montero.
"""

from __future__ import annotations

import glob
import math
import os
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

ARTIFACT_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/822861b5-1b8d-4f2c-a7da-4eb62e9b96c1"
)
PUBLIC_DIR = Path("/home/antigravity/monteros-de-espinosa/public/assets")


def find_latest(prefix: str) -> Path:
    matches = sorted(glob.glob(str(ARTIFACT_DIR / f"{prefix}_*.jpg")))
    if not matches:
        matches = sorted(glob.glob(str(ARTIFACT_DIR / f"{prefix}_*.png")))
    if not matches:
        raise FileNotFoundError(f"No image found for prefix: {prefix}")
    return Path(matches[-1])


def make_seamless(img: Image.Image) -> Image.Image:
    """Create a seamless tile using shifted blending with a smooth diamond mask."""
    size = img.size[0]
    w, h = img.size
    assert w == h, "Expected square texture"

    # Shift image by half-width and half-height
    shifted = Image.new("RGB", (size, size))
    half = size // 2
    shifted.paste(img.crop((half, half, size, size)), (0, 0))
    shifted.paste(img.crop((0, half, half, size)), (half, 0))
    shifted.paste(img.crop((half, 0, size, half)), (0, half))
    shifted.paste(img.crop((0, 0, half, half)), (half, half))

    # Create smooth radial/diamond weight mask (1 at center of original, 0 at edges)
    mask = Image.new("L", (size, size))
    px = mask.load()
    for y in range(size):
        dy = abs((y + 0.5) / size - 0.5) * 2.0
        for x in range(size):
            dx = abs((x + 0.5) / size - 0.5) * 2.0
            edge_dist = max(dx, dy)
            # Smooth transition band near the border (0.58 -> 0.98)
            if edge_dist <= 0.58:
                alpha = 255
            elif edge_dist >= 0.98:
                alpha = 0
            else:
                t = (edge_dist - 0.58) / (0.98 - 0.58)
                s = t * t * (3.0 - 2.0 * t)
                alpha = int(round((1.0 - s) * 255))
            px[x, y] = alpha

    return Image.composite(img, shifted, mask)


def generate_normal_map(albedo: Image.Image, strength: float = 2.6) -> Image.Image:
    """Compute a tileable tangent-space normal map from grayscale luminance via Sobel."""
    gray = albedo.convert("L").filter(ImageFilter.GaussianBlur(radius=0.6))
    w, h = gray.size
    gpx = gray.load()

    normal = Image.new("RGB", (w, h))
    npx = normal.load()

    for y in range(h):
        ym = (y - 1) % h
        yp = (y + 1) % h
        for x in range(w):
            xm = (x - 1) % w
            xp = (x + 1) % w

            tl = gpx[xm, ym] / 255.0
            t = gpx[x, ym] / 255.0
            tr = gpx[xp, ym] / 255.0
            l = gpx[xm, y] / 255.0
            r = gpx[xp, y] / 255.0
            bl = gpx[xm, yp] / 255.0
            b = gpx[x, yp] / 255.0
            br = gpx[xp, yp] / 255.0

            dx = (tr + 2.0 * r + br) - (tl + 2.0 * l + bl)
            dy = (bl + 2.0 * b + br) - (tl + 2.0 * t + tr)

            nx = -dx * strength
            ny = -dy * strength
            nz = 1.0
            inv_len = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)

            npx[x, y] = (
                int(max(0, min(255, (nx * inv_len * 0.5 + 0.5) * 255.0))),
                int(max(0, min(255, (ny * inv_len * 0.5 + 0.5) * 255.0))),
                int(max(0, min(255, (nz * inv_len * 0.5 + 0.5) * 255.0))),
            )
    return normal


def generate_roughness_map(
    albedo: Image.Image, min_r: float, max_r: float, invert: bool = True
) -> Image.Image:
    """Create roughness map: wet surfaces shine on raised stones, dark crevices stay rough."""
    gray = albedo.convert("L")
    w, h = gray.size
    gpx = gray.load()
    out = Image.new("L", (w, h))
    opx = out.load()

    for y in range(h):
        for x in range(w):
            v = gpx[x, y] / 255.0
            if invert:
                r = max_r - (max_r - min_r) * v
            else:
                r = min_r + (max_r - min_r) * v
            opx[x, y] = int(max(0, min(255, r * 255.0)))
    return out


def main() -> None:
    for sub in ("art", "portraits", "textures", "icons"):
        (PUBLIC_DIR / sub).mkdir(parents=True, exist_ok=True)

    # 1. Cover art
    cover_src = find_latest("cover_art")
    cover = Image.open(cover_src).convert("RGB")
    cover_w = 1600
    cover_h = int(cover.height * (cover_w / cover.width))
    cover_resized = cover.resize((cover_w, cover_h), Image.Resampling.LANCZOS)
    cover_resized.save(PUBLIC_DIR / "art" / "cover.jpg", "JPEG", quality=88, optimize=True)
    print(f"Saved cover.jpg ({cover_w}x{cover_h})")

    # 2. PWA icons cropped around the Montero character
    cw, ch = cover.size
    side = min(cw, ch)
    left = int(cw * 0.14)
    if left + side > cw:
        left = (cw - side) // 2
    icon_crop = cover.crop((left, 0, left + side, side))
    for sz in (192, 512):
        icon = icon_crop.resize((sz, sz), Image.Resampling.LANCZOS)
        icon.save(PUBLIC_DIR / "icons" / f"icon-{sz}.png", "PNG", optimize=True)
        print(f"Saved icon-{sz}.png")

    # 3. Portraits
    for name in ("sancho", "ines", "martin"):
        src = find_latest(f"portrait_{name}")
        img = Image.open(src).convert("RGB").resize((384, 384), Image.Resampling.LANCZOS)
        img.save(PUBLIC_DIR / "portraits" / f"{name}.jpg", "JPEG", quality=88, optimize=True)
        print(f"Saved portraits/{name}.jpg")

    # 4. PBR seamless textures + Normal + Roughness
    tex_specs = [
        ("cobblestone", 3.2, 0.28, 0.88, True, 0.88),
        ("ashlar_stone", 2.8, 0.56, 0.94, True, 0.94),
        ("roof_tiles", 3.0, 0.34, 0.86, True, 0.86),
        ("forest_ground", 2.4, 0.62, 0.98, True, 0.82),
    ]
    for name, strength, min_r, max_r, invert, bright in tex_specs:
        src = find_latest(f"tex_{name}")
        img = Image.open(src).convert("RGB").resize((512, 512), Image.Resampling.LANCZOS)
        img = ImageEnhance.Brightness(img).enhance(bright)
        seamless = make_seamless(img)

        seamless.save(PUBLIC_DIR / "textures" / f"{name}_albedo.jpg", "JPEG", quality=86, optimize=True)
        norm = generate_normal_map(seamless, strength=strength)
        norm.save(PUBLIC_DIR / "textures" / f"{name}_normal.png", "PNG", optimize=True)
        rough = generate_roughness_map(seamless, min_r=min_r, max_r=max_r, invert=invert)
        rough.save(PUBLIC_DIR / "textures" / f"{name}_roughness.jpg", "JPEG", quality=82, optimize=True)
        print(f"Saved PBR set for {name}")


if __name__ == "__main__":
    main()
