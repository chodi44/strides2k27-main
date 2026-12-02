import fs from 'fs';
import path from 'path';
import { NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, weld, simplify, meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

async function run() {
  await MeshoptSimplifier.ready;
  await MeshoptEncoder.ready;

  const io = new NodeIO()
    .registerExtensions([...KHRONOS_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP])
    .registerDependencies({
      'meshopt.encoder': MeshoptEncoder,
    });

  const inputPath = path.resolve('stdides 2.glb');
  const outDir = path.resolve('public/models');
  fs.mkdirSync(outDir, { recursive: true });
  const outputPath = path.join(outDir, 'stdides-2-optimized.glb');

  console.log('Reading original GLB...');
  const doc = await io.read(inputPath);

  console.log('Running dedup, weld, simplify, WebP textureCompress (1024px), and meshopt...');
  await doc.transform(
    dedup(),
    weld({ tolerance: 0.002 }),
    simplify({
      simplifier: MeshoptSimplifier,
      ratio: 0.035,
      error: 0.5,
      lockBorder: false,
    }),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [1024, 1024],
      quality: 80,
    }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' })
  );

  // Second pass welds quantized vertices and brings mesh down to ~48k triangles (~0.52 MB)
  await doc.transform(
    weld(),
    simplify({
      simplifier: MeshoptSimplifier,
      ratio: 0.06,
      error: 10,
      lockBorder: false,
    }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' })
  );

  for (const m of doc.getRoot().listMeshes()) {
    for (const p of m.listPrimitives()) {
      console.log('Result prim verts:', p.getAttribute('POSITION')?.getCount(), 'tris:', (p.getIndices()?.getCount() || 0) / 3);
    }
  }

  await io.write(outputPath, doc);
  const outStat = fs.statSync(outputPath);
  console.log(`Optimized GLB written: ${(outStat.size / (1024 * 1024)).toFixed(2)} MB (${outStat.size} bytes)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
