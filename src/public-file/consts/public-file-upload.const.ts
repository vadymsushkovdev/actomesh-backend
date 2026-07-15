export const publicFileUpload = {
  maxSizeBytes: 20 * 1024 * 1024, // 20 MB
  maxDurationSeconds: 15,
  contentType: 'video/mp4',
  type: 'video',
  keyPrefix: 'videos',
  fileExtension: 'mp4',
  uploadUrlExpiresSeconds: 900,
} as const;
