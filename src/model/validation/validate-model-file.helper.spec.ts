import {
  ModelValidationStatus,
  validateModelFile,
} from '@src/model/validation/validate-model-file.helper';

function buildGlb(json: Record<string, unknown>): Buffer {
  const jsonString = JSON.stringify(json);
  const paddedJson = Buffer.from(
    jsonString + ' '.repeat((4 - (jsonString.length % 4)) % 4)
  );

  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + 8 + paddedJson.length, 8);

  const chunkHeader = Buffer.alloc(8);
  chunkHeader.writeUInt32LE(paddedJson.length, 0);
  chunkHeader.write('JSON', 4, 'ascii');

  return Buffer.concat([header, chunkHeader, paddedJson]);
}

const skinnedMeshPrimitive = {
  attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 },
  indices: 3,
};

const accessors = [
  { componentType: 5126, count: 300, type: 'VEC3' },
  { componentType: 5121, count: 300, type: 'VEC4' },
  { componentType: 5126, count: 300, type: 'VEC4' },
  { componentType: 5123, count: 600, type: 'SCALAR' },
];

const riganythingNodes = Array.from({ length: 22 }, (_, index) => ({
  name: `Bone_${index}`,
}));

describe('validateModelFile', () => {
  it('rejects a file that is not a valid GLB container', () => {
    const result = validateModelFile(
      Buffer.from('not a glb, but long enough to pass the size check')
    );

    expect(result.status).toBe(ModelValidationStatus.REJECTED);
    expect(result.errors[0]).toMatch(/glTF magic bytes/);
  });

  it('rejects a mesh with no skin', () => {
    const glb = buildGlb({
      asset: { version: '2.0' },
      meshes: [{ primitives: [skinnedMeshPrimitive] }],
      accessors,
    });

    const result = validateModelFile(glb);

    expect(result.status).toBe(ModelValidationStatus.REJECTED);
    expect(result.errors).toContain('no armature/skin found');
  });

  it('rejects a skinned mesh missing JOINTS_0/WEIGHTS_0', () => {
    const glb = buildGlb({
      asset: { version: '2.0' },
      meshes: [
        { primitives: [{ attributes: { POSITION: 0 }, indices: 1 }] },
      ],
      skins: [{ joints: [2] }],
      nodes: [{}, {}, { name: 'hips' }],
      accessors: [
        { componentType: 5126, count: 300, type: 'VEC3' },
        { componentType: 5123, count: 600, type: 'SCALAR' },
      ],
    });

    const result = validateModelFile(glb);

    expect(result.status).toBe(ModelValidationStatus.REJECTED);
    expect(result.errors).toContain(
      'mesh is not skinned (missing JOINTS_0/WEIGHTS_0 vertex attributes)'
    );
  });

  it('rejects external (non-embedded) texture references', () => {
    const glb = buildGlb({
      asset: { version: '2.0' },
      meshes: [{ primitives: [skinnedMeshPrimitive] }],
      skins: [{ joints: [0] }],
      nodes: [{ name: 'hips' }],
      images: [{ uri: 'textures/skin.png' }],
      accessors,
    });

    const result = validateModelFile(glb);

    expect(result.status).toBe(ModelValidationStatus.REJECTED);
    expect(result.errors).toContain(
      'model references external texture URIs, which are not supported'
    );
  });

  it('rejects assets requiring unsupported mesh compression', () => {
    const glb = buildGlb({
      asset: { version: '2.0' },
      meshes: [{ primitives: [skinnedMeshPrimitive] }],
      skins: [{ joints: [0] }],
      nodes: [{ name: 'hips' }],
      extensionsRequired: ['KHR_draco_mesh_compression'],
      accessors,
    });

    const result = validateModelFile(glb);

    expect(result.status).toBe(ModelValidationStatus.REJECTED);
    expect(result.errors[0]).toMatch(/KHR_draco_mesh_compression/);
  });

  it('resolves a RigAnything numbered skeleton and reports valid', () => {
    const glb = buildGlb({
      asset: { version: '2.0' },
      meshes: [{ primitives: [skinnedMeshPrimitive] }],
      skins: [{ joints: riganythingNodes.map((_, index) => index) }],
      nodes: riganythingNodes,
      accessors,
    });

    const result = validateModelFile(glb);

    expect(result.status).toBe(ModelValidationStatus.VALID);
    expect(result.boneMapReport?.tier).toBe('riganything');
    expect(result.boneMapReport?.resolved).toBe(21);
    expect(result.boneMapReport?.missing).toEqual([]);
  });

  it('resolves Mixamo/UE-style name-alias bones and reports valid', () => {
    const nameRigNodes = [
      { name: 'pelvis' },
      { name: 'spine_01' },
      { name: 'spine_03' },
      { name: 'neck_01' },
      { name: 'head' },
      { name: 'clavicle_l' },
      { name: 'upperarm_l' },
      { name: 'lowerarm_l' },
      { name: 'hand_l' },
      { name: 'clavicle_r' },
      { name: 'upperarm_r' },
      { name: 'lowerarm_r' },
      { name: 'hand_r' },
      { name: 'thigh_l' },
      { name: 'calf_l' },
      { name: 'foot_l' },
      { name: 'ball_l' },
      { name: 'thigh_r' },
      { name: 'calf_r' },
      { name: 'foot_r' },
      { name: 'ball_r' },
    ];
    const glb = buildGlb({
      asset: { version: '2.0' },
      meshes: [{ primitives: [skinnedMeshPrimitive] }],
      skins: [{ joints: nameRigNodes.map((_, index) => index) }],
      nodes: nameRigNodes,
      accessors,
    });

    const result = validateModelFile(glb);

    expect(result.status).toBe(ModelValidationStatus.VALID);
    expect(result.boneMapReport?.tier).toBe('name');
    expect(result.boneMapReport?.missing).toEqual([]);
  });

  it('resolves VRM 1.0 humanoid metadata and reports valid', () => {
    const vrmNodes = [
      { name: 'J_Bip_C_Hips' },
      { name: 'J_Bip_C_Spine' },
      { name: 'J_Bip_C_Chest' },
      { name: 'J_Bip_C_Neck' },
      { name: 'J_Bip_C_Head' },
      { name: 'J_Bip_L_Shoulder' },
      { name: 'J_Bip_L_UpperArm' },
      { name: 'J_Bip_L_LowerArm' },
      { name: 'J_Bip_L_Hand' },
      { name: 'J_Bip_R_Shoulder' },
      { name: 'J_Bip_R_UpperArm' },
      { name: 'J_Bip_R_LowerArm' },
      { name: 'J_Bip_R_Hand' },
      { name: 'J_Bip_L_UpperLeg' },
      { name: 'J_Bip_L_LowerLeg' },
      { name: 'J_Bip_L_Foot' },
      { name: 'J_Bip_L_ToeBase' },
      { name: 'J_Bip_R_UpperLeg' },
      { name: 'J_Bip_R_LowerLeg' },
      { name: 'J_Bip_R_Foot' },
      { name: 'J_Bip_R_ToeBase' },
    ];
    const boneKeys = [
      'hips',
      'spine',
      'chest',
      'neck',
      'head',
      'leftShoulder',
      'leftUpperArm',
      'leftLowerArm',
      'leftHand',
      'rightShoulder',
      'rightUpperArm',
      'rightLowerArm',
      'rightHand',
      'leftUpperLeg',
      'leftLowerLeg',
      'leftFoot',
      'leftToes',
      'rightUpperLeg',
      'rightLowerLeg',
      'rightFoot',
      'rightToes',
    ];
    const humanBones: Record<string, { node: number }> = {};
    boneKeys.forEach((key, index) => {
      humanBones[key] = { node: index };
    });

    // Two skins split across meshes, mirroring real multi-mesh VRM avatars.
    const glb = buildGlb({
      asset: { version: '2.0' },
      meshes: [
        { primitives: [skinnedMeshPrimitive] },
        { primitives: [skinnedMeshPrimitive] },
      ],
      skins: [
        { joints: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
        { joints: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20] },
      ],
      nodes: vrmNodes,
      extensions: {
        VRMC_vrm: { humanoid: { humanBones } },
      },
      accessors,
    });

    const result = validateModelFile(glb);

    expect(result.status).toBe(ModelValidationStatus.VALID);
    expect(result.boneMapReport?.tier).toBe('vrm');
    expect(result.boneMapReport?.resolved).toBe(21);
  });

  it('reports needs_engine_validation when bone coverage is incomplete', () => {
    const partialNodes = [
      { name: 'pelvis' },
      { name: 'spine_01' },
      { name: 'head' },
    ];
    const glb = buildGlb({
      asset: { version: '2.0' },
      meshes: [{ primitives: [skinnedMeshPrimitive] }],
      skins: [{ joints: [0, 1, 2] }],
      nodes: partialNodes,
      accessors,
    });

    const result = validateModelFile(glb);

    expect(result.status).toBe(
      ModelValidationStatus.NEEDS_ENGINE_VALIDATION
    );
    expect(result.boneMapReport?.missing.length).toBeGreaterThan(0);
  });

  it('applies bone map overrides on top of automatic resolution', () => {
    const partialNodes = [{ name: 'unnamed_root' }];
    const glb = buildGlb({
      asset: { version: '2.0' },
      meshes: [{ primitives: [skinnedMeshPrimitive] }],
      skins: [{ joints: [0] }],
      nodes: partialNodes,
      accessors,
    });

    const result = validateModelFile(glb, {
      hips: 'unnamed_root',
    });

    expect(result.boneMapReport?.matchedBy.hips).toBe('override');
    expect(result.boneMapReport?.missing).not.toContain('hips');
  });
});
