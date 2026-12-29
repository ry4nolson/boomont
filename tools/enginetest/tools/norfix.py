# the game keeps something else in the blue of its bump pictures. put the real z back so any engine can read them
import json,numpy as np;from PIL import Image
s=json.load(open('/tmp/w/pack/scene.json'))
for t in sorted({m['nor'] for m in s['mats'] if m['nor']>=0}):
    a=np.asarray(Image.open(f'/tmp/w/pack/t{t}.webp').convert('RGB'),np.float32)[...,:2]/255*2-1; z=np.sqrt(np.clip(1-(a**2).sum(-1),0,1)); o=np.dstack([a,z]); Image.fromarray(((o+1)*127.5).round().astype(np.uint8)).save(f'/tmp/w/lab/web/pack/t{t}.webp',quality=92,method=4)
