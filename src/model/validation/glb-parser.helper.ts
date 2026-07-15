export type GltfNode = {
  name?: string;
  children?: number[];
};

export type GltfPrimitive = {
  attributes: Record<string, number>;
  indices?: number;
};

export type GltfMesh = {
  primitives: GltfPrimitive[];
};

export type GltfSkin = {
  joints: number[];
};

export type GltfImage = {
  uri?: string;
  bufferView?: number;
};

export type GltfAccessor = {
  componentType?: number;
  count?: number;
  type?: string;
};

export type GltfDocument = {
  asset?: { version?: string };
  nodes?: GltfNode[];
  meshes?: GltfMesh[];
  skins?: GltfSkin[];
  images?: GltfImage[];
  textures?: unknown[];
  accessors?: GltfAccessor[];
  extensionsUsed?: string[];
  extensionsRequired?: string[];
  extensions?: Record<string, unknown>;
};

export type GlbParseResult = {
  json: GltfDocument;
  hasBinChunk: boolean;
};

export class GlbParseError extends Error {}

const GLB_MAGIC = 'glTF';
const JSON_CHUNK_TYPE = 'JSON';
const BIN_CHUNK_TYPE_PREFIX = 'BIN';
const HEADER_LENGTH = 12;
const CHUNK_HEADER_LENGTH = 8;

/**
 * Parses the GLB binary container (12-byte header + JSON/BIN chunks) without
 * pulling in a full glTF SDK — this only needs the JSON document to run
 * structural + bone-name checks, not to actually render the asset.
 */
export function parseGlb(buffer: Buffer): GlbParseResult {
  if (buffer.length < HEADER_LENGTH) {
    throw new GlbParseError('file is too small to be a valid GLB');
  }

  const magic = buffer.toString('ascii', 0, 4);
  if (magic !== GLB_MAGIC) {
    throw new GlbParseError(
      'not a valid GLB file (missing glTF magic bytes)'
    );
  }

  const version = buffer.readUInt32LE(4);
  if (version !== 2) {
    throw new GlbParseError(`unsupported glTF version: ${version}`);
  }

  const totalLength = buffer.readUInt32LE(8);
  if (totalLength > buffer.length) {
    throw new GlbParseError(
      'GLB length header exceeds actual file size'
    );
  }

  let offset = HEADER_LENGTH;
  let json: GltfDocument | null = null;
  let hasBinChunk = false;

  while (offset < totalLength) {
    if (offset + CHUNK_HEADER_LENGTH > buffer.length) {
      throw new GlbParseError('truncated GLB chunk header');
    }

    const chunkLength = buffer.readUInt32LE(offset);
    const chunkType = buffer.toString(
      'ascii',
      offset + 4,
      offset + CHUNK_HEADER_LENGTH
    );
    const chunkStart = offset + CHUNK_HEADER_LENGTH;
    const chunkEnd = chunkStart + chunkLength;

    if (chunkEnd > buffer.length) {
      throw new GlbParseError('truncated GLB chunk data');
    }

    if (chunkType === JSON_CHUNK_TYPE) {
      try {
        json = JSON.parse(
          buffer.toString('utf8', chunkStart, chunkEnd)
        ) as GltfDocument;
      } catch {
        throw new GlbParseError('GLB JSON chunk is not valid JSON');
      }
    } else if (chunkType.startsWith(BIN_CHUNK_TYPE_PREFIX)) {
      hasBinChunk = true;
    }

    offset = chunkEnd;
  }

  if (!json) {
    throw new GlbParseError('GLB file has no JSON chunk');
  }

  return { json, hasBinChunk };
}
