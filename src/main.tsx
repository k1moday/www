import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/studio.css';
import './styles/poster-base.css';
import './styles/poster-themes.css';
import './styles/editions.css';
import '@fontsource/zcool-kuaile/400.css';
import '@fontsource/zcool-xiaowei/400.css';
import '@fontsource/ma-shan-zheng/400.css';
import './styles/playbook.css';
import './styles/signal.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
