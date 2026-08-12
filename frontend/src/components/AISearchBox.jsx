/**
 * AI-powered search box — UI only.
 * Wire `onSearch` up to your backend/vector-search endpoint when ready;
 * this component just handles input state, focus styling, and submission.
 */

import { useState, useRef } from "react";

export default function AISearchBox({
  onSearch,
  placeholder,
  query: controlledQuery,
  setQuery: controlledSetQuery,
}) {
  const [internalQuery, setInternalQuery] = useState("");
  const isControlled =
    controlledQuery !== undefined && controlledSetQuery !== undefined;

  const query = isControlled ? controlledQuery : internalQuery;
  const setQuery = isControlled ? controlledSetQuery : setInternalQuery;

  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    if (onSearch) onSearch(trimmed);
  };

  const clear = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div className="relative w-full sm:w-96 lg:w-[26rem]">
      {/* Ambient glow — makes the box read as a highlighted feature, not a plain input */}
      <div
        aria-hidden="true"
        className={[
          "pointer-events-none absolute -inset-2 rounded-full bg-amber-300/20 blur-xl transition-opacity duration-300",
          focused ? "opacity-100" : "opacity-60",
        ].join(" ")}
      />

      <form
        onSubmit={handleSubmit}
        className={[
          "group relative flex w-full items-center gap-2.5 rounded-full border bg-stone/70 px-5 py-3.5",
          "backdrop-blur-sm transition-all duration-200 ease-out",
          focused
            ? "border-amber-300/50 shadow-[0_0_0_4px_rgba(217,180,110,0.15)]"
            : "border-amber-200/20 shadow-[0_0_20px_rgba(217,180,110,0.08)] hover:border-amber-200/30",
        ].join(" ")}
      >
        {/* Sparkle icon */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className={[
            "h-5 w-5 flex-shrink-0 transition-colors duration-200",
            focused ? "text-amber-300" : "text-amber-300/80",
          ].join(" ")}
          fill="none"
        >
          <path
            d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z"
            fill="currentColor"
          />
          <path
            d="M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14z"
            fill="currentColor"
            opacity="0.6"
          />
        </svg>

        <span className="hidden flex-shrink-0 items-center rounded-full bg-amber-300/15 px-2 py-0.5 font-sans text-[11px] font-medium uppercase tracking-wide text-amber-300 sm:inline-flex">
          Ask AI
        </span>

        <span
          aria-hidden="true"
          className="hidden h-4 w-px flex-shrink-0 bg-white/10 sm:block"
        />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder || "What are you looking for?"}
          aria-label="Ask AI what you're looking for"
          className="w-full min-w-0 bg-transparent font-sans text-[15px] font-light text-cream placeholder:text-mist/70 focus:outline-none"
        />

        {query && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="flex-shrink-0 text-mist/60 transition-colors hover:text-cream"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}

        <button
          type="submit"
          aria-label="Search"
          disabled={!query.trim()}
          className={[
            "flex-shrink-0 rounded-full p-2 transition-colors duration-200",
            query.trim()
              ? "bg-amber-300/90 text-stone-950 hover:bg-amber-300"
              : "bg-white/5 text-mist/40",
          ].join(" ")}
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
              d="M5 12h13M13 6l6 6-6 6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </form>
    </div>
  );
}
