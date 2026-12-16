import numpy as np
from scipy.spatial import cKDTree, ConvexHull
from pathlib import Path
import struct
import argparse
import urllib.request
import zipfile
from io import BytesIO

BASE = Path(__file__).resolve().parent
DEFAULT_ARCHIVE = 'https://sbmt.jhuapl.edu/shared-files/files/phobos_g_073m_spc_obj_0000n00000_v004.obj.zip'
MEMBER = 'phobos_g_148m_spc_obj_0000n00000_v004.obj'

parser = argparse.ArgumentParser(description='Generate the three PHOBOS wireframe mesh density assets.')
parser.add_argument('--obj', type=Path, help='Use a local copy of the original 148 m v004 OBJ instead of downloading it.')
args = parser.parse_args()
if args.obj:
    raw = args.obj.read_text(encoding='utf-8')
else:
    print('Downloading SBMT source shape archive...')
    with urllib.request.urlopen(DEFAULT_ARCHIVE, timeout=120) as response:
        data = response.read()
    with zipfile.ZipFile(BytesIO(data)) as archive:
        raw = archive.read(MEMBER).decode('utf-8')

v=[]; f=[]
for l in raw.splitlines():
 if l.startswith('v '):v.append([float(x) for x in l.split()[1:]])
 elif l.startswith('f '):f.append([int(x)-1 for x in l.split()[1:]])
v=np.array(v);f=np.array(f)
assert v.shape == (98306,3) and f.shape == (196608,3), 'Unexpected source mesh; use the 148 m v004 OBJ.'
u=v/np.linalg.norm(v,axis=1)[:,None]
tree=cKDTree(u)
for name,count in [('sparse',1700),('medium',8500),('native',None)]:
 if count:
  i=np.arange(count);z=1-2*(i+.5)/count;a=i*np.pi*(3-np.sqrt(5));r=np.sqrt(1-z*z);d=np.column_stack((r*np.cos(a),r*np.sin(a),z))
  idx=np.unique(tree.query(d)[1]);p=v[idx];q=u[idx];faces=ConvexHull(q).simplices.copy()
  a,b,c=q[faces].transpose(1,0,2);reverse=np.einsum('ij,ij->i',np.cross(b-a,c-a),a)<0;faces[reverse]=faces[reverse][:,[0,2,1]]
 else:p=v;faces=f
 edges=np.unique(np.sort(np.concatenate((faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]])),axis=1),axis=0)
 with open(BASE / (name+'.bin'),'wb') as out:
  out.write(struct.pack('<III',len(p),len(faces),len(edges)));out.write((p/14).astype('<f4').tobytes());out.write(faces.astype('<u4').tobytes());out.write(edges.astype('<u4').tobytes())
 print(name,len(p),len(faces),len(edges))
