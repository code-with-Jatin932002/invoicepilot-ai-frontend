import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { TextareaField } from '../../components/ui/Field';
import { Panel } from '../../components/ui/Panel';
import { useSubmit } from '../../hooks/useSubmit';
import { formatDateTime } from '../../lib/format';
import { useAddCommentMutation, useGetWorkflowQuery } from './api';

export function CommentPanel({ invoiceId }: { invoiceId: string }) {
  const { currentData } = useGetWorkflowQuery(invoiceId);
  const [addComment] = useAddCommentMutation();
  const { onSubmit, pending, error, fieldError } = useSubmit(async ({ body = '' }, form) => {
    await addComment({ invoiceId, body }).unwrap();
    form.reset();
  });
  if (!currentData) return null;
  const { comments, can } = currentData;

  return (
    <Panel title="Comments" description="Visible to everyone in the organization. They cannot be edited or deleted.">
      <div className="space-y-5">
        {comments.length ? (
          <ol className="space-y-4 text-sm">
            {comments.map((comment) => (
              <li key={comment.id}>
                <p className="text-muted">
                  <span className="font-medium text-ink">{comment.authorName}</span>, {formatDateTime(comment.createdAt)}
                </p>
                <p className="mt-0.5 break-words whitespace-pre-line text-ink">{comment.body}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted">No comments yet.</p>
        )}
        {can.comment && (
          <form onSubmit={onSubmit} className="space-y-3">
            {error && !error.fields && <Alert>{error.message}</Alert>}
            <TextareaField label="New comment" name="body" rows={2} required maxLength={2000} error={fieldError('body')} />
            <Button type="submit" variant="secondary" size="sm" pending={pending}>
              Add comment
            </Button>
          </form>
        )}
      </div>
    </Panel>
  );
}
