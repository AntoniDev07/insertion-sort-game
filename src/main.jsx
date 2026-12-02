import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styl.css';

/* Punkt wejścia aplikacji — montujemy komponent App do elementu #root */
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
