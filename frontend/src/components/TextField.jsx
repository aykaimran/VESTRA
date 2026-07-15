// Reusable labelled input for the auth forms.
export default function TextField({ id, label, type = 'text', ...props }) {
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
        className="w-full rounded-lg border border-white/10 bg-ink/60 px-4 py-3 text-sm text-cream placeholder-mist/70 transition-colors duration-200 focus:border-sand/60 focus:outline-none"
        {...props}
      />
    </div>
  )
}
