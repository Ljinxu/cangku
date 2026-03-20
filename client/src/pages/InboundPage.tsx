import { useState, useEffect, useCallback } from 'react';
import { useScanner } from '../contexts/ScannerContext';
import ManualInputFallback from '../components/ManualInputFallback';
import { getProductByCode } from '../api/product';
import { createInbound, listInboundOrders } from '../api/inbound';
import type { Product, InboundOrder, ApiError } from '../types';

function InboundPage() {
  const { registerOnScan } = useScanner();

  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState('');
  const [operator, setOperator] = useState('');
  const [loading, setLoading] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [recentOrders, setRecentOrders] = useState<InboundOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const fetchRecentOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const result = await listInboundOrders(1, 10);
      setRecentOrders(result.data);
    } catch {
      // silent – non-critical
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecentOrders();
  }, [fetchRecentOrders]);

  const handleCodeScanned = useCallback(async (code: string) => {
    setScanError(null);
    setSubmitError(null);
    setSuccessMsg(null);
    setProduct(null);
    setQuantity('');

    try {
      const p = await getProductByCode(code);
      setProduct(p);
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: ApiError; status?: number } }).response;
      if (resp?.status === 404) {
        setScanError(`未识别的货物编码：${code}`);
      } else {
        setScanError(resp?.data?.message ?? '查询货物信息失败');
      }
    }
  }, []);

  useEffect(() => {
    registerOnScan(handleCodeScanned);
  }, [registerOnScan, handleCodeScanned]);

  function extractErrorMessage(err: unknown): string {
    const resp = (err as { response?: { data?: ApiError } }).response;
    if (resp?.data?.message) return resp.data.message;
    return '操作失败，请稍后重试';
  }

  async function handleSubmit() {
    setSubmitError(null);
    setSuccessMsg(null);

    if (!product) return;

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      setSubmitError('入库数量必须为正整数');
      return;
    }
    if (!operator.trim()) {
      setSubmitError('请输入操作员');
      return;
    }

    setLoading(true);
    try {
      await createInbound({
        productCode: product.code,
        quantity: qty,
        operator: operator.trim(),
      });
      setSuccessMsg(`入库成功：${product.name} × ${qty}`);
      setProduct(null);
      setQuantity('');
      fetchRecentOrders();
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setProduct(null);
    setQuantity('');
    setScanError(null);
    setSubmitError(null);
    setSuccessMsg(null);
  }

  return (
    <div>
      <h2>货物入库</h2>

      <ManualInputFallback onCodeSubmit={handleCodeScanned} />

      {successMsg && (
        <div className="alert" style={{ background: '#f6ffed', border: '1px solid #b7eb8f', color: '#52c41a' }}>
          ✓ {successMsg}
        </div>
      )}

      {scanError && <div className="alert alert-error">{scanError}</div>}
      {submitError && <div className="alert alert-error">{submitError}</div>}

      {product && (
        <div style={{ background: '#fff', padding: 16, borderRadius: 4, marginBottom: 16 }}>
          <h3 style={{ marginBottom: 12 }}>货物信息</h3>
          <table className="data-table" style={{ marginBottom: 16 }}>
            <tbody>
              <tr><td style={{ fontWeight: 500, width: 100 }}>编码</td><td>{product.code}</td></tr>
              <tr><td style={{ fontWeight: 500 }}>名称</td><td>{product.name}</td></tr>
              <tr><td style={{ fontWeight: 500 }}>类别</td><td>{product.category}</td></tr>
              <tr><td style={{ fontWeight: 500 }}>单位</td><td>{product.unit}</td></tr>
            </tbody>
          </table>

          <div className="form-field">
            <label>入库数量</label>
            <input
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="请输入入库数量"
              style={{ width: 200 }}
            />
          </div>

          <div className="form-field">
            <label>操作员</label>
            <input
              type="text"
              value={operator}
              onChange={(e) => setOperator(e.target.value)}
              placeholder="请输入操作员姓名"
              style={{ width: 200 }}
            />
          </div>

          <div className="form-actions">
            <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
              {loading ? '提交中...' : '确认入库'}
            </button>
            <button className="btn" onClick={resetForm}>取消</button>
          </div>
        </div>
      )}

      <h3 style={{ marginTop: 24, marginBottom: 12 }}>最近入库记录</h3>
      <table className="data-table">
        <thead>
          <tr>
            <th>入库单号</th>
            <th>货物编码</th>
            <th>货物名称</th>
            <th>数量</th>
            <th>操作员</th>
            <th>入库时间</th>
          </tr>
        </thead>
        <tbody>
          {ordersLoading ? (
            <tr><td colSpan={6} style={{ textAlign: 'center' }}>加载中...</td></tr>
          ) : recentOrders.length === 0 ? (
            <tr><td colSpan={6} style={{ textAlign: 'center' }}>暂无入库记录</td></tr>
          ) : (
            recentOrders.map((o) => (
              <tr key={o.orderNo}>
                <td>{o.orderNo}</td>
                <td>{o.productCode}</td>
                <td>{o.productName}</td>
                <td>{o.quantity}</td>
                <td>{o.operator}</td>
                <td>{new Date(o.createdAt).toLocaleString()}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default InboundPage;
