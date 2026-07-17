/**
 *
 * Fixed to the top and transparent over the hero video, gaining a background
 * and border once the page scrolls past 24px so the links stay legible against
 * ordinary page content.
 *
 * Shows Login/Sign Up or Logout depending on AuthContext. The desktop links and
 * the mobile dropdown render the same NAV_LINKS with different styling.
 */

import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import CartIcon from './CartIcon'

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/' },
]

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

export default function Navbar() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const { count } = useCart()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    setMenuOpen(false)
    navigate('/')
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24) //check if you scrolled 24 px
    onScroll() //checks initial positions
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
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

        <ul className="hidden items-center gap-9 md:flex">
          {NAV_LINKS.map((link) => (
            <li key={link.label}>
              <NavLink
                to={link.to}
                className="text-sm font-light tracking-wide text-sand/90 transition-colors duration-200 hover:text-cream"
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="hidden items-center gap-3 md:flex">
          <CartLink count={count} />
          {user ? (
            <button
              type="button"
              onClick={handleLogout}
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
          {NAV_LINKS.map((link) => (
            <li key={link.label}>
              <NavLink
                to={link.to}
                onClick={() => setMenuOpen(false)}
                className="block py-2 text-sm font-light tracking-wide text-sand/90 transition-colors hover:text-cream"
              >
                {link.label}
              </NavLink>
            </li>
          ))}
          <li className="mt-3 flex gap-3 border-t border-white/10 pt-4">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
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
  )
}
