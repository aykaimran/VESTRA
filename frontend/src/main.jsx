/**
 * @file Browser entry point — mounts React into #root (see index.html).
 *
 * Provider order matters: AuthProvider sits inside BrowserRouter because its
 * consumers (Navbar, Login) use router hooks, and both wrap App so every route
 * has access to the session.
 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
