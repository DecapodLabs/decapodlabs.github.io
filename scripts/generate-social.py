#!/usr/bin/env python3
"""Render the Decapod Labs frontier intelligence lab Open Graph card suite.

Produces deterministic 1200x630 PNG social preview cards from verified
canonical brand artwork (`assets/logo-b.png` and `assets/decapod-labs-mark.png`):
  - assets/social-preview.png           (universal canonical decapodlabs.ai card)
  - assets/covers/research-social.png   (/research/)
  - assets/covers/clack-social.png      (/clack/)
  - assets/covers/marketplace-social.png (/marketplace/ and /marketplace/creator/)

Also invokes scripts/render-essay-bookplates.py unless --skip-bookplates is set.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import runpy
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
COVERS = ASSETS / "covers"
FONTS = ASSETS / "fonts"

CANVAS = (1200, 630)
SCALE = 2  # 2x supersampling for crisp anti-aliased architectural vector geometry

EXPECTED_LOGO_B_SHA256 = "59ffd1daee89d8270555c06643f3856a895a184ef1f11f14cc3adce95464e640"
EXPECTED_MARK_SHA256 = "d0616553a8fdb6c17841dc3827c62851638f84fab6530f825f94a74b06fc4706"

# Canonical Decapod Labs Obsidian Frontier Palette
OBSIDIAN = (7, 10, 16)
PANEL = (12, 17, 26)
CELL = (9, 13, 21)
IVORY = (248, 246, 239)
VERMILION = (255, 90, 54)
EMBER = (229, 72, 38)
SKY = (125, 211, 252)
MUTED = (198, 206, 218)
SUBTLE = (164, 174, 190)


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


def load_fonts() -> dict[str, ImageFont.FreeTypeFont]:
    heavy = [
        FONTS / "Lato-Heavy.ttf",
        Path("/usr/share/fonts/truetype/lato/Lato-Heavy.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf"),
    ]
    med = [
        FONTS / "Lato-Medium.ttf",
        Path("/usr/share/fonts/truetype/lato/Lato-Medium.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial.ttf"),
    ]
    reg = [
        FONTS / "Lato-Regular.ttf",
        Path("/usr/share/fonts/truetype/lato/Lato-Regular.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial.ttf"),
    ]
    mono = [
        Path("/System/Library/Fonts/SFNSMono.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"),
        FONTS / "Lato-Medium.ttf",
    ]
    return {
        "headline": resolve_font(heavy, 50),
        "headline_lg": resolve_font(heavy, 54),
        "sub": resolve_font(reg, 22),
        "kicker": resolve_font(mono, 14),
        "pill": resolve_font(mono, 13),
        "micro": resolve_font(mono, 12),
        "footer": resolve_font(mono, 13),
        "url": resolve_font(heavy, 20),
        "med": resolve_font(med, 16),
    }


def load_canonical_brand() -> tuple[Image.Image, Image.Image]:
    logo_path = verify_brand_asset("assets/logo-b.png", EXPECTED_LOGO_B_SHA256)
    mark_path = verify_brand_asset("assets/decapod-labs-mark.png", EXPECTED_MARK_SHA256)

    raw_logo = Image.open(logo_path).convert("RGBA")
    assert raw_logo.size == (420, 140)
    bbox = raw_logo.getchannel("A").getbbox()
    assert bbox is not None
    logo_cropped = raw_logo.crop(bbox)

    mark = Image.open(mark_path).convert("RGBA")
    assert mark.size == (1024, 1024)
    assert mark.getchannel("A").getextrema() == (0, 255)
    return logo_cropped, mark


def resize_logo(logo_cropped: Image.Image, target_w: int) -> Image.Image:
    target_h = round(logo_cropped.height * target_w / logo_cropped.width)
    return logo_cropped.resize((target_w, target_h), Image.Resampling.LANCZOS)


def draw_tracked_text(
    draw: ImageDraw.ImageDraw,
    xy: tuple[float, float],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int, int],
    tracking: float = 1.2,
) -> float:
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + tracking
    return x - xy[0]


def tracked_width(
    draw: ImageDraw.ImageDraw,
    text: str,
    font: ImageFont.FreeTypeFont,
    tracking: float = 1.2,
) -> float:
    if not text:
        return 0.0
    return sum(draw.textlength(ch, font=font) for ch in text) + tracking * (len(text) - 1)


def create_base_card(
    glow_primary: tuple[int, int, int, int],
    glow_secondary: tuple[int, int, int, int],
    focus_xy: tuple[int, int] = (944, 316),
) -> tuple[Image.Image, Image.Image, ImageDraw.ImageDraw]:
    """Create Obsidian base canvas + 2x supersampled architectural vector overlay."""
    w, h = CANVAS
    card = Image.new("RGBA", (w, h), OBSIDIAN + (255,))

    # Soft directional ambient luminescence
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    fx, fy = focus_xy
    gdraw.ellipse((fx - 260, fy - 240, fx + 260, fy + 240), fill=glow_primary)
    gdraw.ellipse((fx - 170, fy - 170, fx + 170, fy + 170), fill=glow_secondary)
    gdraw.ellipse((-120, 340, 480, 780), fill=(EMBER[0], EMBER[1], EMBER[2], 18))
    glow = glow.filter(ImageFilter.GaussianBlur(72))
    card.alpha_composite(glow)

    # 2x supersampled vector layer for crisp hairlines, curves, and frames
    vec = Image.new("RGBA", (w * SCALE, h * SCALE), (0, 0, 0, 0))
    vdraw = ImageDraw.Draw(vec, "RGBA")

    pad = 26 * SCALE
    vw, vh = w * SCALE, h * SCALE
    vdraw.rounded_rectangle(
        (pad, pad, vw - pad, vh - pad),
        radius=20 * SCALE,
        fill=PANEL + (206,),
        outline=IVORY + (34,),
        width=2,
    )

    # Subtle architectural coordinate grid inside frame
    grid_step = 48 * SCALE
    gx0, gy0 = pad + 20 * SCALE, pad + 20 * SCALE
    gx1, gy1 = vw - pad - 20 * SCALE, vh - pad - 20 * SCALE
    for x in range(gx0, gx1, grid_step):
        vdraw.line([(x, gy0), (x, gy1)], fill=IVORY + (8,), width=1)
    for y in range(gy0, gy1, grid_step):
        vdraw.line([(gx0, y), (gx1, y)], fill=IVORY + (8,), width=1)

    # Delicate crosshair ticks at select grid intersections in right visual quadrant
    for x in range(gx0 + grid_step * 14, gx1, grid_step * 2):
        for y in range(gy0 + grid_step * 2, gy1 - grid_step, grid_step * 2):
            t = 4 * SCALE
            vdraw.line([(x - t, y), (x + t, y)], fill=IVORY + (24,), width=2)
            vdraw.line([(x, y - t), (x, y + t)], fill=IVORY + (24,), width=2)

    # Precision corner reticles (vermilion)
    tick = 16 * SCALE
    inset = pad + 18 * SCALE
    for (x0, y0, dx, dy) in (
        (inset, inset, 1, 1),
        (vw - inset, inset, -1, 1),
        (inset, vh - inset, 1, -1),
        (vw - inset, vh - inset, -1, -1),
    ):
        vdraw.line([(x0, y0), (x0 + dx * tick, y0)], fill=VERMILION + (190,), width=3)
        vdraw.line([(x0, y0), (x0, y0 + dy * tick)], fill=VERMILION + (190,), width=3)

    # Header and footer structural hairlines
    left_s = 76 * SCALE
    right_s = (w - 76) * SCALE
    vdraw.line([(left_s, 136 * SCALE), (right_s, 136 * SCALE)], fill=IVORY + (26,), width=2)
    vdraw.line([(left_s, 518 * SCALE), (right_s, 518 * SCALE)], fill=IVORY + (28,), width=2)

    return card, vec, vdraw


def draw_header_and_footer(
    card: Image.Image,
    draw: ImageDraw.ImageDraw,
    logo_cropped: Image.Image,
    fonts: dict[str, ImageFont.FreeTypeFont],
    kicker: str,
    kicker_dot_color: tuple[int, int, int],
    footer_left: str,
    footer_url: str,
) -> None:
    w, _ = CANVAS
    left = 76
    logo_img = resize_logo(logo_cropped, 214)
    logo_y = 66
    card.alpha_composite(logo_img, (left, logo_y))

    # Subtle vertical divider after wordmark
    sep_x = left + logo_img.width + 26
    draw.line([(sep_x, 75), (sep_x, 111)], fill=IVORY + (38,), width=1)

    # Status dot + tracked monospace kicker
    dot_x = sep_x + 22
    dot_y = 93
    draw.ellipse((dot_x - 4, dot_y - 4, dot_x + 4, dot_y + 4), fill=kicker_dot_color + (255,))
    draw_tracked_text(
        draw,
        (dot_x + 16, 85),
        kicker,
        fonts["kicker"],
        SUBTLE + (255,),
        tracking=1.4,
    )

    # Footer metadata left + domain right
    draw_tracked_text(
        draw,
        (left, 542),
        footer_left,
        fonts["footer"],
        SUBTLE + (255,),
        tracking=1.1,
    )
    url_w = draw.textlength(footer_url, font=fonts["url"])
    draw.text(
        (w - left - url_w, 537),
        footer_url,
        font=fonts["url"],
        fill=IVORY + (255,),
    )


def draw_pills(
    draw: ImageDraw.ImageDraw,
    x_start: int,
    y: int,
    labels: list[tuple[str, tuple[int, int, int]]],
    fonts: dict[str, ImageFont.FreeTypeFont],
) -> None:
    x = x_start
    for text, accent in labels:
        tw = tracked_width(draw, text, fonts["pill"], tracking=0.9)
        pw = int(tw + 30)
        ph = 32
        draw.rounded_rectangle(
            (x, y, x + pw, y + ph),
            radius=8,
            fill=CELL + (235,),
            outline=accent + (88,),
            width=1,
        )
        draw_tracked_text(
            draw,
            (x + 15, y + 9),
            text,
            fonts["pill"],
            IVORY + (235,),
            tracking=0.9,
        )
        x += pw + 12


def save_verified_png(card: Image.Image, out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    card.convert("RGB").save(out_path, format="PNG", optimize=True)
    with Image.open(out_path) as verified:
        assert verified.size == CANVAS and verified.format == "PNG", f"Invalid PNG output: {out_path}"
    assert out_path.stat().st_size > 12_000, f"Unexpectedly tiny PNG: {out_path}"
    print(f"Rendered {out_path.relative_to(ROOT)} ({out_path.stat().st_size} bytes, 1200x630)")


def render_universal_card(
    logo_cropped: Image.Image,
    mark: Image.Image,
    fonts: dict[str, ImageFont.FreeTypeFont],
) -> None:
    """Universal canonical card: assets/social-preview.png."""
    cx, cy = 948, 327
    card, vec, vdraw = create_base_card(
        glow_primary=(EMBER[0], EMBER[1], EMBER[2], 32),
        glow_secondary=(SKY[0], SKY[1], SKY[2], 24),
        focus_xy=(cx, cy),
    )

    # Supersampled architectural orbital lattice around the official company mark
    scx, scy = cx * SCALE, cy * SCALE
    for radius, alpha, width in ((114, 42, 2), (144, 28, 2), (172, 16, 2)):
        r = radius * SCALE
        vdraw.ellipse((scx - r, scy - r, scx + r, scy + r), outline=IVORY + (alpha,), width=width)

    # Subtle cardinal and diagonal calibration axes (strictly inside y=148..506)
    for deg in (0, 45, 90, 135, 180, 225, 270, 315):
        rad = math.radians(deg)
        r0 = 106 * SCALE if deg % 90 == 0 else 138 * SCALE
        r1 = 178 * SCALE if deg % 90 == 0 else 152 * SCALE
        p0 = (scx + math.cos(rad) * r0, scy + math.sin(rad) * r0)
        p1 = (scx + math.cos(rad) * r1, scy + math.sin(rad) * r1)
        vdraw.line([p0, p1], fill=IVORY + (34 if deg % 90 == 0 else 22,), width=2)

    # Calibrated arc highlights (Neutrino Sky + Vermilion)
    r_arc = 144 * SCALE
    vdraw.arc((scx - r_arc, scy - r_arc, scx + r_arc, scy + r_arc), start=-52, end=28, fill=SKY + (185,), width=4)
    vdraw.arc((scx - r_arc, scy - r_arc, scx + r_arc, scy + r_arc), start=132, end=205, fill=VERMILION + (195,), width=4)

    # Orbital nodes
    for deg, rad_len, col, nr in (
        (-16, 144, SKY, 6),
        (164, 144, VERMILION, 6),
        (56, 172, IVORY, 4),
        (242, 172, SKY, 4),
    ):
        rad = math.radians(deg)
        nx = scx + math.cos(rad) * rad_len * SCALE
        ny = scy + math.sin(rad) * rad_len * SCALE
        r_node = nr * SCALE
        vdraw.ellipse((nx - r_node, ny - r_node, nx + r_node, ny + r_node), fill=col + (240,))

    # Downsample 2x vector layer onto base card
    card.alpha_composite(vec.resize(CANVAS, Image.Resampling.LANCZOS))

    # Composite official geometric decapod-labs-mark.png at center of lattice
    mark_size = 172
    mark_scaled = mark.resize((mark_size, mark_size), Image.Resampling.LANCZOS)
    card.alpha_composite(mark_scaled, (cx - mark_size // 2, cy - mark_size // 2))

    draw = ImageDraw.Draw(card, "RGBA")
    draw_header_and_footer(
        card,
        draw,
        logo_cropped,
        fonts,
        kicker="FRONTIER INTELLIGENCE LAB",
        kicker_dot_color=VERMILION,
        footer_left="ABAXI Studio  ·  DECAPOD  ·  MEMORIA  ·  RESEARCH",
        footer_url="decapodlabs.ai",
    )

    left = 76
    draw.text((left, 194), "Computational", font=fonts["headline_lg"], fill=IVORY + (255,))
    draw.text((left, 256), "organization of", font=fonts["headline_lg"], fill=IVORY + (255,))
    draw.text((left, 318), "autonomous intelligence.", font=fonts["headline_lg"], fill=VERMILION + (255,))

    draw.text(
        (left, 400),
        "Metacognition, epistemic custody, independent",
        font=fonts["sub"],
        fill=MUTED + (255,),
    )
    draw.text(
        (left, 432),
        "governance, and verifiable cognitive coherence.",
        font=fonts["sub"],
        fill=MUTED + (255,),
    )

    save_verified_png(card, ASSETS / "social-preview.png")


def render_research_card(
    logo_cropped: Image.Image,
    mark: Image.Image,
    fonts: dict[str, ImageFont.FreeTypeFont],
) -> None:
    """Dedicated /research/ card: assets/covers/research-social.png."""
    card, vec, vdraw = create_base_card(
        glow_primary=(SKY[0], SKY[1], SKY[2], 32),
        glow_secondary=(EMBER[0], EMBER[1], EMBER[2], 24),
        focus_xy=(944, 326),
    )

    # Right architectural panel: 5-tier Empirical Evidence Strata & Observatory Seal
    px0, py0, px1, py1 = 764 * SCALE, 174 * SCALE, 1124 * SCALE, 480 * SCALE
    vdraw.rounded_rectangle(
        (px0, py0, px1, py1),
        radius=16 * SCALE,
        fill=CELL + (225,),
        outline=IVORY + (34,),
        width=2,
    )

    # Observatory header stripe inside panel
    vdraw.line([(px0 + 24 * SCALE, py0 + 68 * SCALE), (px1 - 24 * SCALE, py0 + 68 * SCALE)], fill=IVORY + (22,), width=2)

    # Five calibrated evidence classification strata bars
    tiers = [
        ("A", 0.94, SKY),
        ("B", 0.84, SKY),
        ("C", 0.72, IVORY),
        ("D", 0.60, VERMILION),
        ("E", 0.44, SUBTLE),
    ]
    bar_x0 = px0 + 68 * SCALE
    bar_max_w = (px1 - px0) - 96 * SCALE
    for idx, (_code, frac, col) in enumerate(tiers):
        by = py0 + (96 + idx * 40) * SCALE
        bh = 16 * SCALE
        vdraw.rounded_rectangle(
            (bar_x0, by, bar_x0 + bar_max_w, by + bh),
            radius=5 * SCALE,
            fill=IVORY + (14,),
        )
        fill_w = int(bar_max_w * frac)
        vdraw.rounded_rectangle(
            (bar_x0, by, bar_x0 + fill_w, by + bh),
            radius=5 * SCALE,
            fill=col + (185,),
        )
        # Measurement node at bar terminus
        nx = bar_x0 + fill_w
        ny = by + bh // 2
        vdraw.ellipse((nx - 5 * SCALE, ny - 5 * SCALE, nx + 5 * SCALE, ny + 5 * SCALE), fill=IVORY + (235,))

    card.alpha_composite(vec.resize(CANVAS, Image.Resampling.LANCZOS))

    # Official geometric company mark embedded in research panel header
    mark_small = mark.resize((42, 42), Image.Resampling.LANCZOS)
    card.alpha_composite(mark_small, (788, 187))

    draw = ImageDraw.Draw(card, "RGBA")
    draw_header_and_footer(
        card,
        draw,
        logo_cropped,
        fonts,
        kicker="RESEARCH  /  EMPIRICAL SCIENCE",
        kicker_dot_color=SKY,
        footer_left="COHERENCE  ·  QUALIFICATION  ·  FALSIFIABLE ARTIFACTS",
        footer_url="decapodlabs.ai/research/",
    )

    # Panel labels at 1x crisp FreeType resolution
    draw_tracked_text(draw, (842, 194), "EVIDENCE LADDER", fonts["pill"], IVORY + (240,), tracking=1.1)
    draw_tracked_text(draw, (842, 214), "FIVE CLASSIFICATION TIERS", fonts["micro"], SUBTLE + (220,), tracking=0.8)
    for idx, (code, _frac, col) in enumerate(tiers):
        ly = 270 + idx * 40
        draw.text((788, ly), f"T-{code}", font=fonts["pill"], fill=col + (240,))

    left = 76
    draw.text((left, 186), "Frontier", font=fonts["headline_lg"], fill=IVORY + (255,))
    draw.text((left, 250), "Research.", font=fonts["headline_lg"], fill=VERMILION + (255,))

    draw.text(
        (left, 336),
        "Architectural foundations of cognitive coherence,",
        font=fonts["sub"],
        fill=MUTED + (255,),
    )
    draw.text(
        (left, 368),
        "empirical qualification, and falsifiable",
        font=fonts["sub"],
        fill=MUTED + (255,),
    )
    draw.text(
        (left, 400),
        "engineering science.",
        font=fonts["sub"],
        fill=MUTED + (255,),
    )

    draw_pills(
        draw,
        left,
        452,
        [("STUDIES", SKY), ("BENCHMARKS", IVORY), ("ESSAYS", VERMILION)],
        fonts,
    )

    save_verified_png(card, COVERS / "research-social.png")


def render_clack_card(
    logo_cropped: Image.Image,
    mark: Image.Image,
    fonts: dict[str, ImageFont.FreeTypeFont],
) -> None:
    """Dedicated /clack/ card: assets/covers/clack-social.png (zero crab mascot imagery)."""
    card, vec, vdraw = create_base_card(
        glow_primary=(SKY[0], SKY[1], SKY[2], 30),
        glow_secondary=(EMBER[0], EMBER[1], EMBER[2], 24),
        focus_xy=(944, 326),
    )

    # Right architectural panel: Native macOS multi-agent diff-review workstation schematic
    wx0, wy0, wx1, wy1 = 748 * SCALE, 172 * SCALE, 1124 * SCALE, 482 * SCALE
    vdraw.rounded_rectangle(
        (wx0, wy0, wx1, wy1),
        radius=16 * SCALE,
        fill=CELL + (235,),
        outline=IVORY + (38,),
        width=2,
    )
    # macOS window title bar
    tb_y = wy0 + 44 * SCALE
    vdraw.line([(wx0, tb_y), (wx1, tb_y)], fill=IVORY + (26,), width=2)
    for idx, col in enumerate((VERMILION, IVORY, SKY)):
        dx = wx0 + (22 + idx * 18) * SCALE
        dy = wy0 + 22 * SCALE
        vdraw.ellipse((dx - 5 * SCALE, dy - 5 * SCALE, dx + 5 * SCALE, dy + 5 * SCALE), fill=col + (185,))

    # Split pane divider (resident sessions | diff custody view)
    split_x = wx0 + 130 * SCALE
    vdraw.line([(split_x, tb_y), (split_x, wy1)], fill=IVORY + (22,), width=2)

    # Left pane: three governed agent session rows
    for idx, active in enumerate((True, False, False)):
        ry = tb_y + (20 + idx * 54) * SCALE
        vdraw.rounded_rectangle(
            (wx0 + 14 * SCALE, ry, split_x - 14 * SCALE, ry + 40 * SCALE),
            radius=8 * SCALE,
            fill=(SKY + (30,) if active else IVORY + (10,)),
            outline=(SKY + (120,) if active else IVORY + (20,)),
            width=2,
        )
        # Abstract status lines inside each session item
        vdraw.rounded_rectangle(
            (wx0 + 24 * SCALE, ry + 12 * SCALE, split_x - 36 * SCALE, ry + 18 * SCALE),
            radius=3 * SCALE,
            fill=(IVORY + (210,) if active else IVORY + (90,)),
        )
        vdraw.rounded_rectangle(
            (wx0 + 24 * SCALE, ry + 25 * SCALE, split_x - 52 * SCALE, ry + 30 * SCALE),
            radius=2 * SCALE,
            fill=(SKY + (180,) if active else SUBTLE + (90,)),
        )

    # Right pane: architectural diff lines + custody verification bar
    diff_rows = [
        (0.72, IVORY, 60),
        (0.54, IVORY, 48),
        (0.84, SKY, 175),
        (0.68, SKY, 155),
        (0.42, VERMILION, 165),
        (0.78, SKY, 175),
        (0.58, IVORY, 54),
    ]
    dx0 = split_x + 20 * SCALE
    dmax = (wx1 - split_x) - 44 * SCALE
    for idx, (frac, col, alpha) in enumerate(diff_rows):
        dy = tb_y + (24 + idx * 26) * SCALE
        vdraw.rounded_rectangle(
            (dx0, dy, dx0 + int(dmax * frac), dy + 11 * SCALE),
            radius=4 * SCALE,
            fill=col + (alpha,),
        )

    # Verification footer strip inside window right pane
    vdraw.rounded_rectangle(
        (dx0, wy1 - 56 * SCALE, wx1 - 20 * SCALE, wy1 - 16 * SCALE),
        radius=9 * SCALE,
        fill=(14, 24, 34, 240),
        outline=VERMILION + (115,),
        width=2,
    )

    card.alpha_composite(vec.resize(CANVAS, Image.Resampling.LANCZOS))

    # Official geometric Decapod Labs seal inside the verification badge
    mark_badge = mark.resize((26, 26), Image.Resampling.LANCZOS)
    card.alpha_composite(mark_badge, (907, 433))

    draw = ImageDraw.Draw(card, "RGBA")
    draw_header_and_footer(
        card,
        draw,
        logo_cropped,
        fonts,
        kicker="NATIVE MACOS  /  APPLE SILICON",
        kicker_dot_color=SKY,
        footer_left="CLACK  ·  LOCAL REPOSITORIES  ·  DECAPOD CUSTODY",
        footer_url="decapodlabs.ai/clack/",
    )

    # Crisp window micro-labels
    draw_tracked_text(draw, (834, 187), "AGENTS MODE  ·  DIFF CUSTODY", fonts["micro"], SUBTLE + (230,), tracking=0.8)
    draw_tracked_text(draw, (942, 439), "CUSTODY VERIFIED", fonts["micro"], IVORY + (235,), tracking=0.9)

    left = 76
    draw.text((left, 186), "Clack for macOS", font=fonts["headline_lg"], fill=IVORY + (255,))
    draw.text((left, 250), "Multi-agent workspace.", font=fonts["headline_lg"], fill=VERMILION + (255,))

    draw.text(
        (left, 336),
        "Assign local Mac repositories to coding agents,",
        font=fonts["sub"],
        fill=MUTED + (255,),
    )
    draw.text(
        (left, 368),
        "inspect every proposed diff before apply, and",
        font=fonts["sub"],
        fill=MUTED + (255,),
    )
    draw.text(
        (left, 400),
        "ship under Decapod custody.",
        font=fonts["sub"],
        fill=MUTED + (255,),
    )

    draw_pills(
        draw,
        left,
        452,
        [("MACOS 14+", SKY), ("APPLE SILICON", IVORY), ("DIFF REVIEW", VERMILION)],
        fonts,
    )

    save_verified_png(card, COVERS / "clack-social.png")


def render_marketplace_card(
    logo_cropped: Image.Image,
    mark: Image.Image,
    fonts: dict[str, ImageFont.FreeTypeFont],
) -> None:
    """Dedicated /marketplace/ and /marketplace/creator/ card: assets/covers/marketplace-social.png."""
    card, vec, vdraw = create_base_card(
        glow_primary=(EMBER[0], EMBER[1], EMBER[2], 32),
        glow_secondary=(SKY[0], SKY[1], SKY[2], 24),
        focus_xy=(944, 326),
    )

    # Right architectural composition: 2x2 signed module capsules linked to central verification seal
    gx, gy = 944 * SCALE, 326 * SCALE
    tile_w, tile_h = 154 * SCALE, 128 * SCALE
    gap_x, gap_y = 26 * SCALE, 26 * SCALE
    tiles = [
        (gx - tile_w - gap_x // 2, gy - tile_h - gap_y // 2, VERMILION, "hex"),
        (gx + gap_x // 2, gy - tile_h - gap_y // 2, SKY, "layers"),
        (gx - tile_w - gap_x // 2, gy + gap_y // 2, SKY, "nodes"),
        (gx + gap_x // 2, gy + gap_y // 2, IVORY, "shield"),
    ]

    # Subtle circuit connectors linking the four modules to center
    for tx, ty, col, _kind in tiles:
        tcx, tcy = tx + tile_w // 2, ty + tile_h // 2
        vdraw.line([(tcx, tcy), (gx, gy)], fill=col + (70,), width=3)

    for tx, ty, col, kind in tiles:
        vdraw.rounded_rectangle(
            (tx, ty, tx + tile_w, ty + tile_h),
            radius=14 * SCALE,
            fill=CELL + (235,),
            outline=col + (105,),
            width=2,
        )
        cx_t = tx + tile_w // 2
        cy_t = ty + tile_h // 2 - 12 * SCALE
        if kind == "hex":
            pts = [
                (cx_t + math.cos(math.radians(a)) * 28 * SCALE, cy_t + math.sin(math.radians(a)) * 28 * SCALE)
                for a in range(-90, 270, 60)
            ]
            vdraw.polygon(pts, outline=IVORY + (220,), width=4)
            vdraw.ellipse((cx_t - 7 * SCALE, cy_t - 7 * SCALE, cx_t + 7 * SCALE, cy_t + 7 * SCALE), fill=VERMILION + (240,))
        elif kind == "layers":
            for i, c in enumerate((IVORY, SKY, VERMILION)):
                ly = cy_t - 16 * SCALE + i * 16 * SCALE
                vdraw.line([(cx_t - 28 * SCALE, ly), (cx_t, ly + 10 * SCALE), (cx_t + 28 * SCALE, ly)], fill=c + (225,), width=4)
        elif kind == "nodes":
            for ox, oy in ((-24, -14), (24, -14), (-24, 14), (24, 14)):
                vdraw.line([(cx_t, cy_t), (cx_t + ox * SCALE, cy_t + oy * SCALE)], fill=SKY + (160,), width=3)
                vdraw.ellipse(
                    (cx_t + (ox - 6) * SCALE, cy_t + (oy - 6) * SCALE, cx_t + (ox + 6) * SCALE, cy_t + (oy + 6) * SCALE),
                    fill=CELL + (255,),
                    outline=IVORY + (210,),
                    width=3,
                )
            vdraw.ellipse((cx_t - 9 * SCALE, cy_t - 9 * SCALE, cx_t + 9 * SCALE, cy_t + 9 * SCALE), fill=VERMILION + (240,))
        else:
            vdraw.rounded_rectangle(
                (cx_t - 26 * SCALE, cy_t - 22 * SCALE, cx_t + 26 * SCALE, cy_t + 22 * SCALE),
                radius=8 * SCALE,
                outline=IVORY + (210,),
                width=4,
            )
            vdraw.line([(cx_t - 12 * SCALE, cy_t), (cx_t - 3 * SCALE, cy_t + 10 * SCALE), (cx_t + 14 * SCALE, cy_t - 10 * SCALE)], fill=SKY + (235,), width=4)

    # Central signed-verification seal ring
    seal_r = 44 * SCALE
    vdraw.ellipse((gx - seal_r, gy - seal_r, gx + seal_r, gy + seal_r), fill=OBSIDIAN + (255,), outline=VERMILION + (185,), width=3)
    vdraw.ellipse((gx - seal_r - 10 * SCALE, gy - seal_r - 10 * SCALE, gx + seal_r + 10 * SCALE, gy + seal_r + 10 * SCALE), outline=IVORY + (42,), width=2)

    card.alpha_composite(vec.resize(CANVAS, Image.Resampling.LANCZOS))

    # Official geometric company mark inside the central verification seal
    mark_seal = mark.resize((58, 58), Image.Resampling.LANCZOS)
    card.alpha_composite(mark_seal, (944 - 29, 326 - 29))

    draw = ImageDraw.Draw(card, "RGBA")
    draw_header_and_footer(
        card,
        draw,
        logo_cropped,
        fonts,
        kicker="OFFICIAL EXTENSIONS  /  SIGNED BINARIES",
        kicker_dot_color=VERMILION,
        footer_left="SIGNED PLUGINS  ·  GOVERNANCE CAPSULES  ·  ZERO-SECRET BOUNDARIES",
        footer_url="decapodlabs.ai/marketplace/",
    )

    # Crisp module tile micro-labels
    tile_labels = [
        (777, 290, "SANDBOX"),
        (957, 290, "MEMORY"),
        (777, 444, "FLEET OPS"),
        (957, 444, "ATTESTATION"),
    ]
    for lx, ly, txt in tile_labels:
        tw = tracked_width(draw, txt, fonts["micro"], tracking=0.9)
        draw_tracked_text(draw, (lx + (154 - tw) / 2, ly), txt, fonts["micro"], SUBTLE + (230,), tracking=0.9)

    left = 76
    draw.text((left, 186), "Official Plugin", font=fonts["headline_lg"], fill=IVORY + (255,))
    draw.text((left, 250), "Marketplace.", font=fonts["headline_lg"], fill=VERMILION + (255,))

    draw.text(
        (left, 336),
        "Signed extensions, governance capsules, and",
        font=fonts["sub"],
        fill=MUTED + (255,),
    )
    draw.text(
        (left, 368),
        "verifiable autonomous engineering tooling.",
        font=fonts["sub"],
        fill=MUTED + (255,),
    )

    draw_pills(
        draw,
        left,
        432,
        [("WASM + RPC", SKY), ("SHA-256 SIGNED", VERMILION), ("RUST", IVORY)],
        fonts,
    )

    save_verified_png(card, COVERS / "marketplace-social.png")


def render_social_cards(update_favicon: bool = False) -> None:
    logo_cropped, mark = load_canonical_brand()
    if update_favicon or not (ASSETS / "favicon.png").is_file():
        mark.resize((128, 128), Image.Resampling.LANCZOS).save(ASSETS / "favicon.png", optimize=True)

    fonts = load_fonts()
    render_universal_card(logo_cropped, mark, fonts)
    render_research_card(logo_cropped, mark, fonts)
    render_clack_card(logo_cropped, mark, fonts)
    render_marketplace_card(logo_cropped, mark, fonts)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skip-bookplates", action="store_true", help="skip founder essay monograph regeneration")
    parser.add_argument("--update-favicon", action="store_true", help="rewrite assets/favicon.png from the company symbol")
    args = parser.parse_args()
    render_social_cards(update_favicon=args.update_favicon)
    if not args.skip_bookplates:
        runpy.run_path(str(ROOT / "scripts" / "render-essay-bookplates.py"), run_name="__main__")


if __name__ == "__main__":
    main()
