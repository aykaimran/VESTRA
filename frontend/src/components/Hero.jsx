/**
 * @file Hero section — the full-screen video banner at the top of the home page.
 *
 * A looping muted video sits behind the headline, dimmed by stacked gradient
 * overlays that keep the text readable regardless of the frame underneath.
 * Muted and playsInline are what allow autoplay; browsers block it otherwise,
 * and iOS would open the video fullscreen without playsInline.
 *
 * Headline lines animate in via the .hero-rise utility (index.css), staggered
 * by inline animation-delay. The animation is disabled under
 * prefers-reduced-motion.
 */

/**
 * @returns {JSX.Element}
 */
export default function Hero() {
  return (
    <section className="relative h-screen min-h-[640px] w-full overflow-hidden">
      <video
        className="absolute inset-0 h-full w-full scale-105 object-cover"
        src="/herosection2.mp4"
        autoPlay
        loop
        muted
        playsInline
        poster="/favicon.svg"
        aria-hidden="true"
      />

      <div className="absolute inset-0 bg-ink/40" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/20 to-ink/85" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink/70 via-transparent to-transparent" />

      {/* Rotated season marker down the right edge — wide screens only */}
      <div className="pointer-events-none absolute right-6 top-1/2 hidden -translate-y-1/2 lg:block">
        <span className="hero-rise block rotate-90 whitespace-nowrap font-sans text-[0.65rem] uppercase tracking-[0.5em] text-sand/60" style={{ animationDelay: '0.9s' }}>
          Spring / Summer · 2026
        </span>
      </div>

      <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-center px-6 pt-16 md:pt-20 lg:px-10">
        <div className="max-w-3xl">
          <h1 className="font-sans text-5xl font-extralight leading-[0.95] tracking-tight text-cream sm:text-6xl md:text-7xl lg:text-[5.5rem]">
            <span className="hero-rise block" style={{ animationDelay: '0.2s' }}>
              Where style
            </span>
            <span className="hero-rise block italic text-sand" style={{ animationDelay: '0.32s' }}>
              meets comfort
            </span>
            <span className="hero-rise block" style={{ animationDelay: '0.44s' }}>
              every single day.
            </span>
          </h1>

          <p className="hero-rise mt-8 max-w-md text-sm font-light leading-relaxed text-sand/85 sm:text-base" style={{ animationDelay: '0.6s' }}>
            Discover a collection that blends timeless design with modern sensibility.
            VESTRA brings you clothing that feels as good as it looks.
          </p>
        </div>
      </div>
    </section>
  )
}
