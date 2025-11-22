import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Убираем StrictMode - он может вызывать проблемы с Three.js
ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)
