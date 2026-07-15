import {
  BoneMapReport,
  resolveTargetBoneMap,
} from '@src/model/validation/bone-mapper';
import {
  GlbParseError,
  GltfDocument,
  parseGlb,
} from '@src/model/validation/glb-parser.helper';
import {
  GlbStructureSummary,
  validateGlbStructure,
} from '@src/model/validation/glb-structure-validator.helper';

export enum ModelValidationStatus {
  VALID = 'valid',
  NEEDS_ENGINE_VALIDATION = 'needs_engine_validation',
  REJECTED = 'rejected',
}

export type ModelValidationResult = {
  status: ModelValidationStatus;
  errors: string[];
  summary: GlbStructureSummary | null;
  boneMapReport: BoneMapReport | null;
};

/**
 * Layer-1 preflight (NestJS-side), NOT the authoritative validator.
 * Rejects assets that are structurally broken (bad container, no mesh/skin,
 * unsupported compression, external textures, budget overruns). When the
 * container is structurally sound but our lightweight VRM/RigAnything/name
 * bone-mapping tiers can't resolve every one of the 21 canonical bones, this
 * reports NEEDS_ENGINE_VALIDATION rather than rejecting outright — the
 * engine's Blender-side topology fallback (not ported here) may still
 * resolve it, and only the engine can verify skinning/weights/deformation
 * quality regardless.
 */
export function validateModelFile(
  buffer: Buffer,
  boneMapOverrides: Record<string, string> = {}
): ModelValidationResult {
  let doc: GltfDocument;

  try {
    ({ json: doc } = parseGlb(buffer));
  } catch (error) {
    const message =
      error instanceof GlbParseError
        ? error.message
        : 'failed to parse GLB file';

    return {
      status: ModelValidationStatus.REJECTED,
      errors: [message],
      summary: null,
      boneMapReport: null,
    };
  }

  const { errors: structureErrors, summary } =
    validateGlbStructure(doc);

  if (structureErrors.length > 0) {
    return {
      status: ModelValidationStatus.REJECTED,
      errors: structureErrors,
      summary,
      boneMapReport: null,
    };
  }

  const nodes = doc.nodes ?? [];
  // Multi-mesh assets (VRM avatars in particular) commonly have one skin
  // per mesh, each covering only the joints that mesh deforms against —
  // the full armature only shows up once you union every skin's joints.
  const jointIndices = new Set(
    (doc.skins ?? []).flatMap((skin) => skin.joints)
  );
  const boneNames = [...jointIndices]
    .map((nodeIndex) => nodes[nodeIndex]?.name)
    .filter((name): name is string => Boolean(name));

  if (boneNames.length === 0) {
    return {
      status: ModelValidationStatus.REJECTED,
      errors: ['skin has no named joint nodes'],
      summary,
      boneMapReport: null,
    };
  }

  const { report } = resolveTargetBoneMap(
    boneNames,
    nodes,
    doc.extensions,
    boneMapOverrides
  );

  return {
    status:
      report.missing.length === 0
        ? ModelValidationStatus.VALID
        : ModelValidationStatus.NEEDS_ENGINE_VALIDATION,
    errors: [],
    summary,
    boneMapReport: report,
  };
}
