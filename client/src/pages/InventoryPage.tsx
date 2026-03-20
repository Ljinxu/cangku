import { useState, useEffect, useCallback } from 'react';
import { useScanner } from '../contexts/ScannerContext';
import ManualInputFallback from '../components/ManualInputFallback';
import { listInventory, getInventoryByCode } from '../api/inventory';
import type { InventoryOverviewItem, Inventory, ApiError } from '../types';

function InventoryPage() {
  const { registerOnScan } = useScanner();

  // List state
  const [items, setItems] = useState<InventoryOverviewItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [size] = useState(20);
  const [category, setCategory] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(false);

  // Detail state (shown when a code is scanned)
  const [detail, setDetail] = useState<Inventory | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const totalPages = Math.max(1, Math.ceil(total / size));

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const result = await listInventory(
        category || undefined,
        'quantity',
        sortOrder,
        page,
        size,
      );
      setItems(result.data);
      setTotal(result.total);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [category, sortOrder, page, size]);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  const handleCodeScanned = useCallback(async (code: string) => {
    setDetailError(null);
    setDetail(null);
    try {
      const inv = await getInventoryByCode(code);
      setDetail(inv);
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: ApiError; status?: number } }).response;
      if (resp?.status === 404) {
        setDetailError(`未识别的货物编码：${code}`);
      } else {
        setDetailError(resp?.data?.message ?? '查询库存失败');
      }
    }
  }, []);

  useEffect(() => {
    registerOnScan(handleCodeScanned);
  }, [registerOnScan, handleCodeScanned]);

  function handleCategoryFilter(value: string) {
    setCategory(value);
    setPage(1);
  }

  function toggleSortOrder() {
    setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    setPage(1);
  }

  return (
    <div>
      <h2>库存总览</h2>

      <ManualInputFallback onCodeSubmit={handleCodeScanned} />

      {detailError && <div className="alert alert-error">{detailError}</div>}

      {detail && (
        <div style={{ background: '#fff', padding: 16, borderRadius: 4, marginBottom: 16 }}>
          <h3 style={{ marginBottom: 12 }}>库存详情</h3>
          <table className="data-table" style={{ marginBottom: 12 }}>
            <tbody>
              <tr><td style={{ fontWeight: 500, width: 100 }}>编码</td><td>{detail.productCode}</td></tr>
              <tr><td style={{ fontWeight: 500 }}>数量</td><td>{detail.quantity}</td></tr>
              <tr><td style={{ fontWeight: 500 }}>更新时间</td><td>{new Date(detail.updatedAt).toLocaleString()}</td></tr>
            </tbody>
          </table>
          <button className="btn" onClick={() => setDetail(null)}>关闭</button>
        </div>
      )}

      {/* Toolbar: category filter + sort toggle */}
      <div className="toolbar">
        <div className="search-bar">
          <input
            type="text"
            value={category}
            onChange={(e) => handleCategoryFilter(e.target.value)}
            placeholder="按类别筛选"
          />
        </div>
        <button className="btn" onClick={toggleSortOrder}>
          数量排序：{sortOrder === 'asc' ? '升序 ↑' : '降序 ↓'}
        </button>
      </div>

      {/* Inventory table */}
      <table className="data-table">
        <thead>
          <tr>
            <th>编码</th>
            <th>名称</th>
            <th>类别</th>
            <th>数量</th>
            <th>单位</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={5} style={{ textAlign: 'center' }}>加载中...</td></tr>
          ) : items.length === 0 ? (
            <tr><td colSpan={5} style={{ textAlign: 'center' }}>暂无库存数据</td></tr>
          ) : (
            items.map((item) => (
              <tr key={item.productCode}>
                <td>{item.productCode}</td>
                <td>{item.productName}</td>
                <td>{item.category}</td>
                <td>{item.quantity}</td>
                <td>{item.unit}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Pagination */}
      <div className="pagination">
        <button
          className="btn btn-sm"
          disabled={page <= 1}
          onClick={() => setPage((p) => p - 1)}
        >
          上一页
        </button>
        <span style={{ margin: '0 12px', fontSize: 14 }}>
          第 {page} / {totalPages} 页（共 {total} 条）
        </span>
        <button
          className="btn btn-sm"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => p + 1)}
        >
          下一页
        </button>
      </div>
    </div>
  );
}

export default InventoryPage;
