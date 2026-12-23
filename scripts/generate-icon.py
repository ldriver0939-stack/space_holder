#!/usr/bin/env python3
"""Generates the application icon source PNG.

Run from the repository root:

    python3 scripts/generate-icon.py

The 1024x1024 output is then expanded into every platform format with:

    npx tauri icon apps/desktop/src-tauri/icons/source.png
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

SIZE = 1024
SS = 4  # supersampling factor
CANVAS = SIZE * SS
OUTPUT = Path(__file__).resolve().parent.parent / "apps/desktop/src-tauri/icons/source.png"

BACKGROUND_TOP = (18, 27, 46)
BACKGROUND_BOTTOM = (7, 11, 22)

SEGMENTS = [
    (-58, 34, (34, 211, 238)),    # cyan
    (40, 132, (56, 130, 246)),    # blue
    (138, 210, (139, 92, 246)),   # violet
    (216, 292, (71, 85, 105)),    # slate (the not-yet-explored remainder)
]


def rounded_background() -> Image.Image:
    image = Image.new("RGB", (CANVAS, CANVAS), BACKGROUND_BOTTOM)
    gradient = Image.new("RGB", (CANVAS, CANVAS))
    draw = ImageDraw.Draw(gradient)
    for y in range(CANVAS):
        t = y / (CANVAS - 1)
        colour = tuple(
            round(BACKGROUND_TOP[i] + (BACKGROUND_BOTTOM[i] - BACKGROUND_TOP[i]) * t)
            for i in range(3)
        )
        draw.line([(0, y), (CANVAS, y)], fill=colour)

    mask = Image.new("L", (CANVAS, CANVAS), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, CANVAS - 1, CANVAS - 1], radius=int(CANVAS * 0.22), fill=255
    )
    image.paste(gradient, (0, 0), mask)
    return image


def ring_mask() -> Image.Image:
    mask = Image.new("L", (CANVAS, CANVAS), 0)
    draw = ImageDraw.Draw(mask)
    centre = CANVAS / 2
    outer = CANVAS * 0.345
    inner = CANVAS * 0.185
    draw.ellipse(
        [centre - outer, centre - outer, centre + outer, centre + outer], fill=255
    )
    draw.ellipse(
        [centre - inner, centre - inner, centre + inner, centre + inner], fill=0
    )
    return mask


def segment_mask(start: float, end: float) -> Image.Image:
    mask = Image.new("L", (CANVAS, CANVAS), 0)
    draw = ImageDraw.Draw(mask)
    centre = CANVAS / 2
    radius = CANVAS * 0.35
    draw.pieslice(
        [centre - radius, centre - radius, centre + radius, centre + radius],
        start=start,
        end=end,
        fill=255,
    )
    return mask


def draw_ring(image: Image.Image) -> Image.Image:
    ring = ring_mask()
    for start, end, colour in SEGMENTS:
        layer = Image.new("RGB", (CANVAS, CANVAS), colour)
        mask = Image.new("L", (CANVAS, CANVAS), 0)
        mask.paste(segment_mask(start, end), (0, 0), ring)
        image.paste(layer, (0, 0), mask)

    # Centre marker: the hole in the middle of the storage ring.
    draw = ImageDraw.Draw(image)
    centre = CANVAS / 2
    dot = CANVAS * 0.045
    draw.ellipse(
        [centre - dot, centre - dot, centre + dot, centre + dot],
        fill=(226, 232, 240),
    )
    return image


def main() -> None:
    image = draw_ring(rounded_background())
    image = image.resize((SIZE, SIZE), Image.LANCZOS)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    image.save(OUTPUT)
    print(f"wrote {OUTPUT} ({SIZE}x{SIZE})")


if __name__ == "__main__":
    main()
