import { useState, useEffect, useCallback } from 'react';
import type { Product } from '../types';
import type { ProductFormData } from '../components/ProductForm';
import ProductForm from '../components/ProductForm';
import {
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../api/product';
import type { ApiError } from '../types';

type Mode = 'list' | 'create' | 'edit';

function ProductPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [mode, setMode] = useState<Mode>('list');
  const [editingProduct, setEditingProduct] = useState<Product | undefined>();
  const [formError, setFormError] = useState<string | undefined>();
  const [listError, setListError] = useState<string | undefined>();

  const pageSize = 20;

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setListError(undefined);
    try {
      const result = await listProducts(keyword || undefined, page, pageSize);
      setProducts(result.data);
      setTotal(result.total);
    } catch {
      setListError('加载货物列表失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  }, [keyword, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  function handleSearch() {
    setKeyword(searchInput);
    setPage(1);
  }

  function handleSearchKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleSearch();
  }

  function openCreate() {
    setEditingProduct(undefined);
    setFormError(undefined);
    setMode('create');
  }

  function openEdit(product: Product) {
    setEditingProduct(product);
    setFormError(undefined);
    setMode('edit');
  }

  function closeForm() {
    setMode('list');
    setEditingProduct(undefined);
    setFormError(undefined);
  }

  function extractErrorMessage(err: unknown): string {
    if (
      typeof err === 'object' &&
      err !== null &&
      'response' in err &&
      typeof (err as Record<string, unknown>).response === 'object'
    ) {
      const resp = (err as { response?: { data?: ApiError } }).response;
      if (resp?.data?.message) return resp.data.message;
    }
    return '操作失败，请稍后重试';
  }

  async function handleSave(data: ProductFormData) {
    setFormError(undefined);
    try {
      if (mode === 'create') {
        await createProduct(data);
      } else {
        await updateProduct(data.code, {
          name: data.name,
          category: data.category,
          unit: data.unit,
          remark: data.remark || undefined,
        });
      }
      closeForm();
      fetchProducts();
    } catch (err) {
      setFormError(extractErrorMessage(err));
    }
  }

  async function handleDelete(code: string) {
    if (!window.confirm(`确定要删除货物 ${code} 吗？`)) return;
    try {
      await deleteProduct(code);
      fetchProducts();
    } catch (err) {
      setListError(extractErrorMessage(err));
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (mode !== 'list') {
    return (
      <div>
        <ProductForm
          product={editingProduct}
          onSave={handleSave}
          onCancel={closeForm}
          error={formError}
        />
      </div>
    );
  }

  return (
    <div>
      <h2>货物管理</h2>

      {listError && (
        <div className="alert alert-error">{listError}</div>
      )}

      <div className="toolbar">
        <div className="search-bar">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="搜索编码/名称/类别"
          />
          <button className="btn" onClick={handleSearch}>搜索</button>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>新增货物</button>
      </div>

      <table className="data-table">
        <thead>
          <tr>
            <th>编码</th>
            <th>名称</th>
            <th>类别</th>
            <th>单位</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={5} style={{ textAlign: 'center' }}>加载中...</td>
            </tr>
          ) : products.length === 0 ? (
            <tr>
              <td colSpan={5} style={{ textAlign: 'center' }}>暂无数据</td>
            </tr>
          ) : (
            products.map((p) => (
              <tr key={p.code}>
                <td>{p.code}</td>
                <td>{p.name}</td>
                <td>{p.category}</td>
                <td>{p.unit}</td>
                <td>
                  <button className="btn btn-sm" onClick={() => openEdit(p)}>编辑</button>
                  <button
                    className="btn btn-sm btn-danger"
                    onClick={() => handleDelete(p.code)}
                    style={{ marginLeft: 8 }}
                  >
                    删除
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="btn btn-sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            上一页
          </button>
          <span style={{ margin: '0 12px' }}>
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
      )}
    </div>
  );
}

export default ProductPage;
