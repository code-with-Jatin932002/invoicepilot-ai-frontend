import { useEffect, useState } from 'react';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/States';
import type { StoredDocument } from './api';
import { fetchDocument } from './documentFile';
import { ACCEPTED_TYPES } from './uploadRules';

export function DocumentPreview({ recordUrl, document }: { recordUrl: string; document: StoredDocument }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const { id, fileName, mimeType, size } = document;
  // Only known file types are rendered. Anything else, such as HTML, could run scripts.
  const isSupported = mimeType in ACCEPTED_TYPES;

  useEffect(() => {
    if (!isSupported) return;
    const controller = new AbortController();
    let objectUrl = '';
    fetchDocument(recordUrl, { id, fileName, mimeType, size }, { signal: controller.signal })
      .then((blob) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => {
      controller.abort();
      URL.revokeObjectURL(objectUrl);
    };
  }, [recordUrl, id, fileName, mimeType, size, isSupported]);

  if (!isSupported) return <p className="px-5 pb-5 text-sm text-muted">{fileName} cannot be previewed.</p>;
  if (failed) return <EmptyState title="The document could not be loaded">Reload the page to try again.</EmptyState>;
  if (!url) return <Skeleton className="mx-5 mb-5 h-96" />;
  return mimeType === 'application/pdf' ? (
    <iframe src={`${url}#navpanes=0&view=FitH`} title={fileName} className="h-[42rem] w-full rounded-b-lg xl:h-[calc(100vh-11rem)]" />
  ) : (
    <img src={url} alt={`Scan of ${fileName}`} className="mx-auto max-h-[42rem] object-contain px-5 pb-5 xl:max-h-[calc(100vh-11rem)]" />
  );
}
