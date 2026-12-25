import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './fonts.css';
import './leadcs.css';
import './sections.css';
import GalleryPage from './GalleryPage';
import { rememberSource } from './platform/source';

rememberSource();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GalleryPage />
  </StrictMode>
);
