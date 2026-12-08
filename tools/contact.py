import sys, glob, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
files = sorted(glob.glob(f'{src}/*.png'))[int(sys.argv[3]):int(sys.argv[4])]
ims = [Image.open(f).resize((260, 563)) for f in files]
W = 6
rows = (len(ims) + W - 1) // W
sheet = Image.new('RGB', (W * 270, rows * 573), 'white')
for k, im in enumerate(ims):
    sheet.paste(im, ((k % W) * 270, (k // W) * 573))
sheet.save(out)
print([os.path.basename(f) for f in files])
