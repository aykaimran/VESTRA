/**
 * @file Labelled text input with inline validation error.
 *
 * The shared form control for the auth pages. `id` ties the label, input and
 * error message together via htmlFor/aria-describedby, so screen readers
 * announce the error with the field rather than as loose text.
 */

/**
 * @param {object} props
 * @param {string} props.id Field id — must be unique on the page. The parent
 *   forms key their state off this, so it doubles as the state field name.
 * @param {string} props.label Visible label text.
 * @param {string} [props.type='text'] Input type, e.g. 'password', 'email'.
 * @param {string} [props.error] Validation message; also switches the border to
 *   the error style. Falsy means valid.
 * @param {...any} props.rest Forwarded to the <input> (value, onChange,
 *   autoComplete, and so on).
 * @returns {JSX.Element}
 */
export default function TextField({ id, label, type = 'text', error, ...props }) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-xs font-medium uppercase tracking-wider text-mist"
      >
        {label}
      </label>
      <input
        id={id}
        type={type}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full rounded-lg border bg-ink/60 px-4 py-3 text-sm text-cream placeholder-mist/70 transition-colors duration-200 focus:outline-none ${
          error
            ? 'border-red-400/70 focus:border-red-400'
            : 'border-white/10 focus:border-sand/60'
        }`}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-light text-red-400">
          {error}
        </p>
      )}
    </div>
  )
}
