/**
 * The shared form control for the auth pages — label, input and error message
 * wired together by `id`. Password fields get a show/hide eye toggle.
 */

import { useState } from "react";

export default function TextField({
  id,
  label,
  type = "text",
  error,
  ...props
}) {
  const isPassword = type === "password";
  const [visible, setVisible] = useState(false);
  const inputType = isPassword && visible ? "text" : type;

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-xs font-medium uppercase tracking-wider text-mist"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={inputType}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`
            w-full rounded-lg border bg-ink/60 px-4 py-3 text-sm text-cream placeholder-mist/70 transition-colors duration-200 focus:outline-none 
            ${isPassword ? "pr-11" : ""} 
            ${
              error
                ? "border-red-400/70 focus:border-red-400"
                : "border-white/10 focus:border-sand/60"
            }
            [-webkit-autofill]:bg-ink/60 
            [-webkit-autofill]:text-cream 
            [-webkit-autofill]:shadow-[inset_0_0_0px_1000px_rgba(10,10,11,0.6)]
          `}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-mist transition-colors hover:text-cream focus:outline-none cursor-pointer"
          >
            {visible ? (
              // close eye made here
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 3l18 18" />
                <path d="M10.58 10.58a2 2 0 002.83 2.83" />
                <path d="M9.36 5.18A9.46 9.46 0 0112 5c4.64 0 8.09 3.44 9.53 5.68a1.5 1.5 0 010 1.64 16.2 16.2 0 01-2.65 3.03" />
                <path d="M6.11 6.11A16.3 16.3 0 002.47 10.68a1.5 1.5 0 000 1.64C3.91 14.56 7.36 18 12 18a9.4 9.4 0 004.02-.89" />
              </svg>
            ) : (
              //open eye made here
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2.47 12.32a1.5 1.5 0 010-1.64C3.91 8.44 7.36 5 12 5s8.09 3.44 9.53 5.68a1.5 1.5 0 010 1.64C20.09 14.56 16.64 18 12 18s-8.09-3.44-9.53-5.68z" />
                <circle cx="12" cy="11.5" r="2.5" />
              </svg>
            )}
          </button>
        )}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1.5 text-xs font-light text-red-400"
        >
          {error}
        </p>
      )}
    </div>
  );
}
