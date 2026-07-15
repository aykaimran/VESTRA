import { Link } from 'react-router-dom'

export default function Hero() {
  return (
    <section className="relative h-screen min-h-[600px] w-full overflow-hidden">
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

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-ink/45" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/40 via-transparent to-ink/70" />

      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        {/* Changed to font-sans (Inter) */}
        <p className="mb-6 font-sans text-xs font-light uppercase tracking-[0.4em] text-sand/80">
          Redefining Modern Fashion
        </p>

        {/* Changed to font-sans (Inter) - more modern/clean */}
        <h1 className="max-w-4xl font-sans text-4xl font-light leading-[1.1] tracking-tight text-cream sm:text-5xl md:text-6xl lg:text-7xl">
          Timeless essentials for
          <br className="hidden sm:block" /> the modern wardrobe
        </h1>

        {/* Changed to font-serif (if you want a more elegant look) */}
        <p className="mt-6 max-w-xl font-serif text-sm font-light leading-relaxed text-sand/90 sm:text-base">
          Thoughtfully designed pieces crafted from premium materials. VESTRA is
          where understated elegance meets everyday comfort.
        </p>
      </div>
    </section>
  )
}