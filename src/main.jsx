import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppProvider } from '@/contexts/AppContext';
import App from '@/App';
import HubAnalytics from '@/components/HubAnalytics';
import '@/index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppProvider>
      <BrowserRouter>
        <App />
        <HubAnalytics />
      </BrowserRouter>
    </AppProvider>
  </React.StrictMode>
);
