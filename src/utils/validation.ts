export interface FileValidationResult {
  valid: boolean;
  reason?: string;
  extension: string;
}

const SUPPORTED_EXTENSIONS = ['mp4', 'm4v', 'webm', 'mov', 'mkv'];

export function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().trim().split('.');
  return parts.length > 1 ? parts[parts.length - 1] : '';
}

export function validateVideoFile(file: { name: string; type: string; size: number }): FileValidationResult {
  const ext = getFileExtension(file.name);

  if (file.size <= 0) {
    return {
      valid: false,
      extension: ext,
      reason: 'The selected file is 0 bytes and contains no media data.',
    };
  }

  const isVideoMime = file.type.startsWith('video/');
  const isKnownExt = SUPPORTED_EXTENSIONS.includes(ext);

  if (!isVideoMime && !isKnownExt) {
    return {
      valid: false,
      extension: ext,
      reason: `Unsupported file "${file.name}". Upload a browser-decodable MP4, WebM, or MOV video file.`,
    };
  }

  if (file.size > 1024 * 1024 * 1024) {
    return {
      valid: false,
      extension: ext,
      reason: 'File exceeds 1 GB browser memory safety limit. Trim or compress the source video before processing.',
    };
  }

  return {
    valid: true,
    extension: ext || (isVideoMime ? file.type.split('/')[1] : 'mp4'),
  };
}

export function sanitizeCustomPalette(input: string): string {
  const cleaned = input.replace(/[\r\n]/g, '');
  if (cleaned.length < 2) return ' .,:;+*?%S#@';
  return cleaned.slice(0, 96);
}
