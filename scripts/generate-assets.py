from pathlib import Path
from PIL import Image, ImageOps
root=Path(__file__).resolve().parents[1]
master=Image.open(root/'assets/images/logo.png').convert('RGB')
def save(rel,size,scale=1):
    target=root/rel; target.parent.mkdir(parents=True,exist_ok=True)
    im=Image.new('RGB',(size,size),'white'); inner=ImageOps.contain(master,(round(size*scale),)*2,Image.Resampling.LANCZOS); im.paste(inner,((size-inner.width)//2,(size-inner.height)//2)); im.save(target,optimize=True)
for name,size,scale in [('icon-192.png',192,1),('icon-512.png',512,1),('icon-maskable-512.png',512,.65)]: save('www/'+name,size,scale)
for density,size,fg in [('mdpi',48,108),('hdpi',72,162),('xhdpi',96,216),('xxhdpi',144,324),('xxxhdpi',192,432)]:
    base='resources/android/res/mipmap-'+density+'/'
    save(base+'ic_launcher.png',size)
    save(base+'ic_launcher_round.png',size,.84)
    save(base+'ic_launcher_foreground.png',fg,.65)
