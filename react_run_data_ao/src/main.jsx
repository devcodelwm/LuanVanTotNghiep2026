import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { initializeMockData } from './utils/initData';
import { AuthProvider } from './context/AuthContext';

// Initialize LocalStorage Mock Data
initializeMockData();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
