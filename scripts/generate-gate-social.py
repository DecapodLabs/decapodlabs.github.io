#!/usr/bin/env python3
"""Render the official-brand 1200x630 Open Graph preview card for /gate/."""
from __future__ import annotations

import hashlib
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
FONTS = ASSETS / "fonts"
EXPECTED_LOGO_B_SHA256 = "59ffd1daee89d8270555c06643f3856a895a184ef1f11f14cc3adce95464e640"

OBSIDIAN = (9, 12, 18)
PANEL = (14, 19, 28)
IVORY = (248, 246, 239)
VERMILION = (255, 90, 54)
SKY = (125, 211, 252)
MUTED = (196, 203, 214)
SUBTLE = (140, 150, 166)


def resolve_font(candidates: list[Path], size: int) -> ImageFont.FreeTypeFont:
    for p in candidates:
        if p.is_file():
            return ImageFont.truetype(str(p), size)
    raise SystemExit(f"Missing font candidates: {candidates}")


def main() -> None:
    logo_path = ASSETS / "logo-b.png"
    actual = hashlib.sha256(logo_path.read_bytes()).hexdigest()
    if actual != EXPECTED_LOGO_B_SHA256:
        raise SystemExit(f"Official logo-b.png SHA-256 mismatch: {actual}")

    raw_logo = Image.open(logo_path).convert("RGBA")
    bbox = raw_logo.getchannel("A").getbbox()
    assert bbox is not None
    logo = raw_logo.crop(bbox)
    logo_w = 224
    logo_h = round(logo.height * logo_w / logo.width)
    logo = logo.resize((logo_w, logo_h), Image.Resampling.LANCZOS)

    heavy = [
        FONTS / "Lato-Heavy.ttf",
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf"),
    ]
    reg = [
        FONTS / "Lato-Regular.ttf",
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial.ttf"),
    ]
    mono = [
        Path("/System/Library/Fonts/SFNSMono.ttf"),
        Path("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"),
        FONTS / "Lato-Medium.ttf",
    ]

    f_title = resolve_font(heavy, 52)
    f_sub = resolve_font(reg, 23)
    f_metric = resolve_font(heavy, 32)
    f_label = resolve_font(mono, 14)
    f_kicker = resolve_font(mono, 15)
    f_url = resolve_font(heavy, 20)

    w, h = 1200, 630
    card = Image.new("RGBA", (w, h), OBSIDIAN + (255,))

    glow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow)
    gdraw.ellipse((780, -60, 1260, 420), fill=(56, 189, 248, 28))
    gdraw.ellipse((60, 320, 560, 760), fill=(255, 90, 54, 22))
    glow = glow.filter(ImageFilter.GaussianBlur(72))
    card.alpha_composite(glow)

    draw = ImageDraw.Draw(card, "RGBA")
    pad = 28
    draw.rounded_rectangle(
        (pad, pad, w - pad, h - pad),
        radius=20,
        fill=PANEL + (212,),
        outline=(248, 246, 239, 34),
        width=1,
    )

    left = 80
    card.alpha_composite(logo, (left, 68))
    draw.text((left + logo_w + 26, 86), "FOUNDER RESEARCH ESSAY  /  DEC 24, 2026", font=f_kicker, fill=SUBTLE + (255,))
    draw.line([(left, 140), (w - 80, 140)], fill=(248, 246, 239, 24), width=1)

    draw.text((left, 168), "GATE: Governance Across", font=f_title, fill=IVORY + (255,))
    draw.text((left, 228), "Transient Execution", font=f_title, fill=VERMILION + (255,))
    draw.text(
        (left, 304),
        "Evaluated on open-source Omnigent 0.27.0 + Decapod 0.199.0 + Memoria",
        font=f_sub,
        fill=MUTED + (255,),
    )

    # Four measured outcome cells leading with the verified scope.
    metrics = [
        ("2 / 2", "NATIVE HARNESSES", SKY),
        ("0", "INTEGRATION CODE", IVORY),
        ("0", "MAIN-BRANCH EDITS", IVORY),
        ("201 / 201", "MEMORIA CHECKS", VERMILION),
    ]
    box_y = 368
    box_h = 112
    box_w = 246
    gap = 18
    for idx, (val, lbl, col) in enumerate(metrics):
        bx = left + idx * (box_w + gap)
        draw.rounded_rectangle(
            (bx, box_y, bx + box_w, box_y + box_h),
            radius=12,
            fill=(10, 14, 22, 230),
            outline=(248, 246, 239, 30),
            width=1,
        )
        draw.text((bx + 20, box_y + 20), val, font=f_metric, fill=col + (255,))
        draw.text((bx + 20, box_y + 72), lbl, font=f_label, fill=SUBTLE + (255,))

    draw.line([(left, 514), (w - 80, 514)], fill=(248, 246, 239, 26), width=1)
    draw.text((left, 536), "ALEX H. RABER  ·  INDEPENDENT COMPOSITION EVIDENCE", font=f_label, fill=MUTED + (255,))
    url_txt = "decapodlabs.ai/gate/"
    uw = draw.textlength(url_txt, font=f_url)
    draw.text((w - 80 - uw, 532), url_txt, font=f_url, fill=IVORY + (255,))

    out = ROOT / "gate" / "gate-social.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    card.convert("RGB").save(out, optimize=True)
    with Image.open(out) as check:
        assert check.size == (1200, 630) and check.format == "PNG"
    print(f"Rendered {out} ({out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
