#!/usr/bin/env python3
"""Render unified obsidian frontier-lab Open Graph monographs for founder essays.

Loads verified canonical brand artwork (`assets/logo-b.png` and
`assets/decapod-labs-mark.png`) and produces deterministic 1200x630 PNG covers:
  - assets/tbop-social.png         (/tbop.html)
  - assets/tecr-social.png         (/tecr.html)
  - assets/covers/ltaw-social.png  (/ltaw/)
  - assets/covers/tiai-social.png  (/tiai.html)
  - assets/covers/trwa-social.png  (/trwa.html)
  - assets/covers/teea-social.png  (/teea.html)
"""
from __future__ import annotations

import hashlib
import json
import math
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
COVERS = ASSETS / "covers"
FONTS = ASSETS / "fonts"

CANVAS = (1200, 630)
SCALE = 2

EXPECTED_LOGO_B_SHA256 = "59ffd1daee89d8270555c06643f3856a895a184ef1f11f14cc3adce95464e640"
EXPECTED_MARK_SHA256 = "d0616553a8fdb6c17841dc3827c62851638f84fab6530f825f94a74b06fc4706"

OBSIDIAN = (7, 10, 16)
PANEL = (12, 17, 26)
CELL = (9, 13, 21)
IVORY = (248, 246, 239)
VERMILION = (255, 90, 54)
EMBER = (229, 72, 38)
SKY = (125, 211, 252)
MUTED = (198, 206, 218)
SUBTLE = (164, 174, 190)


@dataclass(frozen=True)
class EssaySpec:
    output: Path
    date_label: str
    kicker: str
    title_ivory: str
    title_accent: str
    subtitle_lines: tuple[str, ...]
    url: str
    motif: str
    accent: tuple[int, int, int] = VERMILION


ESSAYS: tuple[EssaySpec, ...] = (
    EssaySpec(
        output=ASSETS / "tbop-social.png",
        date_label="NOV 29, 2026",
        kicker="EPISTEMIC CUSTODY",
        title_ivory="The Burden of",
        title_accent="Proof.",
        subtitle_lines=(
            "An agent can finish coding without finishing the job.",
            "Intent, obligations, and proof must travel with the work.",
        ),
        url="decapodlabs.ai/tbop.html",
        motif="strata",
    ),
    EssaySpec(
        output=ASSETS / "tecr-social.png",
        date_label="NOV 19, 2026",
        kicker="PERSISTENT INTENT",
        title_ivory="The End of",
        title_accent="Continuous Rework.",
        subtitle_lines=(
            "Translating human intent into verifiable engineering",
            "outcomes belongs to the agentic system across sessions.",
        ),
        url="decapodlabs.ai/tecr.html",
        motif="convergence",
    ),
    EssaySpec(
        output=COVERS / "ltaw-social.png",
        date_label="DEC 20, 2026",
        kicker="DECAPOD LABS THESIS",
        title_ivory="Let the Agent",
        title_accent="Work.",
        subtitle_lines=(
            "How much orchestration software we can remove as",
            "autonomous agents become capable of governed execution.",
        ),
        url="decapodlabs.ai/ltaw/",
        motif="horizon",
    ),
    EssaySpec(
        output=COVERS / "tiai-social.png",
        date_label="DEC 16, 2026",
        kicker="FLEET COHERENCE",
        title_ivory="Layer 3: Infrastructure of",
        title_accent="Accountable Intelligence.",
        subtitle_lines=(
            "A hundred agents can work on one application. You still",
            "have one system to ship with coherent intent and proof.",
        ),
        url="decapodlabs.ai/tiai.html",
        motif="layer3",
    ),
    EssaySpec(
        output=COVERS / "trwa-social.png",
        date_label="DEC 01, 2026",
        kicker="BOUNDED AUTONOMY",
        title_ivory="The Right to",
        title_accent="Walk Away.",
        subtitle_lines=(
            "Why autonomous engineering must not depend on constant",
            "human supervision once intent and gates are established.",
        ),
        url="decapodlabs.ai/trwa.html",
        motif="trajectory",
    ),
    EssaySpec(
        output=COVERS / "teea-social.png",
        date_label="NOV 30, 2026",
        kicker="ENGINEERING ECONOMICS",
        title_ivory="The Economics of",
        title_accent="Engineering Attention.",
        subtitle_lines=(
            "Measuring autonomous engineering by verified outcomes",
            "delivered relative to the human attention required.",
        ),
        url="decapodlabs.ai/teea.html",
        motif="equilibrium",
    ),
)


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
    raise SystemExit(f"Required font missing; checked: {[str(c) for c in candidates]}")


def load_fonts() -> dict[str, ImageFont.FreeTypeFont]:
    heavy = [
        FONTS / "Lato-Heavy.ttf",
        Path("/usr/share/fonts/truetype/lato/Lato-Heavy.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf"),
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
        "title_lg": resolve_font(heavy, 54),
        "title_md": resolve_font(heavy, 48),
        "sub": resolve_font(reg, 23),
        "kicker": resolve_font(mono, 14),
        "meta": resolve_font(mono, 13),
        "url": resolve_font(heavy, 20),
    }


def load_official_brand() -> tuple[Image.Image, Image.Image]:
    logo_path = verify_brand_asset("assets/logo-b.png", EXPECTED_LOGO_B_SHA256)
    mark_path = verify_brand_asset("assets/decapod-labs-mark.png", EXPECTED_MARK_SHA256)

    raw_logo = Image.open(logo_path).convert("RGBA")
    bbox = raw_logo.getchannel("A").getbbox()
    assert bbox is not None, "Official logo-b.png has no opaque pixels"
    logo_cropped = raw_logo.crop(bbox)
    logo_w = 210
    logo_h = round(logo_cropped.height * logo_w / logo_cropped.width)
    wordmark = logo_cropped.resize((logo_w, logo_h), Image.Resampling.LANCZOS)

    mark = Image.open(mark_path).convert("RGBA")
    assert mark.size == (1024, 1024)
    return wordmark, mark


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


def draw_essay_motif(vdraw: ImageDraw.ImageDraw, motif: str) -> None:
    """Draw a subtle, bespoke 2x supersampled architectural geometry diagram in the right column."""
    cx, cy = 994 * SCALE, 332 * SCALE
    # Outer calibrated compass ring framing every essay motif
    for r, a in ((132, 26), (98, 38)):
        rs = r * SCALE
        vdraw.ellipse((cx - rs, cy - rs, cx + rs, cy + rs), outline=IVORY + (a,), width=2)

    if motif == "strata":
        # Stacked proof planes linked by vertical custody spine
        vdraw.line([(cx, cy - 96 * SCALE), (cx, cy + 96 * SCALE)], fill=VERMILION + (145,), width=3)
        for idx, (rw, col) in enumerate(((108, IVORY), (88, SKY), (68, VERMILION))):
            y = cy + (-44 + idx * 44) * SCALE
            pts = [
                (cx, y - 22 * SCALE),
                (cx + rw * SCALE, y),
                (cx, y + 22 * SCALE),
                (cx - rw * SCALE, y),
            ]
            vdraw.polygon(pts, fill=CELL + (180,), outline=col + (185,), width=3)
        vdraw.ellipse((cx - 8 * SCALE, cy - 8 * SCALE, cx + 8 * SCALE, cy + 8 * SCALE), fill=VERMILION + (245,))
    elif motif == "convergence":
        # Convergent orbital tracks locking into a single invariant center
        for deg in range(0, 360, 45):
            rad = math.radians(deg)
            p0 = (cx + math.cos(rad) * 124 * SCALE, cy + math.sin(rad) * 124 * SCALE)
            p1 = (cx + math.cos(rad) * 34 * SCALE, cy + math.sin(rad) * 34 * SCALE)
            col = SKY if deg % 90 == 0 else IVORY
            vdraw.line([p0, p1], fill=col + (95,), width=2)
            vdraw.ellipse((p0[0] - 5 * SCALE, p0[1] - 5 * SCALE, p0[0] + 5 * SCALE, p0[1] + 5 * SCALE), fill=col + (190,))
        vdraw.ellipse((cx - 34 * SCALE, cy - 34 * SCALE, cx + 34 * SCALE, cy + 34 * SCALE), fill=CELL + (235,), outline=VERMILION + (210,), width=3)
        vdraw.ellipse((cx - 9 * SCALE, cy - 9 * SCALE, cx + 9 * SCALE, cy + 9 * SCALE), fill=SKY + (235,))
    elif motif == "horizon":
        # Concentric delegation arcs opening cleanly outward
        for r, start, end, col in (
            (54, -145, 35, VERMILION),
            (86, -125, 55, SKY),
            (116, -105, 75, IVORY),
        ):
            rs = r * SCALE
            vdraw.arc((cx - rs, cy - rs, cx + rs, cy + rs), start=start, end=end, fill=col + (195,), width=4)
        vdraw.line([(cx - 118 * SCALE, cy), (cx + 118 * SCALE, cy)], fill=IVORY + (42,), width=2)
        vdraw.ellipse((cx - 10 * SCALE, cy - 10 * SCALE, cx + 10 * SCALE, cy + 10 * SCALE), fill=VERMILION + (235,))
    elif motif == "layer3":
        # Three sovereign architectural tiers with Layer 3 highlighted in vermilion
        for idx, (col, alpha) in enumerate(((IVORY, 85), (SKY, 130), (VERMILION, 230))):
            y0 = cy + (54 - idx * 54) * SCALE - 18 * SCALE
            y1 = y0 + 34 * SCALE
            w_half = (92 - idx * 8) * SCALE
            vdraw.rounded_rectangle(
                (cx - w_half, y0, cx + w_half, y1),
                radius=9 * SCALE,
                fill=CELL + (230,),
                outline=col + (alpha,),
                width=3,
            )
            vdraw.ellipse((cx - w_half + 18 * SCALE, (y0 + y1) // 2 - 5 * SCALE, cx - w_half + 28 * SCALE, (y0 + y1) // 2 + 5 * SCALE), fill=col + (225,))
    elif motif == "trajectory":
        # Bounded autonomous trajectory vector passing through verification gates
        pts = [
            (cx - 104 * SCALE, cy + 68 * SCALE),
            (cx - 44 * SCALE, cy + 20 * SCALE),
            (cx + 22 * SCALE, cy - 16 * SCALE),
            (cx + 102 * SCALE, cy - 72 * SCALE),
        ]
        vdraw.line(pts, fill=SKY + (210,), width=4)
        for idx, (px, py) in enumerate(pts):
            col = VERMILION if idx in (1, 3) else IVORY
            vdraw.line([(px, py - 24 * SCALE), (px, py + 24 * SCALE)], fill=col + (115,), width=2)
            vdraw.ellipse((px - 7 * SCALE, py - 7 * SCALE, px + 7 * SCALE, py + 7 * SCALE), fill=col + (240,))
    else:
        # Equilibrium orthogonal ratio grid (verified outcomes vs human attention)
        vdraw.line([(cx - 100 * SCALE, cy + 72 * SCALE), (cx + 100 * SCALE, cy + 72 * SCALE)], fill=IVORY + (120,), width=2)
        vdraw.line([(cx - 100 * SCALE, cy + 72 * SCALE), (cx - 100 * SCALE, cy - 86 * SCALE)], fill=IVORY + (120,), width=2)
        curve = []
        for step in range(21):
            t = step / 20.0
            x = cx - 96 * SCALE + t * 190 * SCALE
            y = cy + 68 * SCALE - (1.0 - math.exp(-3.1 * t)) * 144 * SCALE
            curve.append((x, y))
        vdraw.line(curve, fill=VERMILION + (225,), width=4)
        for idx in (5, 12, 20):
            px, py = curve[idx]
            vdraw.ellipse((px - 6 * SCALE, py - 6 * SCALE, px + 6 * SCALE, py + 6 * SCALE), fill=SKY + (240,))


def render_essay(
    spec: EssaySpec,
    wordmark: Image.Image,
    mark: Image.Image,
    fonts: dict[str, ImageFont.FreeTypeFont],
) -> None:
    w, h = CANVAS
    card = Image.new("RGBA", (w, h), OBSIDIAN + (255,))

    # Restrained ambient obsidian glow matching gate-social.png and social-preview.png
    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    gdraw.ellipse((740, 20, 1260, 560), fill=(SKY[0], SKY[1], SKY[2], 24))
    gdraw.ellipse((780, 140, 1200, 560), fill=(EMBER[0], EMBER[1], EMBER[2], 24))
    gdraw.ellipse((-80, 340, 480, 760), fill=(EMBER[0], EMBER[1], EMBER[2], 18))
    glow = glow.filter(ImageFilter.GaussianBlur(72))
    card.alpha_composite(glow)

    # 2x supersampled architectural frame, coordinate grid, and bespoke essay motif
    vec = Image.new("RGBA", (w * SCALE, h * SCALE), (0, 0, 0, 0))
    vdraw = ImageDraw.Draw(vec, "RGBA")
    vw, vh = w * SCALE, h * SCALE
    pad = 26 * SCALE

    vdraw.rounded_rectangle(
        (pad, pad, vw - pad, vh - pad),
        radius=20 * SCALE,
        fill=PANEL + (210,),
        outline=IVORY + (34,),
        width=2,
    )

    grid_step = 48 * SCALE
    gx0, gy0 = pad + 20 * SCALE, pad + 20 * SCALE
    gx1, gy1 = vw - pad - 20 * SCALE, vh - pad - 20 * SCALE
    for x in range(gx0, gx1, grid_step):
        vdraw.line([(x, gy0), (x, gy1)], fill=IVORY + (8,), width=1)
    for y in range(gy0, gy1, grid_step):
        vdraw.line([(gx0, y), (gx1, y)], fill=IVORY + (8,), width=1)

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

    left_s, right_s = 76 * SCALE, (w - 76) * SCALE
    vdraw.line([(left_s, 138 * SCALE), (right_s, 138 * SCALE)], fill=IVORY + (26,), width=2)
    vdraw.line([(left_s, 518 * SCALE), (right_s, 518 * SCALE)], fill=IVORY + (28,), width=2)

    # Top-right company mark reticle
    mx, my = 1094 * SCALE, 92 * SCALE
    vdraw.ellipse((mx - 30 * SCALE, my - 30 * SCALE, mx + 30 * SCALE, my + 30 * SCALE), outline=IVORY + (42,), width=2)

    # Bespoke essay geometric motif in right quadrant
    draw_essay_motif(vdraw, spec.motif)

    card.alpha_composite(vec.resize(CANVAS, Image.Resampling.LANCZOS))

    # Composite official wordmark top-left and official company mark top-right
    left = 76
    card.alpha_composite(wordmark, (left, 67))
    mark_small = mark.resize((44, 44), Image.Resampling.LANCZOS)
    card.alpha_composite(mark_small, (1094 - 22, 92 - 22))

    draw = ImageDraw.Draw(card, "RGBA")

    # Vertical rule + FOUNDER ESSAY / DATE header
    sep_x = left + wordmark.width + 24
    draw.line([(sep_x, 75), (sep_x, 111)], fill=IVORY + (38,), width=1)
    draw.ellipse((sep_x + 18, 89, sep_x + 26, 97), fill=VERMILION + (255,))
    draw_tracked_text(
        draw,
        (sep_x + 38, 85),
        f"FOUNDER ESSAY  /  {spec.date_label}",
        fonts["kicker"],
        SUBTLE + (255,),
        tracking=1.3,
    )

    # Essay category kicker
    draw.line([(left, 188), (left + 32, 188)], fill=SKY + (210,), width=2)
    draw_tracked_text(
        draw,
        (left + 44, 180),
        spec.kicker,
        fonts["kicker"],
        SKY + (245,),
        tracking=1.5,
    )

    # Select title font size so widest line fits safely inside x=76..828
    title_font = fonts["title_lg"]
    max_title_w = max(
        draw.textlength(spec.title_ivory, font=title_font),
        draw.textlength(spec.title_accent, font=title_font),
    )
    if max_title_w > 744:
        title_font = fonts["title_md"]
        max_title_w = max(
            draw.textlength(spec.title_ivory, font=title_font),
            draw.textlength(spec.title_accent, font=title_font),
        )
    assert max_title_w <= 752, f"Title exceeds safe column width ({max_title_w}px): {spec.output.name}"

    line_step = 66 if title_font == fonts["title_lg"] else 60
    draw.text((left, 224), spec.title_ivory, font=title_font, fill=IVORY + (255,))
    draw.text((left, 224 + line_step), spec.title_accent, font=title_font, fill=spec.accent + (255,))

    # Thesis subtitle
    sub_y = 224 + line_step * 2 + 24
    for idx, line in enumerate(spec.subtitle_lines):
        assert draw.textlength(line, font=fonts["sub"]) <= 748, f"Subtitle too wide: {line}"
        draw.text((left, sub_y + idx * 33), line, font=fonts["sub"], fill=MUTED + (255,))

    # Footer: Author left, clean URL right
    draw_tracked_text(
        draw,
        (left, 542),
        "ALEX H. RABER  ·  FOUNDER MONOGRAPH",
        fonts["meta"],
        MUTED + (245,),
        tracking=1.1,
    )
    url_w = draw.textlength(spec.url, font=fonts["url"])
    draw.text((w - left - url_w, 537), spec.url, font=fonts["url"], fill=IVORY + (255,))

    spec.output.parent.mkdir(parents=True, exist_ok=True)
    card.convert("RGB").save(spec.output, format="PNG", optimize=True)
    with Image.open(spec.output) as im:
        assert im.format == "PNG" and im.size == CANVAS
    assert spec.output.stat().st_size > 12_000
    print(f"Rendered obsidian monograph preview: {spec.output.relative_to(ROOT)} ({spec.output.stat().st_size} bytes)")


def main() -> None:
    wordmark, mark = load_official_brand()
    fonts = load_fonts()
    for spec in ESSAYS:
        render_essay(spec, wordmark, mark, fonts)


if __name__ == "__main__":
    main()
