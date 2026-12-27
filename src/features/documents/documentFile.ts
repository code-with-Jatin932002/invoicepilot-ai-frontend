import { api } from '../../lib/api';
import { saveBlob } from '../../lib/saveBlob';
import type { StoredDocument } from './api';

/** Files need the access token, so they are fetched rather than linked. */
export async function fetchDocument(
  recordUrl: string,
  document: StoredDocument,
  options: { download?: boolean; signal?: AbortSignal } = {},
): Promise<Blob> {
  const { data } = await api.get<Blob>(`${recordUrl}/documents/${document.id}/file`, {
    responseType: 'blob',
    signal: options.signal,
    params: options.download ? { download: true } : undefined,
  });
  return new Blob([data], { type: document.mimeType });
}

export async function downloadDocument(recordUrl: string, document: StoredDocument): Promise<void> {
  saveBlob(await fetchDocument(recordUrl, document, { download: true }), document.fileName);
}
