/**
 * Shared shell for the auth pages: centred card, heading, background glows.
 * The form itself is passed in as children.
 */

export default function AuthLayout({ title, subtitle, children }) { 
  return (
    <div className="relative flex h-screen items-center justify-center overflow-hidden bg-ink px-4 py-4 md:px-6">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-stone/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-stone/50 blur-3xl" />
      <div className="relative w-full max-w-sm">
        <div className="rounded-2xl border border-white/10 bg-stone/60 p-6 md:p-8 backdrop-blur-sm">
          <div className="mb-6 text-center">
            <h1 className="font-display text-xl font-light tracking-tight text-cream">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-xs font-light text-mist">{subtitle}</p>
            )}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
