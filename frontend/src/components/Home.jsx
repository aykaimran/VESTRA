/**
 * @file Home page (route: /).
 *
 * Currently just the hero section; product listings will land here.
 * The navbar comes from App, so this only renders page content.
 */

import Hero from './Hero'

/**
 * @returns {JSX.Element}
 */
export default function Home() {
  return (
    <main>
      <Hero />
    </main>
  )
}
