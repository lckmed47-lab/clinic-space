# Builds Android launcher icons and splash screens from public/logo.png (run: python scripts/make-icons.py)
import glob
from PIL import Image
BG = (247, 250, 249, 255)
logo = Image.open('public/logo.png').convert('RGBA')
def tile(size, share, path, bg=BG):
    base = Image.new('RGBA', (size, size), bg)
    l = int(size * share); im = logo.resize((l, l), Image.LANCZOS)
    base.alpha_composite(im, ((size - l) // 2, (size - l) // 2))
    base.convert('RGB' if bg[3] == 255 else 'RGBA').save(path)
RES = 'android/app/src/main/res'
for d, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    tile(px, .84, f'{RES}/mipmap-{d}/ic_launcher.png')
    tile(px, .84, f'{RES}/mipmap-{d}/ic_launcher_round.png')
    fg = px * 108 // 48
    tile(fg, .55, f'{RES}/mipmap-{d}/ic_launcher_foreground.png', (0, 0, 0, 0))
for f in glob.glob(f'{RES}/**/splash.png', recursive=True):
    w, h = Image.open(f).size
    base = Image.new('RGB', (w, h), BG[:3]); m = int(min(w, h) * .45)
    im = logo.resize((m, m), Image.LANCZOS); base.paste(im, ((w - m) // 2, (h - m) // 2), im); base.save(f)
print('android icons and splash rebuilt')
