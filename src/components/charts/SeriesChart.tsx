import { useState } from 'react';
import { Bar, BarChart, BarStack, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '../ui/Button';
import { Panel } from '../ui/Panel';

export interface Series {
  key: string;
  label: string;
}
interface Props {
  title: string;
  description?: string;
  /** Header of the first table column, such as "Month" */
  categoryLabel: string;
  data: ({ label: string } & Record<string, string>)[];
  /** One or two. Colours belong to the position, so they never change with the data. */
  series: Series[];
  /** The series are parts of one total. */
  isStacked?: boolean;
  format: (value: string | number, isShort?: boolean) => string;
  empty: string;
}

const COLORS = ['var(--chart)', 'var(--chart-2)'];
const tick = { fill: 'var(--muted)', fontSize: 12 };

/** Columns over time, with a legend, a tooltip and the same numbers as a table. */
export function SeriesChart({ title, description, categoryLabel, data, series, isStacked, format, empty }: Props) {
  const [asTable, setAsTable] = useState(false);
  const isEmpty = data.every((row) => series.every(({ key }) => Number(row[key]) === 0));
  const points = data.map((row) => ({
    label: row.label,
    ...Object.fromEntries(series.map(({ key }) => [key, Number(row[key])])),
  }));
  const totalOf = (row: Record<string, unknown>) => series.reduce((n, { key }) => n + Number(row[key]), 0);
  const hasTotal = isStacked && series.length > 1;
  const bars = series.map(({ key }, i) => (
    <Bar
      key={key}
      dataKey={key}
      fill={COLORS[i]}
      maxBarSize={24}
      radius={isStacked ? 0 : [4, 4, 0, 0]}
      // In the colour of the background: a gap between parts that touch.
      stroke={isStacked ? 'var(--surface)' : undefined}
      isAnimationActive={false}
    />
  ));

  return (
    <Panel
      title={title}
      description={description}
      action={
        !isEmpty && (
          <Button variant="ghost" size="sm" className="shrink-0" onClick={() => setAsTable(!asTable)}>
            {asTable ? 'Show chart' : 'Show table'}
          </Button>
        )
      }
    >
      {isEmpty ? (
        <p className="py-8 text-center text-sm text-muted">{empty}</p>
      ) : asTable ? (
        <div className="max-h-80 overflow-auto" role="region" aria-label={title} tabIndex={0}>
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <thead className="sticky top-0 bg-surface">
              <tr className="border-b border-line text-left text-muted">
                <th className="py-2 pr-4 font-medium">{categoryLabel}</th>
                {series.map(({ key, label }) => (
                  <th key={key} className="py-2 pl-4 text-right font-medium">
                    {label}
                  </th>
                ))}
                {hasTotal && <th className="py-2 pl-4 text-right font-medium">Total</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="py-2 pr-4 text-left font-normal whitespace-nowrap">
                    {row.label}
                  </th>
                  {series.map(({ key }) => (
                    <td key={key} className="py-2 pl-4 text-right tabular-nums">
                      {format(row[key] ?? 0)}
                    </td>
                  ))}
                  {hasTotal && <td className="py-2 pl-4 text-right tabular-nums">{format(totalOf(row))}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {series.length > 1 && (
            <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
              {series.map(({ key, label }, i) => (
                <li key={key} className="flex items-center gap-2">
                  <span aria-hidden className="size-2.5 rounded-xs" style={{ background: COLORS[i] }} />
                  {label}
                </li>
              ))}
            </ul>
          )}
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={points} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barGap={2} title={title}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={{ stroke: 'var(--line-strong)' }} />
              <YAxis
                width={64}
                tick={tick}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value: number) => format(value, true)}
              />
              <Tooltip
                cursor={{ fill: 'var(--subtle)' }}
                content={({ active, payload, label }) =>
                  active && payload?.length ? (
                    <div className="rounded-md border border-line bg-surface px-3 py-2 text-sm shadow-lg">
                      <p className="text-muted">{label}</p>
                      {series.map(({ key, label: name }, i) => (
                        <p key={key} className="mt-1 flex items-center gap-2 text-ink">
                          {series.length > 1 && (
                            <span aria-hidden className="size-2.5 rounded-xs" style={{ background: COLORS[i] }} />
                          )}
                          <span className="font-semibold tabular-nums">
                            {format(payload.find((p) => p.dataKey === key)?.value as number)}
                          </span>
                          {series.length > 1 && <span className="text-muted">{name}</span>}
                        </p>
                      ))}
                    </div>
                  ) : null
                }
              />
              {isStacked ? <BarStack radius={[4, 4, 0, 0]}>{bars}</BarStack> : bars}
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </Panel>
  );
}
