import { FileText, UploadCloud } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { baseApi } from '../../app/baseApi';
import { useAppDispatch } from '../../app/store';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Panel } from '../../components/ui/Panel';
import { api, toApiError } from '../../lib/api';
import { formatFileSize } from '../../lib/format';
import { ACCEPTED_TYPES, checkFile } from './uploadRules';

interface Item {
  id: string;
  file: File;
  state: 'waiting' | 'uploading' | 'done' | 'failed';
  progress: number;
  error?: string;
  /** Rejected before upload, so trying again cannot help. */
  isInvalid?: boolean;
  recordId?: string;
}

interface Props {
  title: string;
  description: string;
  dropLabel: string;
  linkLabel: string;
  /** Same path in the API and in the app. */
  baseUrl: string;
  back: { to: string; label: string };
  tag: 'Invoice' | 'PurchaseOrder';
}

export function UploadPage({ title, description, dropLabel, linkLabel, baseUrl, back, tag }: Props) {
  const [items, setItems] = useState<Item[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const dispatch = useAppDispatch();

  const update = (id: string, change: Partial<Item>) =>
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...change } : item)));

  const upload = async ({ id, file }: Item) => {
    update(id, { state: 'uploading', progress: 0, error: undefined });
    try {
      const body = new FormData();
      body.append('file', file);
      const { data } = await api.post<{ id: string }>(`${baseUrl}/upload`, body, {
        onUploadProgress: ({ progress }) => update(id, { progress: Math.round((progress ?? 0) * 100) }),
      });
      update(id, { state: 'done', recordId: data.id });
      dispatch(baseApi.util.invalidateTags([tag, 'Report']));
    } catch (err) {
      update(id, {
        state: 'failed',
        error: toApiError(err).message,
      });
    }
  };

  // One at a time, so a large batch does not run into the API rate limit.
  const enqueue = (item: Item) => {
    update(item.id, { state: 'waiting' });
    queue.current = queue.current.then(() => upload(item));
  };

  const add = (files: FileList | null) => {
    const added = Array.from(files ?? [], (file): Item => {
      const error = checkFile(file) ?? undefined;
      return { id: crypto.randomUUID(), file, state: error ? 'failed' : 'waiting', progress: 0, error, isInvalid: !!error };
    });
    setItems((current) => [...added, ...current]);
    added.filter((item) => !item.error).forEach(enqueue);
  };

  return (
    <>
      <PageHeader title={title} description={description} back={back} />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          add(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center rounded-lg border-2 border-dashed px-6 py-14 text-center transition-colors ${
          isDragging ? 'border-accent bg-accent-soft' : 'border-line-strong bg-surface'
        }`}
      >
        <UploadCloud size={32} aria-hidden className="text-accent" />
        <p className="mt-3 font-medium text-ink">{dropLabel}</p>
        <p className="mt-1 mb-5 text-sm text-muted">PDF, JPG or PNG, up to 10 MB each</p>
        <Button onClick={() => input.current?.click()}>Choose files</Button>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          aria-label={title}
          accept={Object.keys(ACCEPTED_TYPES).join(',')}
          onChange={(e) => {
            add(e.target.files);
            // Allows choosing the same file again.
            e.target.value = '';
          }}
        />
      </div>

      {items.length > 0 && (
        <Panel title="Files" flush>
          <ul className="divide-y divide-line border-t border-line" aria-live="polite">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 px-5 py-3.5 text-sm">
                <FileText size={20} aria-hidden className="shrink-0 text-muted" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{item.file.name}</p>
                  {item.error ? (
                    <p className="text-negative">{item.error}</p>
                  ) : (
                    <p className="text-muted">{formatFileSize(item.file.size)}</p>
                  )}
                  {item.state === 'uploading' && (
                    <progress
                      value={item.progress}
                      max={100}
                      aria-label={`Uploading ${item.file.name}`}
                      className="mt-1.5 h-1.5 w-full accent-accent"
                    />
                  )}
                </div>
                {item.state === 'waiting' && <span className="text-muted">Waiting</span>}
                {item.state === 'done' && item.recordId && (
                  <Link to={`${baseUrl}/${item.recordId}`} className="font-medium text-accent underline">
                    {linkLabel}
                  </Link>
                )}
                {item.state === 'failed' && !item.isInvalid && (
                  <Button variant="secondary" size="sm" onClick={() => enqueue(item)}>
                    Try again
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
