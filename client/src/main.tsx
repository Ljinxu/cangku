import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ScannerProvider } from './contexts/ScannerContext';
import App from './App';
import './App.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ScannerProvider>
        <App />
      </ScannerProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
