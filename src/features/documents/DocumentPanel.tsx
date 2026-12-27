import { Download } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Panel } from '../../components/ui/Panel';
import { useToast } from '../../hooks/useToast';
import type { StoredDocument } from './api';
import { downloadDocument } from './documentFile';
import { DocumentPreview } from './DocumentPreview';

export function DocumentPanel({ recordUrl, documents }: { recordUrl: string; documents: StoredDocument[] }) {
  const [documentId, setDocumentId] = useState(documents[0]?.id);
  const [isDownloading, setIsDownloading] = useState(false);
  const document = documents.find((d) => d.id === documentId);
  const toast = useToast();

  if (!document) {
    return (
      <Panel title="Document">
        <p className="text-sm text-muted">No document is attached.</p>
      </Panel>
    );
  }
  const download = () => {
    setIsDownloading(true);
    downloadDocument(recordUrl, document)
      .catch(() => toast('The file could not be downloaded', 'error'))
      .finally(() => setIsDownloading(false));
  };
  return (
    <Panel
      title="Document"
      flush
      action={
        <Button variant="secondary" size="sm" pending={isDownloading} onClick={download}>
          <Download size={16} aria-hidden />
          Download
        </Button>
      }
    >
      {documents.length > 1 && (
        <div className="flex flex-wrap gap-2 px-5 pb-3">
          {documents.map((d) => (
            <Button
              key={d.id}
              size="sm"
              variant={d.id === documentId ? 'secondary' : 'ghost'}
              aria-pressed={d.id === documentId}
              onClick={() => setDocumentId(d.id)}
            >
              {d.fileName}
            </Button>
          ))}
        </div>
      )}
      <DocumentPreview key={document.id} recordUrl={recordUrl} document={document} />
    </Panel>
  );
}
