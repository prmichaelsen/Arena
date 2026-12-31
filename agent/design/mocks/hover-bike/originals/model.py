# Builds the hover bike's body on Meshy from beetle-side.jpg, beetle-top.jpg and the front and rear views of beetle.jpg. About 30 credits. Run from this folder:
#   reflect secret exec MESHY=meshy.api_key -- python3 model.py
import urllib.request as u
from large import *
s = Image.open(HERE + '/beetle.jpg').convert('RGB'); front = s.crop((300, 1300, 724, 1724)).resize((1024, 1024), Image.LANCZOS)
views = [Image.open(HERE + '/beetle-side.jpg'), front, cut('beetle', 'rear'), Image.open(HERE + '/beetle-top.jpg')]
if __name__ == '__main__':
    t = meshy.paid('multi-image-to-3d', {'image_urls': [meshy.uri(v) for v in views], 'ai_model': 'meshy-7.5', 'texture_model': 'meshy-7', 'texture_resolution': '2k', 'texture_image_urls': [meshy.uri(v) for v in views], 'enable_pbr': True,
      'should_remesh': True, 'topology': 'triangle', 'target_polycount': 24000, 'image_enhancement': False}, 35, 'hover bike body, model')
    meshy.note(HERE, t, 'raw'); u.urlretrieve(t['output']['model_urls']['glb'], f'{HERE}/raw.glb'); print('faces', t['output'].get('face_count'), os.path.getsize(f'{HERE}/raw.glb'))
