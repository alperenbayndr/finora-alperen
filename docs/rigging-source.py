import json,struct,io,sys
from PIL import Image
from pathlib import Path
def rig(src,dst,neck,head):
 raw=Path(src).read_bytes(); n=struct.unpack_from('<I',raw,12)[0]; g=json.loads(raw[20:20+n]); b=bytearray(raw[28+n:]);access=g['accessors'];views=g['bufferViews']
 def append(data):
  while len(b)%4:b.append(0)
  i=len(views);views.append({'buffer':0,'byteOffset':len(b),'byteLength':len(data)});b.extend(data);return i
 def acc(data,code,count,typ):
  i=len(access);access.append({'bufferView':append(data),'componentType':code,'count':count,'type':typ});return i
 for p in g['meshes'][0]['primitives']:
  a=access[p['attributes']['POSITION']];v=views[a['bufferView']];j=bytearray();w=bytearray()
  for i in range(a['count']):
   x,y,z=struct.unpack_from('<fff',b,v.get('byteOffset',0)+a.get('byteOffset',0)+i*v.get('byteStride',12));smooth=lambda t:max(0,min(1,t))**2*(3-2*max(0,min(1,t)))
   yaw=smooth((y-neck+.07)/.19);cranium=smooth((y-head+.035)/.12)
   j.extend(bytes([0,1,2,0]));w.extend(struct.pack('<4f',1-yaw,yaw*(1-cranium),yaw*cranium,0))
  p['attributes']['JOINTS_0']=acc(j,5121,a['count'],'VEC4');p['attributes']['WEIGHTS_0']=acc(w,5126,a['count'],'VEC4')
 first=len(g['nodes']);g['nodes'] += [{'name':'Torso','children':[first+1]},{'name':'Neck','translation':[0,neck,0],'children':[first+2]},{'name':'Head','translation':[0,head-neck,0]}];g['scenes'][0]['nodes'].append(first);g['nodes'][0]['skin']=0
 matrices=b''.join(struct.pack('<16f',1,0,0,0,0,1,0,0,0,0,1,0,0,-h,0,1) for h in [0,neck,head]);g['skins']=[{'joints':[first,first+1,first+2],'skeleton':first,'inverseBindMatrices':acc(matrices,5126,3,'MAT4')}]
 # Replace packed textures with compact JPEG copies and repack reachable views.
 for image in g.get('images',[]):
  v=views[image['bufferView']];start=v.get('byteOffset',0);im=Image.open(io.BytesIO(b[start:start+v['byteLength']])).convert('RGB');out=io.BytesIO();im.save(out,'JPEG',quality=88,optimize=True);image['bufferView']=append(out.getvalue());image['mimeType']='image/jpeg'
 used=sorted({a['bufferView'] for a in access if 'bufferView'in a}|{i['bufferView'] for i in g.get('images',[])})
 remap={old:i for i,old in enumerate(used)};packed=bytearray();newviews=[]
 for i in used:
  v=dict(views[i]);start=v.get('byteOffset',0);v['byteOffset']=len(packed);packed.extend(b[start:start+v['byteLength']]);packed.extend(bytes((-len(packed))%4));newviews.append(v)
 for item in access+g.get('images',[]):
  if 'bufferView'in item:item['bufferView']=remap[item['bufferView']]
 g['bufferViews']=newviews;g['buffers']=[{'byteLength':len(packed)}];s=json.dumps(g,separators=(',',':')).encode();s+=b' '*((-len(s))%4)
 Path(dst).write_bytes(struct.pack('<4sII',b'glTF',2,28+len(s)+len(packed))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(packed),b'BIN\0')+packed)
if __name__ == "__main__":
 import argparse
 parser=argparse.ArgumentParser(description="Add a three-joint bust rig to a single-mesh Y-up GLB.")
 parser.add_argument("source");parser.add_argument("destination")
 parser.add_argument("--neck",type=float,required=True);parser.add_argument("--head",type=float,required=True)
 args=parser.parse_args()
 if Path(args.source).resolve()==Path(args.destination).resolve():parser.error("Use a new destination file")
 rig(args.source,args.destination,args.neck,args.head)
