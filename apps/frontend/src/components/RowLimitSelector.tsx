import { ROW_LIMITS, type RowLimit } from '../lib/rows';
import { SegmentedControl } from './SegmentedControl';

export function RowLimitSelector({
  value,
  onChange,
}: {
  value: RowLimit;
  onChange: (limit: RowLimit) => void;
}) {
  return (
    <SegmentedControl options={ROW_LIMITS} value={value} onChange={onChange} ariaLabel="表示行数" />
  );
}
