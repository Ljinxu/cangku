import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  type ReactNode,
} from 'react';

interface ScannerContextValue {
  /** Whether a scanner device appears to be connected (received input recently) */
  isConnected: boolean;
  /** The most recently scanned code, or null if none yet */
  lastScannedCode: string | null;
  /** Register a callback to be invoked when a code is scanned */
  registerOnScan: (callback: (code: string) => void) => void;
}

const ScannerContext = createContext<ScannerContextValue | null>(null);

/** Max time (ms) between keystrokes to be considered scanner input */
const SCAN_CHAR_INTERVAL_MS = 50;
/** Time (ms) after last scan before marking device as disconnected */
const DISCONNECT_TIMEOUT_MS = 30_000;

export function ScannerProvider({ children }: { children: ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);

  const bufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);
  const disconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onScanRef = useRef<((code: string) => void) | null>(null);

  const registerOnScan = useCallback((callback: (code: string) => void) => {
    onScanRef.current = callback;
  }, []);

  const resetDisconnectTimer = useCallback(() => {
    if (disconnectTimerRef.current) {
      clearTimeout(disconnectTimerRef.current);
    }
    setIsConnected(true);
    disconnectTimerRef.current = setTimeout(() => {
      setIsConnected(false);
    }, DISCONNECT_TIMEOUT_MS);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now();

      // If Enter is pressed and buffer has content, extract the scanned code
      if (e.key === 'Enter' && bufferRef.current.length > 0) {
        const code = bufferRef.current;
        bufferRef.current = '';
        lastKeyTimeRef.current = 0;

        setLastScannedCode(code);
        resetDisconnectTimer();
        onScanRef.current?.(code);
        return;
      }

      // Ignore non-printable / modifier keys
      if (e.key.length !== 1) return;

      const elapsed = now - lastKeyTimeRef.current;

      // If too much time has passed since the last keystroke, reset the buffer
      // (this distinguishes fast scanner input from slow manual typing)
      if (lastKeyTimeRef.current > 0 && elapsed > SCAN_CHAR_INTERVAL_MS) {
        bufferRef.current = '';
      }

      bufferRef.current += e.key;
      lastKeyTimeRef.current = now;
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (disconnectTimerRef.current) {
        clearTimeout(disconnectTimerRef.current);
      }
    };
  }, [resetDisconnectTimer]);

  return (
    <ScannerContext.Provider
      value={{ isConnected, lastScannedCode, registerOnScan }}
    >
      {children}
    </ScannerContext.Provider>
  );
}

export function useScanner(): ScannerContextValue {
  const ctx = useContext(ScannerContext);
  if (!ctx) {
    throw new Error('useScanner must be used within a ScannerProvider');
  }
  return ctx;
}
