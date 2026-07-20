/**
 *
 * Provider order matters: AuthProvider sits inside BrowserRouter because its
 * consumers (Navbar, Login) use router hooks, and both wrap App so every route
 * has access to the session.
 *
 * CartProvider sits inside AuthProvider because the cart page reads the session
 * to decide whether checkout may proceed. The nesting is not mutual — the cart
 * itself is per-browser and outlives a session, so nothing in AuthProvider reads
 * the cart.
 *
 * ToastProvider is outermost of the three because it depends on none of them
 * and any of them may eventually need to raise a toast. It is inside
 * BrowserRouter so a toast can carry a <Link>.
 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext'
import { CartProvider } from './context/CartContext'
import { ToastProvider } from './context/ToastContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <App />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
)
