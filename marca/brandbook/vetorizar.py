"""Vetoriza o logotipo oficial (PNG 902×166) em SVG com potrace, para o brand book e os brand assets."""
import sys, numpy as np, potrace
from PIL import Image, ImageFilter

def trace(png, out, scale=4):
    im = Image.open(png).convert("RGBA").getchannel("A")
    W, H = im.size
    big = im.resize((W*scale, H*scale), Image.LANCZOS).filter(ImageFilter.GaussianBlur(scale*0.35))
    bmp = potrace.Bitmap(np.array(big) <= 127)  # potracer traça o lado falso como tinta
    path = bmp.trace(turdsize=8, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=1.0, opticurve=True, opttolerance=0.2)
    f = lambda p: f"{p.x/scale:.2f} {p.y/scale:.2f}"
    d = []
    for c in path:
        d.append("M" + f(c.start_point))
        for s in c.segments:
            d.append(("L" + f(s.c) + " L" + f(s.end_point)) if s.is_corner else ("C" + f(s.c1) + " " + f(s.c2) + " " + f(s.end_point)))
        d.append("Z")
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><path fill="currentColor" fill-rule="evenodd" d="{" ".join(d)}"/></svg>'
    open(out, "w").write(svg)
    print(out, len(svg), "bytes,", len(path), "contornos")

trace(sys.argv[1], sys.argv[2])
if len(sys.argv) > 4: trace(sys.argv[3], sys.argv[4])
