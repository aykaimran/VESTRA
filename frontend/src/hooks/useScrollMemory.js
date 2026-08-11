/**
 * Remembers how far each page was scrolled, so returning to it lands where you
 * left rather than at the top. Call it from the component that knows when its
 * content has finished loading, and pass that as `ready`.
 */

import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
//useloc tells you where you are in the app, and usenavigationtype tells you how you got there (back, forward, or new navigation).
import { STORAGE_KEYS } from "../config";

const PREFIX = STORAGE_KEYS.scroll;

const read = (key) => {
  try {
    const raw = sessionStorage.getItem(PREFIX + key); // 'vestra_scroll:/products'/
    const offset = Number(raw);
    return raw !== null && Number.isFinite(offset) ? offset : null;
  } catch {
    return null;
  }
};

const write = (key, offset) => {
  try {
    sessionStorage.setItem(PREFIX + key, String(offset));
  } catch {}
};

export function useScrollMemory(ready = true) {
  //ready means that the page has finished loading
  const { pathname, state } = useLocation();
  const navigationType = useNavigationType();
  const latest = useRef(0);
  const wantsRestore =
    navigationType === "POP" || state?.restoreScroll === true;
  //pop means the user clicked the back or forward button, and state.restoreScroll is true when we navigate to a page that has a saved scroll position.
  //push means the user clicked a link to navigate to a new page, and replace means the user clicked a link to navigate to a new page, but we replaced the current page in the history stack. In both cases, we want to scroll to the top of the page.

  useEffect(() => {
    if ("scrollRestoration" in window.history)
      window.history.scrollRestoration = "manual";
    // normally browser try to restore the scroll position when you navigate back or forward, but we want to handle that ourselves, so we set it to manual.
  }, []);

  useLayoutEffect(() => {
    latest.current = window.scrollY;
    let frame = 0; //used to prevent saving the scroll position hundreds of times every second.

    const onScroll = () => {
      if (frame) return; //if we already have a frame scheduled, don't schedule another one. This prevents saving the scroll position hundreds of times every second.
      frame = requestAnimationFrame(() => {
        // requestAnimationFrame schedules a function to run before the next repaint.
        //This is more efficient than saving the scroll position on every scroll event, which can fire hundreds of times per second.
        latest.current = window.scrollY;
        write(pathname, latest.current);
        frame = 0;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true }); //tells the browser that your onScroll function will never call event.preventDefault()
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  const restoredRef = useRef(false);

  useEffect(() => {
    restoredRef.current = false;
  }, [pathname]);

  useLayoutEffect(() => {
    // runs before the browser paints, so the user doesn't see a jump
    if (!ready || restoredRef.current) return; // the page is still short or already restored

    if (wantsRestore) {
      const saved = read(pathname);
      if (saved !== null && saved > 0) {
        window.scrollTo({ top: saved, behavior: "instant" });
        restoredRef.current = true;
        return;
      }
    }

    window.scrollTo({ top: 0, behavior: "instant" });
    restoredRef.current = true;
  }, [ready, pathname, wantsRestore]);
}
