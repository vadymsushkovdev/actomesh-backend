import { GltfDocument } from '@src/model/validation/glb-parser.helper';

const UNSUPPORTED_COMPRESSION_EXTENSIONS = [
  'KHR_draco_mesh_compression',
  'EXT_meshopt_compression',
];

export const MODEL_VALIDATION_BUDGETS = {
  maxTriangles: 200_000,
  maxTextures: 20,
} as const;

export type GlbStructureSummary = {
  meshCount: number;
  skinnedMeshCount: number;
  textureCount: number;
  approximateTriangleCount: number;
};

/**
 * Fast, deterministic structural checks a preflight can do without a real
 * glTF/Blender importer: mesh/skin presence, skinning attributes, known
 * unsupported compression extensions, external texture references,
 * malformed accessors, and size/triangle/texture budgets. This does NOT
 * verify the asset actually imports correctly, that skin weights/bind poses
 * are valid, or deformation quality — only the engine's Blender path can do
 * that.
 */
export function validateGlbStructure(doc: GltfDocument): {
  errors: string[];
  summary: GlbStructureSummary;
} {
  const errors: string[] = [];
  const meshes = doc.meshes ?? [];
  const accessors = doc.accessors ?? [];

  if (meshes.length === 0) {
    errors.push('no mesh found');
  }

  if ((doc.skins ?? []).length === 0) {
    errors.push('no armature/skin found');
  }

  const primitives = meshes.flatMap((mesh) => mesh.primitives ?? []);
  const skinnedPrimitives = primitives.filter(
    (primitive) =>
      primitive.attributes?.JOINTS_0 !== undefined &&
      primitive.attributes?.WEIGHTS_0 !== undefined
  );

  if (meshes.length > 0 && skinnedPrimitives.length === 0) {
    errors.push(
      'mesh is not skinned (missing JOINTS_0/WEIGHTS_0 vertex attributes)'
    );
  }

  const unsupportedCompression = (
    doc.extensionsRequired ?? []
  ).filter((extension) =>
    UNSUPPORTED_COMPRESSION_EXTENSIONS.includes(extension)
  );
  if (unsupportedCompression.length > 0) {
    errors.push(
      `unsupported required extension(s): ${unsupportedCompression.join(', ')}`
    );
  }

  const externalImages = (doc.images ?? []).filter(
    (image) =>
      typeof image.uri === 'string' && !image.uri.startsWith('data:')
  );
  if (externalImages.length > 0) {
    errors.push(
      'model references external texture URIs, which are not supported'
    );
  }

  accessors.forEach((accessor, index) => {
    if (
      accessor.componentType === undefined ||
      accessor.count === undefined ||
      accessor.type === undefined
    ) {
      errors.push(`accessor[${index}] is missing required fields`);
    }
  });

  const approximateTriangleCount = primitives.reduce(
    (total, primitive) => {
      const indexAccessor =
        primitive.indices !== undefined
          ? accessors[primitive.indices]
          : undefined;
      const positionIndex = primitive.attributes.POSITION;
      const positionAccessor =
        positionIndex !== undefined
          ? accessors[positionIndex]
          : undefined;
      const vertexCount =
        indexAccessor?.count ?? positionAccessor?.count ?? 0;

      return total + Math.floor(vertexCount / 3);
    },
    0
  );

  const textureCount = (doc.textures ?? []).length;

  if (
    approximateTriangleCount > MODEL_VALIDATION_BUDGETS.maxTriangles
  ) {
    errors.push(
      `triangle budget exceeded: ~${approximateTriangleCount} > ${MODEL_VALIDATION_BUDGETS.maxTriangles}`
    );
  }

  if (textureCount > MODEL_VALIDATION_BUDGETS.maxTextures) {
    errors.push(
      `texture budget exceeded: ${textureCount} > ${MODEL_VALIDATION_BUDGETS.maxTextures}`
    );
  }

  return {
    errors,
    summary: {
      meshCount: meshes.length,
      skinnedMeshCount: skinnedPrimitives.length,
      textureCount,
      approximateTriangleCount,
    },
  };
}
