import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
// import { AuthProvider } from './context/AuthContext';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { wakeBackend } from './services/api';
import './index.css';

// Fired before the first render: on a free hosting tier the API may be asleep,
// and starting it now means it boots while the user is still reading the page
// rather than after they press a button.
wakeBackend();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    {/* <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter> */}
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
