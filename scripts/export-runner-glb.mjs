import fs from 'fs';
import path from 'path';
import { Document, NodeIO } from '@gltf-transform/core';
import * as THREE from 'three';

/**
 * Converts a Three.js BufferGeometry into a glTF-Transform Mesh.
 */
function threeGeomToGltfMesh(doc, name, geom, material) {
  const prim = doc.createPrimitive().setMaterial(material);

  const pos = geom.attributes.position;
  const norm = geom.attributes.normal;
  const idx = geom.index;

  const posAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos.array));
  prim.setAttribute('POSITION', posAcc);

  if (norm) {
    const normAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(norm.array));
    prim.setAttribute('NORMAL', normAcc);
  }

  if (idx) {
    const idxArr = idx.array instanceof Uint32Array ? idx.array : new Uint16Array(idx.array);
    const idxAcc = doc.createAccessor().setType('SCALAR').setArray(idxArr);
    prim.setIndices(idxAcc);
  }

  return doc.createMesh(name).addPrimitive(prim);
}

function eulerXToQuat(rad) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rad, 0, 0, 'XYZ'));
  return [q.x, q.y, q.z, q.w];
}

function eulerYXToQuat(ry, rx) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ'));
  return [q.x, q.y, q.z, q.w];
}

async function run() {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene('RunnerScene');

  const goldMat = doc
    .createMaterial('RunnerGold')
    .setBaseColorFactor([0.92, 0.74, 0.28, 1.0])
    .setMetallicFactor(0.86)
    .setRoughnessFactor(0.24);

  const jointMat = doc
    .createMaterial('RunnerJoint')
    .setBaseColorFactor([0.62, 0.48, 0.16, 1.0])
    .setMetallicFactor(0.8)
    .setRoughnessFactor(0.36);

  // Reusable meshes
  const pelvisMesh = threeGeomToGltfMesh(doc, 'PelvisMesh', new THREE.CapsuleGeometry(0.075, 0.08, 8, 14), goldMat);
  const torsoMesh = threeGeomToGltfMesh(doc, 'TorsoMesh', new THREE.CapsuleGeometry(0.095, 0.22, 8, 14), goldMat);
  const headMesh = threeGeomToGltfMesh(doc, 'HeadMesh', new THREE.SphereGeometry(0.085, 16, 14), goldMat);
  const jointLargeMesh = threeGeomToGltfMesh(doc, 'JointLarge', new THREE.SphereGeometry(0.046, 12, 10), jointMat);
  const jointSmallMesh = threeGeomToGltfMesh(doc, 'JointSmall', new THREE.SphereGeometry(0.036, 10, 10), jointMat);
  const upperArmMesh = threeGeomToGltfMesh(doc, 'UpperArmMesh', new THREE.CapsuleGeometry(0.032, 0.16, 6, 10), goldMat);
  const lowerArmMesh = threeGeomToGltfMesh(doc, 'LowerArmMesh', new THREE.CapsuleGeometry(0.026, 0.15, 6, 10), goldMat);
  const thighMesh = threeGeomToGltfMesh(doc, 'ThighMesh', new THREE.CapsuleGeometry(0.042, 0.24, 8, 12), goldMat);
  const shinMesh = threeGeomToGltfMesh(doc, 'ShinMesh', new THREE.CapsuleGeometry(0.034, 0.24, 8, 12), goldMat);
  const footMesh = threeGeomToGltfMesh(doc, 'FootMesh', new THREE.BoxGeometry(0.068, 0.042, 0.15), goldMat);

  // Node hierarchy
  const root = doc.createNode('RunnerRoot');
  const pelvis = doc.createNode('Pelvis').setMesh(pelvisMesh).setTranslation([0, 0.68, 0]);
  const torso = doc.createNode('Torso').setTranslation([0, 0.08, 0]);
  const torsoGeo = doc.createNode('TorsoGeo').setMesh(torsoMesh).setTranslation([0, 0.16, 0]);
  const head = doc.createNode('Head').setMesh(headMesh).setTranslation([0, 0.42, 0]);

  const lShoulder = doc.createNode('LeftShoulder').setMesh(jointSmallMesh).setTranslation([-0.14, 0.28, 0]);
  const lUpperArm = doc.createNode('LeftUpperArm').setMesh(upperArmMesh).setTranslation([0, -0.11, 0]);
  const lElbow = doc.createNode('LeftElbow').setMesh(jointSmallMesh).setTranslation([0, -0.22, 0]);
  const lLowerArm = doc.createNode('LeftLowerArm').setMesh(lowerArmMesh).setTranslation([0, -0.1, 0]);

  const rShoulder = doc.createNode('RightShoulder').setMesh(jointSmallMesh).setTranslation([0.14, 0.28, 0]);
  const rUpperArm = doc.createNode('RightUpperArm').setMesh(upperArmMesh).setTranslation([0, -0.11, 0]);
  const rElbow = doc.createNode('RightElbow').setMesh(jointSmallMesh).setTranslation([0, -0.22, 0]);
  const rLowerArm = doc.createNode('RightLowerArm').setMesh(lowerArmMesh).setTranslation([0, -0.1, 0]);

  const lHip = doc.createNode('LeftHip').setMesh(jointLargeMesh).setTranslation([-0.085, -0.04, 0]);
  const lThigh = doc.createNode('LeftThigh').setMesh(thighMesh).setTranslation([0, -0.16, 0]);
  const lKnee = doc.createNode('LeftKnee').setMesh(jointSmallMesh).setTranslation([0, -0.32, 0]);
  const lShin = doc.createNode('LeftShin').setMesh(shinMesh).setTranslation([0, -0.15, 0]);
  const lAnkle = doc.createNode('LeftAnkle').setTranslation([0, -0.31, -0.04]);
  const lFoot = doc.createNode('LeftFoot').setMesh(footMesh);

  const rHip = doc.createNode('RightHip').setMesh(jointLargeMesh).setTranslation([0.085, -0.04, 0]);
  const rThigh = doc.createNode('RightThigh').setMesh(thighMesh).setTranslation([0, -0.16, 0]);
  const rKnee = doc.createNode('RightKnee').setMesh(jointSmallMesh).setTranslation([0, -0.32, 0]);
  const rShin = doc.createNode('RightShin').setMesh(shinMesh).setTranslation([0, -0.15, 0]);
  const rAnkle = doc.createNode('RightAnkle').setTranslation([0, -0.31, -0.04]);
  const rFoot = doc.createNode('RightFoot').setMesh(footMesh);

  // Assemble tree
  lElbow.addChild(lLowerArm);
  lShoulder.addChild(lUpperArm).addChild(lElbow);
  rElbow.addChild(rLowerArm);
  rShoulder.addChild(rUpperArm).addChild(rElbow);
  torso.addChild(torsoGeo).addChild(head).addChild(lShoulder).addChild(rShoulder);

  lAnkle.addChild(lFoot);
  lKnee.addChild(lShin).addChild(lAnkle);
  lHip.addChild(lThigh).addChild(lKnee);

  rAnkle.addChild(rFoot);
  rKnee.addChild(rShin).addChild(rAnkle);
  rHip.addChild(rThigh).addChild(rKnee);

  pelvis.addChild(torso).addChild(lHip).addChild(rHip);
  root.addChild(pelvis);
  scene.addChild(root);

  // Bake 1.0s Run AnimationClip (25 keyframes: 0..1s inclusive)
  const anim = doc.createAnimation('Run');
  const numFrames = 25;
  const times = new Float32Array(numFrames);
  const pelvisPos = new Float32Array(numFrames * 3);
  const torsoRot = new Float32Array(numFrames * 4);
  const lHipRot = new Float32Array(numFrames * 4);
  const lKneeRot = new Float32Array(numFrames * 4);
  const lAnkleRot = new Float32Array(numFrames * 4);
  const rHipRot = new Float32Array(numFrames * 4);
  const rKneeRot = new Float32Array(numFrames * 4);
  const rAnkleRot = new Float32Array(numFrames * 4);
  const lShoulderRot = new Float32Array(numFrames * 4);
  const lElbowRot = new Float32Array(numFrames * 4);
  const rShoulderRot = new Float32Array(numFrames * 4);
  const rElbowRot = new Float32Array(numFrames * 4);

  for (let i = 0; i < numFrames; i++) {
    const t = i / (numFrames - 1);
    times[i] = t;
    const phase = t * Math.PI * 2;

    // Pelvis vertical bob (2x per cycle)
    const bob = Math.abs(Math.sin(phase)) * 0.055;
    pelvisPos[i * 3] = 0;
    pelvisPos[i * 3 + 1] = 0.68 + bob;
    pelvisPos[i * 3 + 2] = 0;

    // Torso forward lean & counter-twist
    torsoRot.set(eulerYXToQuat(Math.sin(phase) * 0.1, -0.22), i * 4);

    // Legs (alternating swing + bent knees + ankle pitch for foot contact)
    const lHipA = Math.sin(phase) * 0.72;
    const rHipA = Math.sin(phase + Math.PI) * 0.72;
    const lKneeA = -0.22 - Math.max(0, -Math.cos(phase)) * 0.95;
    const rKneeA = -0.22 - Math.max(0, -Math.cos(phase + Math.PI)) * 0.95;
    const lAnkA = -lHipA * 0.35 - lKneeA * 0.35;
    const rAnkA = -rHipA * 0.35 - rKneeA * 0.35;

    lHipRot.set(eulerXToQuat(lHipA), i * 4);
    lKneeRot.set(eulerXToQuat(lKneeA), i * 4);
    lAnkleRot.set(eulerXToQuat(lAnkA), i * 4);

    rHipRot.set(eulerXToQuat(rHipA), i * 4);
    rKneeRot.set(eulerXToQuat(rKneeA), i * 4);
    rAnkleRot.set(eulerXToQuat(rAnkA), i * 4);

    // Opposite arms
    lShoulderRot.set(eulerXToQuat(rHipA * 0.85), i * 4);
    lElbowRot.set(eulerXToQuat(1.05 + Math.sin(phase + Math.PI) * 0.25), i * 4);
    rShoulderRot.set(eulerXToQuat(lHipA * 0.85), i * 4);
    rElbowRot.set(eulerXToQuat(1.05 + Math.sin(phase) * 0.25), i * 4);
  }

  const timeAcc = doc.createAccessor('Times').setType('SCALAR').setArray(times).setBuffer(buffer);

  function addTrack(targetNode, targetPath, type, data) {
    const outAcc = doc.createAccessor().setType(type).setArray(data).setBuffer(buffer);
    const sampler = doc.createAnimationSampler().setInput(timeAcc).setOutput(outAcc).setInterpolation('LINEAR');
    const channel = doc.createAnimationChannel().setTargetNode(targetNode).setTargetPath(targetPath).setSampler(sampler);
    anim.addSampler(sampler).addChannel(channel);
  }

  addTrack(pelvis, 'translation', 'VEC3', pelvisPos);
  addTrack(torso, 'rotation', 'VEC4', torsoRot);
  addTrack(lHip, 'rotation', 'VEC4', lHipRot);
  addTrack(lKnee, 'rotation', 'VEC4', lKneeRot);
  addTrack(lAnkle, 'rotation', 'VEC4', lAnkleRot);
  addTrack(rHip, 'rotation', 'VEC4', rHipRot);
  addTrack(rKnee, 'rotation', 'VEC4', rKneeRot);
  addTrack(rAnkle, 'rotation', 'VEC4', rAnkleRot);
  addTrack(lShoulder, 'rotation', 'VEC4', lShoulderRot);
  addTrack(lElbow, 'rotation', 'VEC4', lElbowRot);
  addTrack(rShoulder, 'rotation', 'VEC4', rShoulderRot);
  addTrack(rElbow, 'rotation', 'VEC4', rElbowRot);

  // Assign buffer to all mesh accessors
  doc.getRoot().listAccessors().forEach((a) => a.setBuffer(buffer));

  const outDir = path.resolve('public/models');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'runner_rigged.glb');

  const io = new NodeIO();
  await io.write(outPath, doc);
  const stat = fs.statSync(outPath);
  console.log(`Exported ${outPath} (${(stat.size / 1024).toFixed(1)} KB) with Run clip (${numFrames} keyframes, 12 channels).`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
