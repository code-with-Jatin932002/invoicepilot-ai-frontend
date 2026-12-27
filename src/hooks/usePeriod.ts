import { toDateInput } from '../lib/format';
import type { ListParams } from './useListParams';

const startOf = (year: number, month: number) => toDateInput(new Date(year, month, 1));

function getPresets() {
  const now = new Date();
  const [year, month, today] = [now.getFullYear(), now.getMonth(), toDateInput(now)];
  return {
    '12': { label: 'Last 12 months', from: startOf(year, month - 11), to: today },
    '3': { label: 'Last 3 months', from: startOf(year, month - 2), to: today },
    '1': { label: 'This month', from: startOf(year, month), to: today },
    year: { label: 'This year', from: `${year}-01-01`, to: `${year}-12-31` },
    before: { label: 'Last year', from: `${year - 1}-01-01`, to: `${year - 1}-12-31` },
  };
}

/** The period in the URL, or the last 12 months. */
export function usePeriod(list: ListParams) {
  const presets = getPresets();
  const from = list.get('from') || presets['12'].from;
  const to = list.get('to') || presets['12'].to;
  const preset = Object.entries(presets).find(([, p]) => p.from === from && p.to === to)?.[0] ?? '';
  return {
    from,
    to,
    preset,
    options: [
      ...(preset ? [] : [{ value: '', label: 'Own period', disabled: true }]),
      ...Object.entries(presets).map(([value, { label }]) => ({ value, label })),
    ],
    choose: (key: string) => {
      const { from: first, to: last } = presets[key as keyof typeof presets];
      list.setAll({ from: first, to: last });
    },
  };
}
