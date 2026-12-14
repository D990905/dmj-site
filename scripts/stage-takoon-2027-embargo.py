"""Publish only irreversibly blurred derivatives of the embargoed launch photos."""
from pathlib import Path
from PIL import Image, ImageFilter
import sys

stage = Path(sys.argv[1])
folder = Path("assets/images/products/takoon/2027-launch")
target = stage / folder
assert not (stage / "takoon-2027-boards.html").exists()
assert not target.exists(), "Embargo is unsafe: source photos entered the public stage"
target.mkdir(parents=True)
sources = sorted(folder.glob("*.webp"))
assert len(sources) == 10, "Unexpected embargoed asset count"
for original in sources:
    with Image.open(original) as photo:
        # Collapse to a tiny color field before blurring; no recoverable logos or contours.
        field = photo.convert("RGB").resize((3, 3), Image.Resampling.BOX)
        blurred = field.resize((192, 192), Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(36))
        blurred.save(target / original.name, format="WEBP", quality=70)
assert len(list(target.iterdir())) == 10
assert "takoon-2027-boards.html" not in (stage / "takoon.html").read_text()
