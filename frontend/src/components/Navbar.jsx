/**
 *
 * Fixed to the top and transparent over the hero video, gaining a background
 * and border once the page scrolls past 24px so the links stay legible against
 * ordinary page content.
 *
 * Shows Login/Sign Up or Logout depending on AuthContext, and Orders only
 * alongside a session — an order history is nothing but a session, and /orders
 * sends a signed-out visitor to the login page anyway. The desktop bar and the
 * mobile dropdown carry the same links with different styling.
 *
 * Logout is asked twice, following OrderDetail's CancelOffer rather than a
 * window.confirm: same styling, and it can say what signing out actually costs.
 * It is a dialog rather than an inline offer because the bar is fixed and has no
 * room to grow, and because both the desktop and mobile buttons open the same
 * question from different places.
 */

import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import CartIcon from './CartIcon'

function CartLink({ count, onNavigate, className = '' }) {
  return (
    <Link
      to="/cart"
      onClick={onNavigate}
      aria-label={count > 0 ? `Cart, ${count} item${count === 1 ? '' : 's'}` : 'Cart, empty'}
      className={`relative flex h-10 w-10 items-center justify-center text-sand/90 transition-colors duration-200 hover:text-cream ${className}`}
    >
      <CartIcon className="h-9 w-9" />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-cream px-1 text-[0.6rem] font-medium tabular-nums text-ink">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}

function LogoutConfirm({ onConfirm, onDismiss }) {
  const dismissRef = useRef(null)

  // Focus lands on "Stay signed in", not the confirm: a keyboard visitor who
  // opens this by mistake should not end the session with a stray Enter.
  useEffect(() => {
    dismissRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onDismiss()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDismiss])

  return (
    <div
      onClick={onDismiss}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/70 px-6 backdrop-blur-sm"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-confirm-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-lg border border-white/10 bg-stone/95 p-6"
      >
        <h2 id="logout-confirm-title" className="text-sm font-medium text-cream">
          Log out?
        </h2>
        <p className="mt-1 text-xs font-light text-mist">
          You&rsquo;ll need to sign in again to reach your orders. Your cart stays where it is.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-cream px-5 py-2 text-xs font-medium tracking-wide text-ink transition-colors hover:bg-sand"
          >
            Yes, log me out
          </button>
          <button
            ref={dismissRef}
            type="button"
            onClick={onDismiss}
            className="rounded-full border border-white/15 px-5 py-2 text-xs font-medium tracking-wide text-mist transition-colors hover:border-cream/60 hover:text-cream"
          >
            Stay signed in
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Navbar() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { count } = useCart()
  const { toast } = useToast()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmingLogout, setConfirmingLogout] = useState(false)

  const handleLogout = () => {
    setConfirmingLogout(false)
    logout()
    setMenuOpen(false)
    // Repeats the dialog's promise about the cart: the navbar's count does not
    // change on logout, and without a word for it that reads like a bug.
    toast('You are logged out. Your cart is still here.')
    navigate('/')
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24) //check if you scrolled 24 px
    onScroll() //checks initial positions
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled
          ? 'border-b border-white/10 bg-ink/80 backdrop-blur-md'
          : 'border-b border-transparent bg-transparent'
          }`}
      >
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 md:h-20 lg:px-10">
          <Link
            to="/"
            className="font-display text-xl font-semibold tracking-[0.25em] text-cream md:text-2xl"
            aria-label="VESTRA home">
            VESTRA
          </Link>

          <div className="hidden items-center gap-3 md:flex">
            {user && (
              <NavLink
                to="/orders"
                className="px-3 py-2 text-sm font-light tracking-wide text-sand/90 transition-colors duration-200 hover:text-cream"
              >
                Orders
              </NavLink>
            )}
            <CartLink count={count} />
            {user ? (
              <button
                type="button"
                onClick={() => setConfirmingLogout(true)}
                className="rounded-full border border-cream/80 px-5 py-2 text-sm font-medium tracking-wide text-cream transition-colors duration-200 hover:bg-cream hover:text-ink"
              >
                Logout
              </button>
            ) : (
              <>
                <Link to="/login"
                  className="px-3 py-2 text-sm font-light tracking-wide text-sand/90 transition-colors duration-200 hover:text-cream">
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="rounded-full border border-cream/80 px-5 py-2 text-sm font-medium tracking-wide text-cream transition-colors duration-200 hover:bg-cream hover:text-ink"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 md:hidden">
            <CartLink count={count} onNavigate={() => setMenuOpen(false)} />
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center text-cream"
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              <span className="relative block h-4 w-6">
                <span
                  className={`absolute left-0 block h-px w-6 bg-current transition-transform duration-300 ${menuOpen ? 'top-1/2 rotate-45' : 'top-0'
                    }`}
                />
                <span
                  className={`absolute left-0 top-1/2 block h-px w-6 bg-current transition-opacity duration-200 ${menuOpen ? 'opacity-0' : 'opacity-100'
                    }`}
                />
                <span
                  className={`absolute left-0 block h-px w-6 bg-current transition-transform duration-300 ${menuOpen ? 'top-1/2 -rotate-45' : 'top-full'
                    }`}
                />
              </span>
            </button>
          </div>
        </nav>

        {/* Mobile dropdown */}
        <div
          className={`overflow-hidden border-t border-white/10 bg-ink/95 backdrop-blur-md transition-[max-height] duration-300 ease-in-out md:hidden ${menuOpen ? 'max-h-96' : 'max-h-0'
            }`}
        >
          <ul className="flex flex-col gap-1 px-6 py-4">
            {user && (
              <li>
                <NavLink
                  to="/orders"
                  onClick={() => setMenuOpen(false)}
                  className="block py-2 text-sm font-light tracking-wide text-sand/90 transition-colors hover:text-cream"
                >
                  Orders
                </NavLink>
              </li>
            )}
            <li className="mt-3 flex gap-3 border-t border-white/10 pt-4">
              {user ? (
                <button
                  type="button"
                  onClick={() => setConfirmingLogout(true)}
                  className="flex-1 rounded-full bg-cream py-2 text-center text-sm font-medium text-ink transition-colors hover:bg-sand"
                >
                  Logout
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-full border border-cream/40 py-2 text-center text-sm text-cream transition-colors hover:border-cream"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-full bg-cream py-2 text-center text-sm font-medium text-ink transition-colors hover:bg-sand"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </li>
          </ul>
        </div>
      </header>

      {/* Outside <header>, whose backdrop-blur would anchor a fixed overlay to
          the bar rather than the viewport once the page scrolls. */}
      {confirmingLogout && user && (
        <LogoutConfirm onConfirm={handleLogout} onDismiss={() => setConfirmingLogout(false)} />
      )}
    </>
  )
}
