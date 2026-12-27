import { LoaderCircle } from 'lucide-react';
import { Panel } from '../../components/ui/Panel';

export const ReadingNotice = () => (
  <Panel>
    <p role="status" className="flex items-center gap-3 text-sm text-ink">
      <LoaderCircle size={18} aria-hidden className="shrink-0 animate-spin text-accent motion-reduce:animate-none" />
      The AI is reading this document. This usually takes a few seconds.
    </p>
  </Panel>
);
