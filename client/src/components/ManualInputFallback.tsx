import { useState, type KeyboardEvent } from 'react';
import { useScanner } from '../contexts/ScannerContext';

interface ManualInputFallbackProps {
  onCodeSubmit: (code: string) => void;
}

export default function ManualInputFallback({ onCodeSubmit }: ManualInputFallbackProps) {
  const { isConnected } = useScanner();
  const [code, setCode] = useState('');

  const handleSubmit = () => {
    const trimmed = code.trim();
    if (!trimmed) return;
    onCodeSubmit(trimmed);
    setCode('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  if (isConnected) {
    return (
      <div className="scanner-status scanner-status-connected">
        <span className="scanner-status-dot" />
        扫描设备已连接
      </div>
    );
  }

  return (
    <div className="scanner-fallback">
      <div className="alert alert-error">
        ⚠ 扫描设备已断开，请手动输入货物编码
      </div>
      <div className="scanner-fallback-input">
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入货物编码"
        />
        <button className="btn btn-primary" onClick={handleSubmit} disabled={!code.trim()}>
          查询
        </button>
      </div>
    </div>
  );
}
