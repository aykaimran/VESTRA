import { useRef } from "react";

export default function SearchInput({
  id,
  value,
  onChange,
  placeholder,
  className = "",
  inputClassName = "",
  onClear,
}) {
  const inputRef = useRef(null);

  const handleClear = () => {
    if (onChange) {
      onChange("");
    }
    if (onClear) {
      onClear();
    }
    inputRef.current?.focus();
  };

  return (
    <div className={`relative ${className}`}>
      <label className="sr-only" htmlFor={id}>
        {placeholder}
      </label>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mist/50"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 21l-4.35-4.35m2.1-5.4a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z"
        />
      </svg>
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-10 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none [&::-webkit-search-cancel-button]:hidden ${inputClassName}`}
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-mist/40 transition-colors hover:bg-white/10 hover:text-cream focus:outline-none focus:ring-1 focus:ring-sand/40"
          aria-label="Clear search"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
