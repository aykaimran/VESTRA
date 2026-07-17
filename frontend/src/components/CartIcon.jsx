/**
 * The cart glyph, inlined from public/clothes/icon_icon_cart_empty.svg.
 *
 * Inlined rather than loaded through <img src="/clothes/..."> on purpose: the
 * artwork is drawn with fill="currentColor", and an <img> renders in its own
 * document where there is no colour to inherit — it would come out black and
 * vanish against the dark navbar. As markup it picks up the surrounding text
 * colour and follows hover states for free.
 *
 * The path is verbatim from that file; the sizing and colour are left to the
 * caller's className.
 */

export default function CartIcon({ className = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path fill="currentColor" fillRule="evenodd"
        d="M15.75 11.8h-3.16l-.77 11.6a5 5 0 0 0 4.99 5.34h7.38a5 5 0 0 0 4.99-5.33L28.4 11.8zm0 1h-2.22l-.71 10.67a4 4 0 0 0 3.99 4.27h7.38a4 4 0 0 0 4-4.27l-.72-10.67h-2.22v.63a4.75 4.75 0 1 1-9.5 0zm8.5 0h-7.5v.63a3.75 3.75 0 1 0 7.5 0z"
      />
    </svg>
  )
}
