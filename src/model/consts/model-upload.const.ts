export const modelUpload = {
  maxSizeBytes: 100 * 1024 * 1024, // 100 MB
  contentType: 'model/gltf-binary',
  type: 'model',
  keyPrefix: 'models',
  defaultFileExtension: 'glb',
  allowedFileExtensions: ['glb', 'vrm'],
  uploadUrlExpiresSeconds: 900,
} as const;
