import { useLayoutEffect, useRef, useState } from 'react';
import type { SeriesPoint } from '../api/types';
import { seriesColor } from '../lib/colors';
import { formatSigned, formatYen } from '../lib/format';
import { type Metric, pickMetric } from '../lib/metrics';
import { type RowLimit, rowLimitCount } from '../lib/rows';
import { productUnion } from '../lib/series';

// 商品毎の日別推移テーブル。行=基準日（降順）・列=商品（和集合）＋合計。選択指標のみ表示。
// グラフと同一の色スウォッチで識別を担保し、色覚多様性/低コントラスト時の relief（表ビュー）も兼ねる。
// 表示行数（rowLimit）ぶんだけが見える高さにし、超える行はスクロールで見る。
export function AssetsTable({
  series,
  metric,
  rowLimit,
}: {
  series: SeriesPoint[];
  metric: Metric;
  rowLimit: RowLimit;
}) {
  const products = productUnion(series);
  const rows = [...series].reverse(); // 基準日降順
  const format = metric === 'profit_loss' ? formatSigned : formatYen;
  const maxHeight = useRowLimitHeight(rowLimit);

  return (
    <div
      ref={maxHeight.containerRef}
      style={{ maxHeight: maxHeight.value }}
      className="overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-800"
    >
      <table ref={maxHeight.tableRef} className="min-w-full border-collapse text-right text-sm">
        <thead className="sticky top-0 bg-neutral-50 dark:bg-neutral-900">
          <tr>
            <th className="px-3 py-2 text-left font-medium text-neutral-500 dark:text-neutral-400">
              基準日
            </th>
            {products.map((name, index) => (
              <th
                key={name}
                className="px-3 py-2 font-medium text-neutral-700 dark:text-neutral-200"
              >
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: seriesColor(index) }}
                  />
                  {name}
                </span>
              </th>
            ))}
            <th className="px-3 py-2 font-semibold text-neutral-700 dark:text-neutral-200">合計</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((point) => {
            const byName = new Map(point.products.map((product) => [product.name, product]));
            return (
              <tr
                key={point.base_date}
                className="border-t border-neutral-100 dark:border-neutral-800"
              >
                <td className="px-3 py-1.5 text-left tabular-nums text-neutral-500 dark:text-neutral-400">
                  {point.base_date}
                </td>
                {products.map((name) => {
                  const product = byName.get(name);
                  return (
                    <td
                      key={name}
                      className="px-3 py-1.5 tabular-nums text-neutral-800 dark:text-neutral-100"
                    >
                      {product ? format(pickMetric(product, metric)) : '—'}
                    </td>
                  );
                })}
                <td className="px-3 py-1.5 font-medium tabular-nums text-neutral-900 dark:text-white">
                  {format(pickMetric(point.total, metric))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * 表示行数ぶん（sticky ヘッダー＋先頭 N 行）がちょうど収まるスクロール領域の高さを返す。
 * 行高は文字サイズ・商品名の折り返し・画面幅で変わるため固定値で計算せず、実測する。
 * テーブルの大きさが変わるたび（列や行の増減・画面幅の変化）ResizeObserver で測り直す。
 */
function useRowLimitHeight(rowLimit: RowLimit) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [value, setValue] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const table = tableRef.current;
    if (!container || !table) return;
    const count = rowLimitCount(rowLimit);

    const measure = () => {
      const bodyRows = table.tBodies[0]?.rows;
      // 全件指定・行数が上限以下なら高さを制限しない。
      if (count === null || !bodyRows || bodyRows.length <= count) {
        setValue(undefined);
        return;
      }
      const lastVisible = bodyRows[count - 1];
      // 枠線と横スクロールバーのぶん（offsetHeight − clientHeight）を足し、N 行目が欠けないようにする。
      const chrome = container.offsetHeight - container.clientHeight;
      setValue(lastVisible.offsetTop + lastVisible.offsetHeight + chrome);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    return () => observer.disconnect();
  }, [rowLimit]);

  return { containerRef, tableRef, value };
}
