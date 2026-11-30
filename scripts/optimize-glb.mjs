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

  const inputPath = path.resolve('tripo_convert_517e687c-4f33-43f4-8272-62390a87ae0c.glb');
  const outDir = path.resolve('public/models');
  fs.mkdirSync(outDir, { recursive: true });
  const outputPath = path.join(outDir, 'strides-2k27-optimized.glb');

  console.log('Reading original GLB...');
  const doc = await io.read(inputPath);

  console.log('Running dedup, weld, simplify, WebP textureCompress (1024px), and meshopt...');
  await doc.transform(
    dedup(),
    weld({ tolerance: 0.001 }),
    simplify({
      simplifier: MeshoptSimplifier,
      ratio: 0.015,
      error: 0.05,
      lockBorder: false,
    }),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [1024, 1024],
      quality: 82,
    }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' })
  );

  await io.write(outputPath, doc);
  const outStat = fs.statSync(outputPath);
  console.log(`Optimized GLB written: ${(outStat.size / (1024 * 1024)).toFixed(2)} MB (${outStat.size} bytes)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
