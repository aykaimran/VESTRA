/**
 *
 * The landing page: the hero, then the product grid.
 * The navbar comes from App, so this only renders page content.
 */

import Hero from './Hero'
import ProductList from './ProductList'

export default function Home() {
  return (
    <main>
      <Hero />
      <ProductList />
    </main>
  )
}
