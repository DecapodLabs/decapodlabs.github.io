#!/usr/bin/env python3
"""Create the Obsidian social card and favicon from verified official Decapod Labs brand assets."""
from __future__ import annotations

import argparse
import hashlib
import json
import runpy
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
FONTS = ASSETS / "fonts"

EXPECTED_LOGO_B_SHA256 = "59ffd1daee89d8270555c06643f3856a895a184ef1f11f14cc3adce95464e640"
EXPECTED_MARK_SHA256 = "d0616553a8fdb6c17841dc3827c62851638f84fab6530f825f94a74b06fc4706"

OBSIDIAN = (10, 14, 16)
SURFACE = (14, 19, 24)
INK_WHITE = (246, 245, 241)
VERMILION = (255, 90, 54)
MUTED_SILVER = (197, 204, 212)
SUBTLE_LABEL = (138, 148, 161)


def verify_brand_asset(rel_path: str, expected_sha256: str) -> Path:
    path = ROOT / rel_path
    if not path.is_file():
        raise SystemExit(f"Canonical brand asset missing: {rel_path}")
    actual = hashlib.sha256(path.read_bytes()).hexdigest()
    if actual != expected_sha256:
        raise SystemExit(
            f"Canonical brand asset SHA-256 mismatch for {rel_path}: "
            f"expected {expected_sha256}, got {actual}"
        )
    manifest_path = ASSETS / "brand-provenance.json"
    if manifest_path.is_file():
        manifest = json.loads(manifest_path.read_text())
        entry = next((item for item in manifest.get("assets", []) if item["path"] == rel_path), None)
        if entry is None or entry["sha256"] != actual:
            raise SystemExit(f"Manifest provenance mismatch for {rel_path}")
    return path


def resolve_font(candidates: list[Path], size: int) -> ImageFont.FreeTypeFont:
    for candidate in candidates:
        if candidate.is_file():
            return ImageFont.truetype(str(candidate), size)
    raise SystemExit(f"No readable font found in: {[str(c) for c in candidates]}")


def load_fonts() -> tuple[ImageFont.FreeTypeFont, ImageFont.FreeTypeFont, ImageFont.FreeTypeFont, ImageFont.FreeTypeFont, ImageFont.FreeTypeFont]:
    heavy_candidates = [
        FONTS / "Lato-Heavy.ttf",
        Path("/usr/share/fonts/truetype/lato/Lato-Heavy.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf"),
    ]
    med_candidates = [
        FONTS / "Lato-Medium.ttf",
        Path("/usr/share/fonts/truetype/lato/Lato-Medium.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial.ttf"),
    ]
    reg_candidates = [
        FONTS / "Lato-Regular.ttf",
        Path("/usr/share/fonts/truetype/lato/Lato-Regular.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial.ttf"),
    ]
    return (
        resolve_font(heavy_candidates, 54),
        resolve_font(reg_candidates, 25),
        resolve_font(med_candidates, 17),
        resolve_font(heavy_candidates, 21),
        resolve_font(med_candidates, 15),
    )


def render_social_card(update_favicon: bool = False) -> None:
    logo_path = verify_brand_asset("assets/logo-b.png", EXPECTED_LOGO_B_SHA256)
    mark_path = verify_brand_asset("assets/decapod-labs-mark.png", EXPECTED_MARK_SHA256)

    mark = Image.open(mark_path).convert("RGBA")
    assert mark.size == (1024, 1024)
    assert mark.getchannel("A").getextrema() == (0, 255)
    if update_favicon or not (ASSETS / "favicon.png").is_file():
        mark.resize((128, 128), Image.Resampling.LANCZOS).save(ASSETS / "favicon.png", optimize=True)

    # Load official dark-surface wordmark preserving exact 3:1 aspect ratio.
    raw_logo = Image.open(logo_path).convert("RGBA")
    assert raw_logo.size == (420, 140)
    logo_bbox = raw_logo.getchannel("A").getbbox()
    assert logo_bbox is not None
    logo_cropped = raw_logo.crop(logo_bbox)
    target_logo_w = 248
    target_logo_h = round(logo_cropped.height * target_logo_w / logo_cropped.width)
    logo_scaled = logo_cropped.resize((target_logo_w, target_logo_h), Image.Resampling.LANCZOS)

    w, h = 1200, 630
    card = Image.new("RGBA", (w, h), OBSIDIAN + (255,))

    # Ambient precision glow behind the company symbol on the right side.
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    cx, cy = 932, 274
    gdraw.ellipse((cx - 210, cy - 210, cx + 210, cy + 210), fill=(229, 72, 38, 30))
    gdraw.ellipse((cx - 145, cy - 145, cx + 145, cy + 145), fill=(56, 189, 248, 20))
    glow = glow.filter(ImageFilter.GaussianBlur(64))
    card.alpha_composite(glow)

    draw = ImageDraw.Draw(card, "RGBA")

    # Subtle inset architectural frame with precision corner reticles.
    pad = 28
    draw.rounded_rectangle(
        (pad, pad, w - pad, h - pad),
        radius=20,
        fill=(14, 19, 24, 190),
        outline=(246, 245, 241, 30),
        width=1,
    )
    tick = 18
    for (x0, y0, dx, dy) in (
        (pad + 18, pad + 18, 1, 1),
        (w - pad - 18, pad + 18, -1, 1),
        (pad + 18, h - pad - 18, 1, -1),
        (w - pad - 18, h - pad - 18, -1, -1),
    ):
        draw.line([(x0, y0), (x0 + dx * tick, y0)], fill=(255, 90, 54, 175), width=2)
        draw.line([(x0, y0), (x0, y0 + dy * tick)], fill=(255, 90, 54, 175), width=2)

    # Orbital hairline rings anchoring the company symbol composition (kept cleanly above the footer rule).
    for radius, alpha in ((148, 30), (186, 16)):
        draw.ellipse(
            (cx - radius, cy - radius, cx + radius, cy + radius),
            outline=(246, 245, 241, alpha),
            width=1,
        )
    draw.ellipse((cx + 148 - 5, cy - 5, cx + 148 + 5, cy + 5), fill=(56, 189, 248, 220))
    draw.ellipse((cx - 186 - 4, cy + 32 - 4, cx - 186 + 4, cy + 32 + 4), fill=(255, 90, 54, 210))

    # Official wordmark top-left with generous clear space.
    left_x = 84
    card.alpha_composite(logo_scaled, (left_x, 76))

    # Subtle vermilion accent rule beneath the wordmark.
    draw.line([(left_x, 156), (left_x + 56, 156)], fill=(255, 90, 54, 220), width=3)

    f_headline, f_sub, f_meta, f_url, f_pill = load_fonts()

    # Plain-English capability headline.
    draw.text((left_x, 196), "Scale autonomous", font=f_headline, fill=INK_WHITE + (255,))
    draw.text((left_x, 260), "engineering", font=f_headline, fill=INK_WHITE + (255,))
    draw.text((left_x, 324), "without losing control.", font=f_headline, fill=VERMILION + (255,))

    # Plain-English capability lead.
    draw.text(
        (left_x, 412),
        "Govern how agents work. Understand what they build.",
        font=f_sub,
        fill=MUTED_SILVER + (255,),
    )

    # Hairline footer divider and product/domain bar.
    draw.line([(left_x, 488), (w - 84, 488)], fill=(246, 245, 241, 28), width=1)
    draw.text(
        (left_x, 514),
        "DECAPOD  ·  DARKMATTER  ·  MEMORIA",
        font=f_meta,
        fill=SUBTLE_LABEL + (255,),
    )
    domain_text = "decapodlabs.ai"
    domain_w = draw.textlength(domain_text, font=f_url)
    draw.text(
        (w - 84 - domain_w, 511),
        domain_text,
        font=f_url,
        fill=INK_WHITE + (255,),
    )

    # Official company symbol composite on the right.
    mark_size = 212
    mark_small = mark.resize((mark_size, mark_size), Image.Resampling.LANCZOS)
    card.alpha_composite(mark_small, (cx - mark_size // 2, cy - mark_size // 2))

    out_path = ASSETS / "social-preview.png"
    card.convert("RGB").save(out_path, optimize=True)
    with Image.open(out_path) as verified:
        assert verified.size == (1200, 630) and verified.format == "PNG"
    print("Generated Obsidian Open Graph card from verified official logo-b.png and company symbol.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skip-bookplates", action="store_true", help="skip founder essay bookplate regeneration")
    parser.add_argument("--update-favicon", action="store_true", help="rewrite assets/favicon.png from the company symbol")
    args = parser.parse_args()
    render_social_card(update_favicon=args.update_favicon)
    if not args.skip_bookplates:
        runpy.run_path(str(ROOT / "scripts" / "render-essay-bookplates.py"), run_name="__main__")


if __name__ == "__main__":
    main()
