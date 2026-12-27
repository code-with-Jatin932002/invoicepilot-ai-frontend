import axios from 'axios';
import { api, toApiError, type ApiError } from './api';
import { saveBlob } from './saveBlob';

/** Downloads a generated file. Throws an ApiError, whose text arrives as a file too. */
export async function downloadFile(url: string, params: Record<string, string>, fileName: string): Promise<void> {
  try {
    saveBlob((await api.get<Blob>(url, { params, responseType: 'blob' })).data, fileName);
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
      const body = await error.response.data
        .text()
        .then((text) => (JSON.parse(text) as { error?: ApiError }).error)
        .catch(() => undefined);
      if (body) throw body;
    }
    throw toApiError(error);
  }
}
