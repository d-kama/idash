import { describe, expect, it } from 'vitest';
import { DEFAULT_ROW_LIMIT, parseRowLimit, rowLimitCount } from './rows';

describe('parseRowLimit', () => {
  it('選択肢にある保存値はそのまま返す', () => {
    expect(parseRowLimit('5')).toBe('5');
    expect(parseRowLimit('20')).toBe('20');
    expect(parseRowLimit('ALL')).toBe('ALL');
  });

  it('未保存（null）は既定値', () => {
    expect(parseRowLimit(null)).toBe(DEFAULT_ROW_LIMIT);
  });

  it('選択肢にない値は既定値', () => {
    expect(parseRowLimit('7')).toBe(DEFAULT_ROW_LIMIT);
    expect(parseRowLimit('all')).toBe(DEFAULT_ROW_LIMIT);
    expect(parseRowLimit('')).toBe(DEFAULT_ROW_LIMIT);
  });
});

describe('rowLimitCount', () => {
  it('行数の選択肢は数値に変換する', () => {
    expect(rowLimitCount('5')).toBe(5);
    expect(rowLimitCount('10')).toBe(10);
  });

  it('全件は上限なし（null）', () => {
    expect(rowLimitCount('ALL')).toBeNull();
  });
});
