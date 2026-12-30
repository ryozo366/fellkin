# python tests/harness/story_sheet.py <glob> <cols> → compare/dev/story_sheet.png
import sys, glob; from PIL import Image
f = sorted(glob.glob('compare/dev/' + sys.argv[1])); c = int(sys.argv[2]); w, h = (1920 // c, 1080 // c); f or sys.exit('no frames'); r = (len(f) + c - 1) // c; S = Image.new('RGB', (w * c, h * r))
for i, p in enumerate(f): S.paste(Image.open(p).convert('RGB').resize((w, h), Image.LANCZOS), ((i % c) * w, (i // c) * h))
S.save('compare/dev/story_sheet.png'); print(len(f), S.size)
