/**
 * The landing page: the hero, then the product grid.
 */

import Hero from "./Hero";
import ProductList from "./ProductList";

export default function Home() {
  return (
    <main>
      <Hero />
      <ProductList />
    </main>
  );
}
