import fs from 'fs';
import path from 'path';
import { NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';

async function run() {
  const io = new NodeIO().registerExtensions([...KHRONOS_EXTENSIONS, EXTTextureWebP]);
  const inputPath = path.resolve('running.glb');
  const outPath = path.resolve('public/models/runner-small.glb');

  const doc = await io.read(inputPath);
  await doc.transform(
    dedup(),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [1024, 1024],
      quality: 82,
    })
  );

  await io.write(outPath, doc);
  const stat = fs.statSync(outPath);
  console.log(`Optimized runner-small.glb: ${(stat.size / (1024 * 1024)).toFixed(2)} MB (${stat.size} bytes)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
