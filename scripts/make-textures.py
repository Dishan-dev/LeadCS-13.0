"""Bakes the site's surface textures from the intro's stone (public/assets/tomb).

    python3 scripts/make-textures.py      (needs numpy and Pillow)

The intro lights its stone in 3D. The other pages can't afford that, so the light is baked in here:
each wall is its colour map shaded by its normal map under one low, raking lamp from the top left.
All tiles repeat seamlessly, except the torn edges, which repeat only sideways.
"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / 'public/assets'
OUT = ROOT / 'textures'
OUT.mkdir(exist_ok=True)
rng = np.random.default_rng(13)


def load(name, size=1024):
    return np.asarray(Image.open(ROOT / 'tomb' / name).convert('RGB').resize((size, size), Image.LANCZOS), float) / 255


def save(a, name, quality=74):
    a = (np.clip(a, 0, 1) * 255).round().astype('uint8')
    Image.fromarray(a).save(OUT / name, quality=quality, method=6)
    print(name, a.shape, (OUT / name).stat().st_size // 1024, 'KB')


def noise(h, w, sy, sx):
    """Seamless blurred noise, 0 mean and unit deviation. sy / sx = blur in px."""
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    g = np.exp(-2 * np.pi**2 * ((fy * sy) ** 2 + (fx * sx) ** 2))
    n = np.fft.ifft2(np.fft.fft2(rng.standard_normal((h, w))) * g).real
    return (n - n.mean()) / n.std()


def rgb(hex_):
    return np.array([int(hex_[i:i + 2], 16) for i in (1, 3, 5)]) / 255


def shade(normal_map, light=(-0.62, 0.62, 0.48)):
    n = load(normal_map) * 2 - 1
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    l = np.array(light) / np.linalg.norm(light)
    s = (n * l).sum(2)
    return (s - s.mean()) / s.std()


def wall(diff, nor, base, relief, colour, name):
    d = load(diff)
    lum = d.mean(2)
    lum = (lum - lum.mean()) / lum.std()
    tint = d / d.mean((0, 1)) - d.mean(2, keepdims=True) / d.mean()  # the stone's own hue shifts
    k = 1 + relief * np.clip(shade(nor), -3.2, 3.2) + colour * np.clip(lum, -3, 3)
    save(rgb(base) * k[..., None] * (1 + 0.12 * tint), name)


wall('old_sandstone_02_diff.webp', 'old_sandstone_02_nor.webp', '#eadcc0', 0.034, 0.024, 'wall-light.webp')
wall('old_sandstone_02_diff.webp', 'old_sandstone_02_nor.webp', '#bfa983', 0.085, 0.06, 'stone-frame.webp')
wall('sandstone_blocks_08_diff.webp', 'sandstone_blocks_08_nor.webp', '#2a1b11', 0.15, 0.15, 'wall-dark.webp')

# Papyrus: two crossed layers of pressed reed strips.
S = 768
strips_v = noise(S, S, 260, 1.3) * 0.7 + noise(S, S, 300, 5) * 0.3
strips_h = noise(S, S, 1.2, 220) * 0.5 + noise(S, S, 8, 300) * 0.5
blotch = noise(S, S, 70, 70)
p = 1 + 0.022 * strips_v + 0.022 * strips_h + 0.014 * blotch + 0.008 * noise(S, S, 0.6, 0.6)
sheet = rgb('#f1e4c8') * p[..., None]
sheet[..., 2] *= 1 - 0.02 * np.clip(blotch, 0, 3)
save(sheet, 'papyrus.webp')

# Gold leaf: small crumpled facets with worn patches.
S = 512
crumple = noise(S, S, 5, 5) + 0.7 * noise(S, S, 14, 14)
gy, gx = np.gradient(crumple)
glint = (gx + gy) / (gx + gy).std()
wear = noise(S, S, 26, 26)
t = np.clip(0.52 + 0.17 * glint + 0.10 * wear, 0, 1)[..., None]
lo, mid, hi = rgb('#a8691c'), rgb('#e8b243'), rgb('#fff0c0')
gold = np.where(t < 0.5, lo + (mid - lo) * t * 2, mid + (hi - mid) * (t - 0.5) * 2)
save(gold, 'gold-leaf.webp', 70)

# Painted block border, as on tomb walls: coloured blocks between white and black bars, worn to plaster.
H, W = 72, 1024
band = np.ones((H, W, 3)) * rgb('#e9d9b4')
colours = ['#9f3a22', '#e0a437', '#1f5468', '#d8c08c']
bw = W // 16
for i in range(16):
    x = i * bw
    band[14:58, x + 9:x + bw] = rgb(colours[i % 4])
    band[14:58, x + 3:x + 6] = rgb('#241710')
for y0, y1, c in ((5, 9, '#241710'), (63, 67, '#241710')):
    band[y0:y1] = rgb(c)
worn = noise(H, W, 2.2, 2.6) + 0.8 * noise(H, W, 9, 12)
hole = np.clip((worn - 1.45) * 2.2, 0, 1)[..., None] * 0.85
stone = load('old_sandstone_02_diff.webp')[:H] / 0.42
band = band * (1 - hole) + rgb('#dcc79c') * hole
band *= 1 + 0.045 * noise(H, W, 1, 1)[..., None] + 0.05 * noise(H, W, 14, 20)[..., None]
band *= 0.84
save(band, 'frieze.webp', 80)

# Torn edges, as masks for the top and bottom of a sheet.
W, H = 1024, 30
edge = 13 + 4.2 * noise(1, W, 0, 26)[0] + 2.6 * noise(1, W, 0, 5)[0] + 1.1 * noise(1, W, 0, 1)[0]
edge = np.clip(edge, 1, H - 3)
a = np.clip(np.arange(H)[:, None] - edge[None, :] + 0.5, 0, 1)
for name, m in (('torn-top.webp', a), ('torn-bottom.webp', np.roll(a[::-1], 377, axis=1))):
    im = np.zeros((H, W, 4), 'uint8')
    im[..., 3] = (m * 255).astype('uint8')
    Image.fromarray(im).save(OUT / name, lossless=True, method=6)
    print(name, (OUT / name).stat().st_size, 'B')
