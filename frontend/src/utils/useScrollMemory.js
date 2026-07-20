/**
 * Remembers how far each page was scrolled, so returning to it lands where you
 * left rather than at the top. Call it from the component that knows when its
 * content has finished loading, and pass that as `ready`.
 */

import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

import { STORAGE_KEYS } from '../config'

const PREFIX = STORAGE_KEYS.scroll

const read = (key) => {
  try {
    const raw = sessionStorage.getItem(PREFIX + key)  // 'vestra_scroll:/products'/
    const offset = Number(raw)
    return raw !== null && Number.isFinite(offset) ? offset : null
  } catch {
    return null
  }
}

const write = (key, offset) => {
  try {
    sessionStorage.setItem(PREFIX + key, String(offset))
  } catch { }
}

export function useScrollMemory(ready = true) {
  const { pathname, state } = useLocation()
  const navigationType = useNavigationType()
  const latest = useRef(0)
  const wantsRestore = navigationType === 'POP' || state?.restoreScroll === true
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
  }, [])
  useEffect(() => {
    latest.current = window.scrollY
    let frame = 0

    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        latest.current = window.scrollY
        write(pathname, latest.current)
        frame = 0
      })
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [pathname])

  useLayoutEffect(() => {
    if (!ready) return //the page is still short; restoring now would clamp

    if (wantsRestore) {
      const saved = read(pathname)
      if (saved !== null && saved > 0) {
        window.scrollTo({ top: saved, behavior: 'instant' })
        return
      }
    }

    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [ready, pathname, wantsRestore])
}
