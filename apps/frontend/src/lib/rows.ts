// 日別推移テーブルの表示行数（スクロール領域に一度に見せる行数）。選択はブラウザに保存して引き継ぐ。

/** 表示行数の選択肢。'ALL' は高さを制限せず全行を表示する。 */
export type RowLimit = '5' | '10' | '20' | 'ALL';

export const ROW_LIMITS: readonly { key: RowLimit; label: string }[] = [
  { key: '5', label: '5行' },
  { key: '10', label: '10行' },
  { key: '20', label: '20行' },
  { key: 'ALL', label: '全件' },
] as const;

export const DEFAULT_ROW_LIMIT: RowLimit = '10';

export const ROW_LIMIT_STORAGE_KEY = 'idash.assetsTable.rowLimit';

/** 保存値を RowLimit に戻す。未保存・不正値（旧版の値や手書き換え）は既定値に寄せる。 */
export function parseRowLimit(value: string | null): RowLimit {
  return ROW_LIMITS.some(({ key }) => key === value) ? (value as RowLimit) : DEFAULT_ROW_LIMIT;
}

/** 表示する行数の上限を数値で返す。'ALL' は上限なし（null）。 */
export function rowLimitCount(limit: RowLimit): number | null {
  return limit === 'ALL' ? null : Number(limit);
}
