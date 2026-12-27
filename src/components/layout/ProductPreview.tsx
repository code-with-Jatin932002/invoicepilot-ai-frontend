import { Check, TriangleAlert } from 'lucide-react';

const ROWS = [
  { item: 'A4 paper, 80 GSM', ordered: 10, billed: 10 },
  { item: 'Heavy duty stapler', ordered: 5, billed: 5 },
  { item: 'Printer toner', ordered: 4, billed: 6 },
];

/** Shows what the product does: an invoice checked line by line against its order. */
export function ProductPreview() {
  return (
    <aside className="hidden flex-col justify-center gap-10 bg-brand px-12 py-16 text-on-brand lg:flex xl:px-20">
      <div className="max-w-md">
        <p className="text-4xl leading-tight font-semibold tracking-tight text-balance">
          Every invoice, checked against its order.
        </p>
        <p className="mt-4 text-base text-pretty text-on-brand/80">
          Upload an invoice and see at once what fits, what differs and what was billed twice. Your team decides what is
          paid.
        </p>
      </div>
      <div aria-hidden className="max-w-md rounded-lg bg-surface text-sm text-ink shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <p className="font-semibold">Example invoice</p>
            <p className="text-muted">Compared with its purchase order</p>
          </div>
          <span className="rounded bg-caution-soft px-2 py-1 text-xs font-medium text-caution">1 difference</span>
        </div>
        <table className="w-full">
          <thead>
            <tr className="text-muted">
              <td className="pt-3 pb-1 pl-5">Item</td>
              <td className="pt-3 pb-1 text-right">Ordered</td>
              <td className="pt-3 pb-1 text-right">Billed</td>
              <td className="w-14" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {ROWS.map(({ item, ordered, billed }) => {
              const isSame = ordered === billed;
              return (
                <tr key={item} className={isSame ? '' : 'bg-caution-soft font-medium'}>
                  <td className="py-3 pl-5">{item}</td>
                  <td className="py-3 text-right tabular-nums">{ordered}</td>
                  <td className="py-3 text-right tabular-nums">{billed}</td>
                  <td className="py-3 pr-5">
                    {isSame ? (
                      <Check size={16} className="ml-auto text-positive" />
                    ) : (
                      <TriangleAlert size={16} className="ml-auto text-caution" />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="border-t border-line px-5 py-3.5 text-muted">2 more toners were billed than ordered.</p>
      </div>
    </aside>
  );
}
