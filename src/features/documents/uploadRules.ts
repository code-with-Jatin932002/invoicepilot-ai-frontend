export const ACCEPTED_TYPES: Record<string, string> = {
  'application/pdf': 'PDF',
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
};
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Early feedback only. The backend checks the real file content. */
export function checkFile(file: File): string | null {
  if (!(file.type in ACCEPTED_TYPES)) return 'Only PDF, JPG and PNG files can be uploaded';
  if (file.size > MAX_FILE_BYTES) return 'The file is larger than 10 MB';
  if (file.size === 0) return 'The file is empty';
  return null;
}
