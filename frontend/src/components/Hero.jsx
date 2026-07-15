import { Link } from 'react-router-dom'

export default function Hero() {
  return (
    <section className="relative h-screen min-h-[600px] w-full overflow-hidden">
      {/* Background video */}
      <video
        className="absolute inset-0 h-full w-full object-cover"
        src="/herosection2.mp4"
        autoPlay
        loop
        muted
        playsInline
        poster="/favicon.svg"
        aria-hidden="true"
      />

      {/* Dark overlay for legibility (~45%) + subtle gradient for depth */}
      <div className="absolute inset-0 bg-ink/45" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/40 via-transparent to-ink/70" />

      {/* Content */}
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <p className="mb-6 text-xs font-light uppercase tracking-[0.4em] text-sand/80">
          Redefining Modern Fashion
        </p>

        <h1 className="max-w-4xl font-display text-4xl font-light leading-[1.1] tracking-tight text-cream sm:text-5xl md:text-6xl lg:text-7xl">
          Timeless essentials for
          <br className="hidden sm:block" /> the modern wardrobe
        </h1>

        <p className="mt-6 max-w-xl text-sm font-light leading-relaxed text-sand/90 sm:text-base">
          Thoughtfully designed pieces crafted from premium materials. VESTRA is
          where understated elegance meets everyday comfort.
        </p>

        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
          <Link
            to="/signup"
            className="group inline-flex items-center gap-2 rounded-full bg-cream px-8 py-3.5 text-sm font-medium tracking-wide text-ink transition-colors duration-200 hover:bg-sand"
          >
            Explore Collection
            <span className="transition-transform duration-200 group-hover:translate-x-1">
              →
            </span>
          </Link>
          <Link
            to="/login"
            className="rounded-full border border-cream/40 px-8 py-3.5 text-sm font-medium tracking-wide text-cream transition-colors duration-200 hover:border-cream hover:bg-cream/5"
          >
            Shop Now
          </Link>
        </div>
      </div>

      {/* Minimal scroll hint */}
      <div className="absolute bottom-8 left-1/2 z-10 -translate-x-1/2 text-[10px] font-light uppercase tracking-[0.3em] text-sand/60">
        Scroll
      </div>
    </section>
  )
}
