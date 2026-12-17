"""Inspect one voter page of the roll PDF."""
import sys
import fitz

path = sys.argv[1]
page_index = int(sys.argv[2]) if len(sys.argv) > 2 else 2
doc = fitz.open(path)
print("pages", doc.page_count)
page = doc[page_index]
print("size", page.rect)
print("---TEXT---")
text = page.get_text("text")
print(text[:4000])
print("---IMAGES---")
print("image_count", len(page.get_images(full=True)))
for i, img in enumerate(page.get_images(full=True)[:8]):
    print(i, img[:8])
d = page.get_text("dict")
print("blocks", len(d["blocks"]))
for b in d["blocks"][:12]:
    kind = "text" if b["type"] == 0 else "image"
    extra = ""
    if b["type"] == 0:
        lines = []
        for ln in b.get("lines", [])[:3]:
            lines.append("".join(s["text"] for s in ln["spans"]))
        extra = " | ".join(lines)[:180]
    print(f"{kind} {tuple(round(x,1) for x in b['bbox'])} {extra}")
out = sys.argv[3] if len(sys.argv) > 3 else "tools/page_sample.png"
pix = page.get_pixmap(matrix=fitz.Matrix(1.2, 1.2))
pix.save(out)
print("saved", out, pix.width, pix.height)
