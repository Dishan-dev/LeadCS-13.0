import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './fonts.css';
import './leadcs.css';
import './sections.css';
import TeamPage from './TeamPage';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TeamPage />
  </StrictMode>
);
