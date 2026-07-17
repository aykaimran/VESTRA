/**
 * A single catalogue listing — image, category, name and price. Links to the
 * product's detail page, which is where its variants and full details live.
 *
 * The image sits in a fixed 3:4 box so a row of cards lines up regardless of
 * the photo's own dimensions; object-cover crops rather than distorts. The
 * hover zoom is on the image alone, which is why the box clips its overflow.
 */

import { Link } from 'react-router-dom'
import { formatPrice } from '../lib/format'

export default function ProductCard({ product }) {
  const soldOut = product.stock <= 0

  return (
    <Link to={`/products/${product.id}`} className="group block">
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-white/10 bg-stone/60">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[0.65rem] uppercase tracking-[0.2em] text-mist">
            No image
          </div>
        )}

        {soldOut && (
          <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-[0.6rem] uppercase tracking-[0.2em] text-sand backdrop-blur-sm">
            Sold out
          </span>
        )}
      </div>

      <div className="mt-4">
        <p className="text-[0.65rem] uppercase tracking-[0.2em] text-mist">
          {product.category}
        </p>
        <h3 className="mt-1.5 text-sm font-light leading-snug text-cream">
          {product.name}
        </h3>
        <p className="mt-1.5 text-sm font-light tracking-wide text-sand">
          {formatPrice(product.price)}
        </p>
      </div>
    </Link>
  )
}
