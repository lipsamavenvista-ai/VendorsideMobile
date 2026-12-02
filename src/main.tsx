import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { VendxMuiProvider } from './theme/VendxMuiProvider';

createRoot(document.getElementById('root')!).render(
  <VendxMuiProvider>
    <App />
  </VendxMuiProvider>
);
