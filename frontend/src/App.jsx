/**
 * Application route table, split into two trees that do not overlap:
 * CustomerLayout for the shop (navbar + pages) and AdminRoute for the back
 * office (sidebar only).
 */

import { Routes, Route } from "react-router-dom";
import { Link } from "react-router-dom";
import Home from "./components/Home";
import Login from "./components/Login";
import Signup from "./components/Signup";
import ProductDetail from "./components/ProductDetail";
import Cart from "./components/Cart";
import Checkout from "./components/Checkout";
import Orders from "./components/Orders";
import OrderDetail from "./components/OrderDetail";
import CustomerLayout from "./layouts/CustomerLayout";
import AdminRoute from "./components/AdminRoute";
import AdminDashboard from "./components/admin/AdminDashboard";
import AdminProducts from "./components/admin/AdminProducts";
import AdminOrders from "./components/admin/AdminOrders";
import AdminDiscounts from "./components/admin/AdminDiscounts";
import AdminCategories from "./components/admin/AdminCategories";
import AdminUsers from "./components/admin/AdminUsers";
import AdminReviews from "./components/admin/AdminReviews";
import Settings from "./components/Settings";
import ResetPassword from "./components/ResetPassword";
import ForgotPassword from "./components/ForgotPassword";
import AdminImportProducts from "./components/admin/AdminImportProducts";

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
    <Routes>
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/orders/:id" element={<OrderDetail />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<NotFoundFallback />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      <Route path="/admin" element={<AdminRoute />}>
        <Route index element={<AdminDashboard />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="discounts" element={<AdminDiscounts />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="settings" element={<Settings />} />
        <Route path="products/import" element={<AdminImportProducts />} />
      </Route>
    </Routes>
  );
}

export default App;
