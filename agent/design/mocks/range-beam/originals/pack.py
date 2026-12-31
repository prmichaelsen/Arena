# Shrinks the chosen model for the game (1024 px texture). Run with a Python that has Pillow: pack.py dish.glb <out.glb>
import json,struct,io,sys
from PIL import Image
b=open(sys.argv[1],'rb').read(); n=struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:20+n]); c=b[28+n:]; o=bytearray(); iv=j['images'][0]['bufferView']
for i,v in enumerate(j['bufferViews']):
    d=c[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
    if i==iv:
        t=io.BytesIO(); Image.open(io.BytesIO(d)).convert('RGB').resize((1024,1024),Image.LANCZOS).save(t,'JPEG',quality=85); d=t.getvalue(); j['images'][0]['mimeType']='image/jpeg'
    while len(o)%4:o.append(0)
    v['byteOffset']=len(o); v['byteLength']=len(d); o+=d
j['buffers']=[{'byteLength':len(o)}]; J=json.dumps(j,separators=(',',':')).encode(); J+=b' '*(-len(J)%4); o+=b'\0'*(-len(o)%4)
open(sys.argv[2],'wb').write(struct.pack('<4sII',b'glTF',2,28+len(J)+len(o))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(o),b'BIN\0')+o); print(sys.argv[2],28+len(J)+len(o))
