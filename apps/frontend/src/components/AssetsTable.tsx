import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { SeriesPoint } from '../api/types';
import { seriesColor } from '../lib/colors';
import { formatSigned, formatYen } from '../lib/format';
import { type Metric, pickMetric } from '../lib/metrics';
import { type RowLimit, rowLimitCount } from '../lib/rows';
import { productUnion } from '../lib/series';

// 商品毎の日別推移テーブル。行=基準日（降順）・列=商品（和集合）＋合計。選択指標のみ表示。
// グラフと同一の色スウォッチで識別を担保し、色覚多様性/低コントラスト時の relief（表ビュー）も兼ねる。
// 表示行数（rowLimit）ぶんだけが見える高さにし、超える行はスクロールで見る。
// 狭い画面では列幅が詰められて 1 行が縦長になり、見える行が減る。基準日・金額は折り返さず
// 横スクロールに逃がし、長い商品名の見出しだけ最小幅（min-w-32）を確保したうえで折り返す。
// 最小幅は狭い画面（sm 未満）に限る。全幅で効かせると短い商品名の列まで広がり、デスクトップで
// 1 行に収まっていた長い商品名が押し出されて折り返してしまう。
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
            <th className="whitespace-nowrap px-3 py-2 text-left font-medium text-neutral-500 dark:text-neutral-400">
              基準日
            </th>
            {products.map((name, index) => (
              <th
                key={name}
                className="px-3 py-2 font-medium max-sm:min-w-32 text-neutral-700 dark:text-neutral-200"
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
            <th className="whitespace-nowrap px-3 py-2 font-semibold text-neutral-700 dark:text-neutral-200">
              合計
            </th>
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
                <td className="whitespace-nowrap px-3 py-1.5 text-left tabular-nums text-neutral-500 dark:text-neutral-400">
                  {point.base_date}
                </td>
                {products.map((name) => {
                  const product = byName.get(name);
                  return (
                    <td
                      key={name}
                      className="whitespace-nowrap px-3 py-1.5 tabular-nums text-neutral-800 dark:text-neutral-100"
                    >
                      {product ? format(pickMetric(product, metric)) : '—'}
                    </td>
                  );
                })}
                <td className="whitespace-nowrap px-3 py-1.5 font-medium tabular-nums text-neutral-900 dark:text-white">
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
 * 測り直す契機は2つ:
 * - 毎レンダー: 期間・指標の切り替えで先頭 N 行の高さが変わっても、テーブル全体の大きさは
 *   他の行と相殺されて変わらない場合があり、ResizeObserver だけでは検知できない
 * - テーブル・コンテナの大きさの変化（ResizeObserver）: 画面幅の変化による折り返しの変化と、
 *   横スクロールバーの出現・消失（テーブルの大きさは変わらずコンテナの内寸だけが変わる）
 */
function useRowLimitHeight(rowLimit: RowLimit) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [value, setValue] = useState<number | undefined>(undefined);

  const measure = useCallback(() => {
    const container = containerRef.current;
    const bodyRows = tableRef.current?.tBodies[0]?.rows;
    const count = rowLimitCount(rowLimit);
    if (!container || !bodyRows) return;
    // 全件指定・行数が上限以下なら高さを制限しない。
    if (count === null || bodyRows.length <= count) {
      setValue(undefined);
      return;
    }
    const lastVisible = bodyRows[count - 1];
    // 枠線と横スクロールバーのぶん（offsetHeight − clientHeight）を足し、N 行目が欠けないようにする。
    const chrome = container.offsetHeight - container.clientHeight;
    setValue(lastVisible.offsetTop + lastVisible.offsetHeight + chrome);
  }, [rowLimit]);

  // 依存配列なし（毎レンダー）。同じ高さなら setValue は再レンダーを起こさないので収束する。
  useLayoutEffect(() => {
    measure();
  });

  useLayoutEffect(() => {
    const container = containerRef.current;
    const table = tableRef.current;
    if (!container || !table) return;
    const observer = new ResizeObserver(measure);
    observer.observe(table);
    observer.observe(container);
    return () => observer.disconnect();
  }, [measure]);

  return { containerRef, tableRef, value };
}
