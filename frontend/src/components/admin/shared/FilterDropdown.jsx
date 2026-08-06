import { useState, useRef, useEffect } from "react";

export default function FilterDropdown({
  value,
  onChange,
  options,
  id,
  className = "",
  placeholder = "Select option",
  variant = "filter", // 'filter' (capsule) or 'form' (box/editor)
  ariaLabel,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    function handleKeyDown(event) {
      if (!isOpen) return;
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const selectedOption = options.find((opt) => opt.value === value);

  const handleSelect = (val) => {
    onChange(val);
    setIsOpen(false);
  };

  const baseButtonClass =
    variant === "filter"
      ? "flex items-center justify-between gap-2 rounded-full border border-white/10 bg-white/[0.02] py-2 pl-4 pr-10 text-sm font-light text-cream transition-all hover:border-white/20 hover:bg-white/[0.04] focus:border-sand/60 focus:outline-none cursor-pointer select-none text-left relative"
      : "flex w-full items-center justify-between gap-2 rounded-lg border border-white/10 bg-ink/60 px-3 py-2.5 text-left text-sm text-cream transition-all hover:border-white/20 focus:border-sand/60 focus:outline-none cursor-pointer select-none relative";

  return (
    <div
      className={`relative inline-block text-left ${variant === "form" ? "w-full" : ""}`}
      ref={containerRef}
    >
      <button
        id={id}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        className={`${baseButtonClass} ${className}`}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pr-1 pointer-events-none">
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className={`h-3 w-3 fill-none stroke-current stroke-[1.5] text-mist/50 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          >
            <path d="M2.5 4.5 6 8l3.5-3.5" strokeLinecap="round" />
          </svg>
        </span>
      </button>

      {isOpen && (
        <ul
          role="listbox"
          className="absolute left-0 z-[100] mt-1.5 max-h-60 w-full min-w-[180px] overflow-y-auto rounded-xl border border-white/10 bg-stone py-1 shadow-2xl focus:outline-none scroll-none"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(opt.value)}
                className={`flex cursor-pointer items-center justify-between px-4 py-2 text-sm transition-colors hover:bg-white/5 hover:text-cream ${
                  isSelected
                    ? "bg-white/[0.04] text-cream font-medium"
                    : "text-mist"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <svg
                    className="h-4 w-4 text-sand shrink-0 ml-2"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
