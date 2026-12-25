import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/variables.css';
import './styles/reset.css';
import './styles/global.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/landing.css';
import './styles/auth.css';
import './styles/dashboard.css';
import './styles/inventory.css';
import './styles/reports.css';
import './styles/ai-assistant.css';
import './styles/enterprise.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

