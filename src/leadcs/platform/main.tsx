import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../fonts.css';
import '../leadcs.css';
import '../sections.css';
import './platform.css';
import '../lib/visit';
import Register from './Register';
import { rememberSource } from './source';

rememberSource();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Register />
  </StrictMode>
);
