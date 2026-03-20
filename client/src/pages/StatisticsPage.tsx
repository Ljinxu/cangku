import { useState } from 'react';
import ReactECharts from 'echarts-for-react';
import { getSummary, exportExcel } from '../api/statistics';
import type { SummaryRow } from '../types';

type Granularity = 'day' | 'week' | 'month';

const granularityOptions: { value: Granularity; label: string }[] = [
  { value: 'day', label: '日' },
  { value: 'week', label: '周' },
  { value: 'month', label: '月' },
];

function StatisticsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

  const [startDate, setStartDate] = useState(thirtyDaysAgo);
  const [endDate, setEndDate] = useState(today);
  const [granularity, setGranularity] = useState<Granularity>('day');
  const [rows, setRows] = useState<SummaryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleQuery() {
    if (!startDate || !endDate) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getSummary(startDate, endDate, granularity);
      setRows(data);
    } catch {
      setError('查询统计数据失败');
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    if (!startDate || !endDate) return;
    try {
      await exportExcel(startDate, endDate, granularity);
    } catch {
      setError('导出 Excel 失败');
    }
  }

  const chartOption = {
    tooltip: { trigger: 'axis' as const },
    legend: { data: ['入库量', '出库量', '净变化量'] },
    xAxis: {
      type: 'category' as const,
      data: rows.map((r) => r.period),
    },
    yAxis: { type: 'value' as const },
    series: [
      {
        name: '入库量',
        type: 'bar' as const,
        data: rows.map((r) => r.totalInbound),
      },
      {
        name: '出库量',
        type: 'bar' as const,
        data: rows.map((r) => r.totalOutbound),
      },
      {
        name: '净变化量',
        type: 'line' as const,
        data: rows.map((r) => r.netChange),
      },
    ],
  };

  return (
    <div>
      <h2>统计报表</h2>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="toolbar">
        <div className="search-bar" style={{ gap: 8, display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
          <label>
            开始日期：
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </label>
          <label>
            结束日期：
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </label>
          <div style={{ display: 'flex', gap: 4 }}>
            {granularityOptions.map((opt) => (
              <button
                key={opt.value}
                className="btn btn-sm"
                style={{
                  background: granularity === opt.value ? '#1890ff' : undefined,
                  color: granularity === opt.value ? '#fff' : undefined,
                }}
                onClick={() => setGranularity(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button className="btn" onClick={handleQuery} disabled={loading}>
            {loading ? '查询中...' : '查询'}
          </button>
          <button className="btn" onClick={handleExport} disabled={rows.length === 0}>
            导出 Excel
          </button>
        </div>
      </div>

      {rows.length > 0 && (
        <>
          <ReactECharts option={chartOption} style={{ height: 400, marginBottom: 16 }} />

          <table className="data-table">
            <thead>
              <tr>
                <th>时间段</th>
                <th>入库总量</th>
                <th>出库总量</th>
                <th>净变化量</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.period}>
                  <td>{row.period}</td>
                  <td>{row.totalInbound}</td>
                  <td>{row.totalOutbound}</td>
                  <td>{row.netChange}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {!loading && rows.length === 0 && (
        <p style={{ textAlign: 'center', color: '#999', marginTop: 32 }}>
          请选择时间范围后点击"查询"查看统计数据
        </p>
      )}
    </div>
  );
}

export default StatisticsPage;
