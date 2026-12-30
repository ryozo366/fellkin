# python tests/play/sheet.py out.jpg cols a.png b.png … : contact sheet
import sys; from PIL import Image
out, cols, names = sys.argv[1], int(sys.argv[2]), sys.argv[3:]; ims = [Image.open(n).convert('RGB') for n in names]; w = 1920 // cols; h = int(w * ims[0].height / ims[0].width); S = Image.new('RGB', (cols * w, (len(ims) + cols - 1) // cols * h))
for i, m in enumerate(ims): S.paste(m.resize((w, h), Image.LANCZOS), (i % cols * w, i // cols * h))
S.save(out, quality=88)
