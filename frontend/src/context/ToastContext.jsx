/**
 * Transient, page-level feedback.
 *
 * A toast confirms something that has already happened — an account created, an
 * item added to the cart — in cases where the confirmation would otherwise be
 * lost. Signup is the clearest one: it navigates to /login on success, so
 * anything the form renders unmounts before it can be read. This provider sits
 * above <Routes>, so a toast raised immediately before a navigation survives it.
 *
 * A toast never carries anything the user must act on. They time out, so
 * nothing important may live only here — form errors stay inline, beside the
 * field that has to be corrected. The optional `action` link is a shortcut, not
 * a requirement: the same destination is always reachable from the page itself.
 *
 * The queue is keyed by an incrementing id rather than the message, so adding
 * the same item twice stacks two toasts instead of silently replacing one.
 */

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

const ToastContext = createContext(null)

const DEFAULT_DURATION = 4000
const MAX_VISIBLE = 3

function Toast({ toast, onDismiss }) {
  const { id, message, action, duration, type = 'success' } = toast

  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), duration)
    return () => clearTimeout(timer)
  }, [id, duration, onDismiss])

  // Color variants
  const colorStyles = {
    success: 'bg-emerald-900/95 border-emerald-500/30',
    error: 'bg-red-900/95 border-red-500/30',
    warning: 'bg-amber-900/95 border-amber-500/30',
    info: 'bg-blue-900/95 border-blue-500/30',
  }

  return (
    <div className={`toast-rise pointer-events-auto flex items-start gap-4 rounded-lg border px-4 py-3 shadow-lg shadow-ink/40 backdrop-blur-sm ${colorStyles[type] || colorStyles.success}`}>
      <div className="flex-1 min-w-0 text-sm font-light text-cream">
        <p>{message}</p>
        {action && (
          <Link
            to={action.to}
            onClick={() => onDismiss(id)}
            className="mt-1 inline-block text-xs text-sand underline underline-offset-4 transition-colors hover:text-cream"
          >
            {action.label}
          </Link>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(id)}
        aria-label="Dismiss notification"
        className="ml-auto shrink-0 px-1 text-mist transition-colors hover:text-cream"
      >
        &times;
      </button>
    </div>
  )
}

function ToastViewport({ toasts, onDismiss }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 right-6 z-[70] flex w-[calc(100%-3rem)] max-w-xs flex-col gap-3"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const toast = useCallback((message, { action = null, duration = DEFAULT_DURATION, type = 'success' } = {}) => {
    setToasts((prev) => {
      const id = nextId.current++
      return [...prev, { id, message, action, duration, type }].slice(-MAX_VISIBLE)
    })
  }, [])

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within a ToastProvider')
  return ctx
}