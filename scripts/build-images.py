"""Download, crop-free resize and export the selected photography as WebP + JPEG."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import json, io, time, urllib.request, urllib.error

root = Path(__file__).resolve().parent.parent
selection = json.loads((root / "scripts" / "photo-selection.json").read_text(encoding="utf-8"))["photos"]
cache = root / ".candidates" / "pexels"
out_root = root / "public" / "images"
cache.mkdir(parents=True, exist_ok=True)
out_root.mkdir(parents=True, exist_ok=True)

headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}

def download(photo_id: str) -> Path:
    dest = cache / f"{photo_id}.jpg"
    if dest.exists() and dest.stat().st_size > 20000:
        return dest
    url = f"https://images.pexels.com/photos/{photo_id}/pexels-photo-{photo_id}.jpeg?auto=compress&cs=tinysrgb&w=2400"
    last = None
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=60) as response:
                data = response.read()
            if len(data) < 20000:
                raise ValueError(f"small file ({len(data)} bytes)")
            dest.write_bytes(data)
            return dest
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"{photo_id}: {last}")

def save_variants(img: Image.Image, slug: str) -> dict:
    target = out_root / f"{slug}.jpg"
    target.parent.mkdir(parents=True, exist_ok=True)
    width, height = img.size
    sizes = {}
    for max_w, suffix in ((2000, ""), (800, "-800"), (400, "-400")):
        w = min(max_w, width)
        h = round(height * w / width)
        resized = img if w == width else img.resize((w, h), Image.LANCZOS)
        jpg_path = out_root / f"{slug}{suffix}.jpg"
        webp_path = out_root / f"{slug}{suffix}.webp"
        resized.save(jpg_path, "JPEG", quality=82, optimize=True, progressive=True)
        resized.save(webp_path, "WEBP", quality=80, method=6)
        sizes[suffix or "full"] = {"width": w, "height": h}
    return {"width": width, "height": height, "sizes": sizes}

manifest = []
for index, photo in enumerate(selection, start=1):
    source = download(photo["id"])
    with Image.open(source) as raw:
        raw = raw.convert("RGB")
        info = save_variants(raw, photo["slug"])
    manifest.append({
        "slug": photo["slug"],
        "alt": photo["alt"],
        "source": f"https://www.pexels.com/photo/{photo['id']}/",
        "width": info["width"],
        "height": info["height"],
    })
    print(f"[{index:02d}/{len(selection)}] {photo['slug']}  {info['width']}x{info['height']}")

(out_root / "manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")

# Social sharing image: 1200x630 crop from the hero.
hero = Image.open(cache / f"{selection[0]['id']}.jpg").convert("RGB")
ratio = 1200 / 630
w, h = hero.size
if w / h > ratio:
    new_w = int(h * ratio)
    hero = hero.crop(((w - new_w) // 2, 0, (w + new_w) // 2, h))
else:
    new_h = int(w / ratio)
    hero = hero.crop((0, (h - new_h) // 2, w, (h + new_h) // 2))
hero = hero.resize((1200, 630), Image.LANCZOS)
hero.save(out_root / "og-maison-elysee.jpg", "JPEG", quality=86, optimize=True)
hero.save(out_root / "og-maison-elysee.webp", "WEBP", quality=84, method=6)

# A quiet fallback tile in the brand palette, used if an image ever fails.
fallback = Image.new("RGB", (1600, 1000), "#172D27")
draw = ImageDraw.Draw(fallback)
try:
    font_big = ImageFont.truetype("C:/Windows/Fonts/georgia.ttf", 74)
    font_small = ImageFont.truetype("C:/Windows/Fonts/arial.ttf", 22)
except Exception:
    font_big = ImageFont.load_default()
    font_small = ImageFont.load_default()
draw.text((90, 780), "MAISON ÉLYSÉE", fill="#F5F1E8", font=font_big)
draw.text((94, 890), "A N   E X P E R I E N C E   B E Y O N D   E X P E C T A T I O N S", fill="#B79A68", font=font_small)
draw.line((90, 860, 460, 860), fill="#B79A68", width=2)
fallback.save(out_root / "fallback.jpg", "JPEG", quality=82, optimize=True)

# Credits file for the repository.
credits = ["# Photography credits", "", "Photography sourced from Pexels under the Pexels licence. No attribution is required, but we are glad to credit it here.", ""]
for photo in selection:
    credits.append(f"- [{photo['slug']}](https://www.pexels.com/photo/{photo['id']}/) — {photo['alt']}")
(out_root / "CREDITS.md").write_text("\n".join(credits) + "\n", encoding="utf-8")

print(f"Done: {len(manifest)} photographs, manifest + OG image + fallback written.")
