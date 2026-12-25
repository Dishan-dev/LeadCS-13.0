import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './fonts.css';
import './leadcs.css';
import './sections.css';
import MerchPage from './MerchPage';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MerchPage />
  </StrictMode>
);
