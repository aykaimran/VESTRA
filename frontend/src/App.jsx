/**
 * Application route table.
 * Navbar sits outside <Routes> so it renders on every page.
 */

import { Routes, Route } from "react-router-dom";
import { Link } from "react-router-dom";
import Home from "./components/Home";
import Login from "./components/Login";
import Signup from "./components/Signup";
import Navbar from "./components/Navbar";
import ProductDetail from "./components/ProductDetail";
import Cart from "./components/Cart";
import Checkout from "./components/Checkout";
import Orders from "./components/Orders";
import OrderDetail from "./components/OrderDetail";
import AdminRoute from "./components/AdminRoute";
import AdminProducts from "./components/admin/AdminProducts";
import AdminOrders from "./components/admin/AdminOrders";

function NotFoundFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90 flex items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-7xl font-light text-cream mb-4">404</h1>
        <p className="text-sm font-light text-mist/70 mb-6">Page not found</p>
        <Link to="/" className="text-cream hover:text-sand underline">
          ← Go home
        </Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/orders/:id" element={<OrderDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route
          path="/admin/products"
          element={
            <AdminRoute>
              <AdminProducts />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <AdminRoute>
              <AdminOrders />
            </AdminRoute>
          }
        />

        <Route path="*" element={<NotFoundFallback />} />
      </Routes>
    </>
  );
}

export default App;
