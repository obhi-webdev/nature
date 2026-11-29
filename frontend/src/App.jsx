import { lazy, Suspense } from "react";

import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import SEOManager from "./components/SEOManager";
import TrackingProvider from "./tracking/TrackingProvider";

import { SettingsProvider } from "./context/SettingsContext";
import { CartProvider } from "./context/CartContext";

import LandingPage from "./pages/LandingPage";

const Checkout = lazy(
  () => import("./pages/Checkout")
);

const OrderSuccess = lazy(
  () => import("./pages/OrderSuccess")
);

const AdminLogin = lazy(
  () => import("./pages/AdminLogin")
);

const AdminDashboard = lazy(
  () => import("./pages/admin/AdminDashboard")
);

function PageLoader() {
  return (
    <main
      className="min-h-screen bg-[#f4f6ef] flex items-center justify-center"
      role="status"
      aria-label="Loading page"
    >
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 rounded-full border-4 border-green-100 border-t-[#234d35] animate-spin" />

        <p className="text-sm text-gray-600">
          Loading...
        </p>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SettingsProvider>
        <CartProvider>

          <SEOManager />
          <TrackingProvider />

          <Suspense fallback={<PageLoader />}>

            <Routes>

              <Route
                path="/"
                element={<LandingPage />}
              />

              <Route
                path="/checkout"
                element={<Checkout />}
              />

              <Route
                path="/order-success"
                element={<OrderSuccess />}
              />

              <Route
                path="/admin"
                element={<AdminLogin />}
              />

              <Route
                path="/admin/dashboard"
                element={<AdminDashboard />}
              />

              <Route
                path="*"
                element={
                  <main className="p-12 text-center">
                    <h1>Page not found</h1>
                    <a href="/">Back to home</a>
                  </main>
                }
              />

            </Routes>

          </Suspense>

        </CartProvider>
      </SettingsProvider>
    </BrowserRouter>
  );
}
