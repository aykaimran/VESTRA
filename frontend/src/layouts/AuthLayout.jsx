/**
 * Shared shell for the auth pages: centred card, heading, background glows.
 * The form itself is passed in as children.
 */

export default function AuthLayout({ title, subtitle, children }) { //children is called component composition. It allows us to pass in a component as a prop and render it inside another component.
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-ink px-6 py-16 pt-24">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-stone/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-stone/50 blur-3xl" />
      <div className="relative w-full max-w-md">
        <div className="rounded-2xl border border-white/10 bg-stone/60 p-8 backdrop-blur-sm sm:p-10">
          <div className="mb-8 text-center">
            <h1 className="font-display text-2xl font-light tracking-tight text-cream">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-sm font-light text-mist">{subtitle}</p>
            )}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
