// Decode the material-separated triangle meshes emitted by tools/conduit_media.
// The decoder runs in this same-origin worker and never needs a WebAssembly CSP exception.
'use strict';
importScripts('/static/vendor/draco/draco_decoder.js');

function readGLB(bytes) {
  const view = new DataView(bytes);
  const uint = (off) => view.getUint32(off,true);
  if (uint(0)!==0x46546c67 || uint(4)!==2 || uint(8)!==bytes.byteLength ||
      uint(16)!==0x4e4f534a || bytes.byteLength>650000) throw Error('Invalid glTF binary');
  const n = uint(12);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
  const start = 28+n;
  if (uint(start-4)!==0x004e4942 || uint(start-8)+start!==bytes.byteLength ||
      doc.meshes.length>64 || doc.nodes.some(x=>x.matrix||x.rotation||x.scale||x.translation)) {
    throw Error('Unsupported model layout');
  }
  return {doc,start};
}

function decode(D,compressed,attributes) {
  const decoder = new D.Decoder();
  const mesh = new D.Mesh();
  const buf = new D.DecoderBuffer();
  const values = new D.DracoFloat32Array(), triangle = new D.DracoInt32Array();
  try {
    buf.Init(compressed,compressed.length);
    if (decoder.GetEncodedGeometryType(buf)!==D.TRIANGULAR_MESH) throw Error('Expected mesh');
    const status = decoder.DecodeBufferToMesh(buf,mesh);
    if (!status.ok() || !mesh.ptr) throw Error('Damaged mesh');
    const n = mesh.num_points();
    const count = mesh.num_faces();
    if (n>1000000 || count>1500000) throw Error('Oversize primitive');
    const read = key => {
      const field = decoder.GetAttributeByUniqueId(mesh,attributes[key]);
      if (!field?.ptr || field.num_components()!==3 ||
          !decoder.GetAttributeFloatForAllPoints(mesh,field,values) || values.size()!==n*3) throw Error('Missing '+key);
      const floats = new Float32Array(n*3);
      for (let i=0;i<floats.length;i++) floats[i]=values.GetValue(i);
      return floats;
    };
    const positions = read('POSITION'), normals = read('NORMAL');
    const indices = new Uint32Array(count*3);
    for (let i=0;i<count;i++) {
      decoder.GetFaceFromMesh(mesh,i,triangle);
      indices[i*3] = triangle.GetValue(0);
      indices[i*3+1] = triangle.GetValue(1);
      indices[i*3+2] = triangle.GetValue(2);
    }
    return {positions,normals,indices};
  } finally {
    for (const item of [triangle,values,mesh,buf,decoder]) D.destroy(item);
  }
}

self.onmessage = async ({data:bytes}) => {
  try {
    const {doc,start} = readGLB(bytes);
    const D = await DracoDecoderModule({});
    const parts = [], transfer = [];
    for (const mesh of doc.meshes) {
      for (const prim of mesh.primitives) {
        const draco = prim.extensions.KHR_draco_mesh_compression;
        const block = doc.bufferViews[draco.bufferView];
        const raw = new Int8Array(bytes,start+(block.byteOffset||0),block.byteLength);
        const {positions,normals,indices} = decode(D,raw,draco.attributes);
        const mat = doc.materials[prim.material];
        parts.push({positions,normals,indices,material:mat.pbrMetallicRoughness,emissive:mat.emissiveFactor});
        transfer.push(positions.buffer,normals.buffer,indices.buffer);
      }
    }
    self.postMessage({parts},transfer);
  } catch (error) {
    self.postMessage({error:error.message});
  }
};
