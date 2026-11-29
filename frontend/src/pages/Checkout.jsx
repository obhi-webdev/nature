import {
  getCheckoutAttempt,
  clearCheckoutAttempt
} from "../utils/orderIdempotency";
import { trackEvent } from "../tracking/meta";
import SiteBrand from "../components/SiteBrand";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Leaf,
  ShieldCheck,
  Banknote,
  ArrowLeft,
  LockKeyhole,
  LoaderCircle,
  Plus,
  Minus,
  Trash2
} from "lucide-react";

import api from "../api/client";
import { getPublicProduct } from "../api/product";
import { useCart } from "../context/CartContext";

const money = value =>
  `৳${Number(value || 0).toLocaleString("en-BD", {
    maximumFractionDigits: 2
  })}`;

const initialForm = {
  name: "",
  phone: "",
  email: "",
  district: "",
  address: "",
  postCode: "",
  note: "",
  deliveryZone: ""
};

export default function Checkout() {
  const navigate = useNavigate();

  const {
    quantity,
    replaceCart,
    clearCart
  } = useCart();

  const [product, setProduct] = useState(null);
  const [rates, setRates] = useState(null);
  const [deliveryZones, setDeliveryZones] = useState([]);
  const [codEnabled, setCodEnabled] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);

  useEffect(() => {
    let active = true;

    Promise.all([
      getPublicProduct(),
      api.get("/orders/delivery-rates")
    ])
      .then(([p, r]) => {
        if (!active) return;
        setProduct(p);
        setRates(r.data.rates);

        const zones = Array.isArray(r.data.zones)
          ? r.data.zones.filter(zone => zone.enabled)
          : [];

        setDeliveryZones(zones);

        setForm(old => ({
          ...old,
          deliveryZone: zones.some(
            zone => zone.id === old.deliveryZone
          ) ? old.deliveryZone : ""
        }));
        setCodEnabled(r.data.codEnabled === true);
      })
      .catch(() => {
        if (active) {
          setError("প্রোডাক্টের তথ্য পাওয়া যাচ্ছে না।");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const update = (key, value) => {
    setForm(old => ({ ...old, [key]: value }));
  };

  const minimum = product?.minQuantity || 1;

  const maximum = product
    ? Math.min(
        product.maxQuantity,
        product.trackStock
          ? product.stock
          : product.maxQuantity
      )
    : 0;

  const validQuantity =
    quantity >= minimum &&
    quantity <= maximum;

  const subtotal = Math.round(
    Number(product?.salePrice || 0) * quantity * 100
  ) / 100;

  const selectedZone = deliveryZones.find(
    zone => zone.id === form.deliveryZone
  );

  const validDeliveryZone = Boolean(selectedZone);

  const delivery = selectedZone?.charge ?? 0;

  const total = Math.round(
    (subtotal + delivery) * 100
  ) / 100;

  useEffect(() => {
    if (!product || !validQuantity || !codEnabled) return;

    function trackCheckout() {
      trackEvent("InitiateCheckout", {
        content_ids: [String(product._id)],
        content_type: "product",
        value: subtotal,
        currency: "BDT",
        num_items: quantity
      }, `checkout_${performance.timeOrigin}`, true);
    }

    trackCheckout();

    window.addEventListener(
      "arisha-consent-changed", trackCheckout
    );

    return () => window.removeEventListener(
      "arisha-consent-changed", trackCheckout
    );
  }, [product, validQuantity, codEnabled, subtotal, quantity]);

  async function submitOrder(e) {
    e.preventDefault();

    if (
      busy.current ||
      !validQuantity ||
      !rates ||
      !codEnabled ||
      !validDeliveryZone
    ) return;

    if (!/^01[3-9]\d{8}$/.test(form.phone.trim())) {
      setError("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।");
      return;
    }

    busy.current = true;
    setSubmitting(true);
    setError("");

    try {
      const payload = Object.fromEntries(
        Object.entries(form).map(([key, value]) => [
          key, value.trim()
        ])
      );

      const orderPayload = {
        ...payload,
        quantity,
        quotedDeliveryCharge: delivery
      };

      const idempotencyKey =
        await getCheckoutAttempt(orderPayload);

      const { data } = await api.post(
        "/orders",
        orderPayload,
        {
          timeout: 45000,
          headers: {
            "Idempotency-Key": idempotencyKey
          }
        }
      );

      if (!data.success || !data.order?.orderId) {
        throw new Error("Order response invalid");
      }

      try {
        sessionStorage.setItem(
          "arisha_last_order",
          JSON.stringify(data.order)
        );
      } catch {}

      if (data.order.eventId && !data.replayed) {
        Promise.resolve()
          .then(() => trackEvent("Purchase", {
            value: data.order.pricing.subtotal,
            currency: "BDT",
            content_ids: [String(data.order.productId)],
            content_type: "product",
            num_items: data.order.quantity
          }, data.order.eventId, true))
          .catch(() => {});
      }

      clearCart();
      clearCheckoutAttempt(idempotencyKey);

      navigate("/order-success", {
        replace: true,
        state: { order: data.order }
      });

    } catch (err) {
      const status = err.response?.status;
      const fields = err.response?.data?.errors;

      if (fields?.length) {
        setError(fields.map(
          item => `${item.field}: ${item.message}`
        ).join(" | "));
      } else if (!status || status >= 500) {
        setError(
          "অর্ডার নিশ্চিত হয়েছে কি না যাচাই করা যাচ্ছে না। " +
          "একই তথ্য অপরিবর্তিত রেখে পুনরায় চেষ্টা করুন। " +
          "তথ্য পরিবর্তনের আগে বিক্রেতার সঙ্গে যোগাযোগ করুন।"
        );
      } else {
        setError(
          err.response?.data?.message ||
          "অর্ডার সম্পন্ন করা যায়নি।"
        );
      }

    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full mt-2 rounded-xl bg-[#f7f8f5] border " +
    "border-gray-200 px-4 py-3 text-sm";

  const cardClass =
    "bg-white border border-gray-100 rounded-3xl " +
    "p-5 md:p-8 shadow-sm";

  return (
    <div className="min-h-screen bg-[#f4f6ef]">
      <header className="bg-white border-b">
        <div className="site-container h-[76px] flex items-center justify-between">
          <Link to="/" className="brand-logo">
            <SiteBrand />
          </Link>

          <Link to="/" className="flex items-center gap-2 text-sm">
            <ArrowLeft size={16} />
            ফিরে যান
          </Link>
        </div>
      </header>

      {loading ? (
        <div className="min-h-[60vh] grid place-items-center">
          <LoaderCircle className="animate-spin" />
        </div>
      ) : !product || !rates || quantity === 0 ? (
        <main className="site-container py-24 text-center">
          <h1 className="text-2xl font-bold">
            {error || "আপনার কার্ট খালি"}
          </h1>
          <Link to="/" className="primary-button inline-flex mt-6">
            প্রোডাক্ট দেখুন
          </Link>
        </main>
      ) : (
        <main className="site-container py-12 md:py-16">

          <div className="flex items-center gap-2 text-[#234d35] text-sm font-semibold mb-3">
            <ShieldCheck size={18} />
            SECURE CHECKOUT
          </div>

          <h1 className="text-3xl md:text-4xl font-bold">
            আপনার অর্ডার কনফার্ম করুন
          </h1>

          <p className="text-gray-500 mt-3 mb-8">
            সঠিক ডেলিভারি তথ্য দিয়ে অর্ডার সম্পন্ন করুন।
          </p>

          <form
            onSubmit={submitOrder}
            className="grid lg:grid-cols-[1.65fr_1fr] gap-6 items-start"
          >
            <div className="space-y-6">

              <section className={cardClass}>
                <h2 className="text-xl font-bold mb-2">
                  Delivery Information
                </h2>
                <p className="text-sm text-gray-500 mb-6">
                  সঠিক তথ্য দিন যেন সহজে পণ্য পৌঁছে দেওয়া যায়।
                </p>

                <div className="grid sm:grid-cols-2 gap-5">
                  {[
                    ["আপনার নাম", "name", "সম্পূর্ণ নাম", true, "text"],
                    ["মোবাইল নম্বর", "phone", "01XXXXXXXXX", true, "tel"],
                    ["ইমেইল (Optional)", "email", "example@gmail.com", false, "email"],
                    ["জেলা", "district", "আপনার জেলা", true, "text"],
                    ["পোস্ট কোড (Optional)", "postCode", "2200", false, "text"]
                  ].map(([label,key,placeholder,required,type]) => (
                    <label key={key} className="block text-sm font-medium">
                      {label}
                      <input
                        type={type}
                        required={required}
                        name={key}
                        autoComplete={{
                          name: "name",
                          phone: "tel",
                          email: "email",
                          district: "address-level2",
                          postCode: "postal-code"
                        }[key]}
                        maxLength={{
                          name: 100,
                          phone: 11,
                          email: 254,
                          district: 100,
                          postCode: 10
                        }[key]}
                        inputMode={
                          key === "postCode"
                            ? "numeric"
                            : undefined
                        }
                        placeholder={placeholder}
                        className={inputClass}
                        value={form[key]}
                        onChange={e => update(key,e.target.value)}
                        disabled={submitting}
                      />
                    </label>
                  ))}

                  <label className="sm:col-span-2 text-sm font-medium">
                    সম্পূর্ণ ঠিকানা
                    <textarea
                      required
                      minLength={10}
                      maxLength={1000}
                      rows={4}
                      placeholder="এলাকা, থানা, বাসা/রোড..."
                      className={inputClass}
                      value={form.address}
                      onChange={e => update("address", e.target.value)}
                      disabled={submitting}
                    />
                  </label>

                  <label className="sm:col-span-2 text-sm font-medium">
                    অর্ডার নোট (Optional)
                    <textarea
                      name="note"
                      rows={3}
                      maxLength={500}
                      placeholder="অর্ডার সম্পর্কে বিশেষ কোনো নির্দেশনা থাকলে লিখুন..."
                      className={inputClass}
                      value={form.note}
                      onChange={e => update("note",e.target.value)}
                      disabled={submitting}
                    />
                  </label>
                </div>
              </section>

              <section className={cardClass}>
                <h2 className="text-xl font-bold mb-5">
                  Delivery Area
                </h2>

                <div className="space-y-3">
                  {deliveryZones.map(({ id: key, name: label, charge }) => (
                    <label key={key} className={`flex items-center gap-3 border rounded-xl p-4 cursor-pointer ${
                      form.deliveryZone === key
                        ? "border-[#234d35] bg-green-50"
                        : "border-gray-200"
                    }`}>
                      <input
                        type="radio"
                        name="deliveryZone"
                        checked={form.deliveryZone === key}
                        onChange={() => update("deliveryZone",key)}
                        disabled={submitting}
                      />
                      <span className="flex-1">{label}</span>
                      <strong>{charge === 0 ? "ফ্রি" : money(charge)}</strong>
                    </label>
                  ))}
                </div>
              </section>

              <section className={cardClass}>
                <h2 className="text-xl font-bold mb-4">
                  Payment Method
                </h2>

                <div className="border-2 border-[#234d35] bg-green-50 rounded-xl p-5 flex items-center gap-4">
                  <Banknote size={28} className="text-[#234d35]" />
                  <div>
                    <strong>Cash on Delivery</strong>
                    <p className="text-sm text-gray-600 mt-1">
                      পণ্য হাতে পেয়ে মূল্য পরিশোধ করুন।
                    </p>
                  </div>
                </div>
              </section>

            </div>

            <section className={`${cardClass} lg:sticky lg:top-6`}>
              <h2 className="text-xl font-bold mb-6">
                Order Summary
              </h2>

              <div className="flex gap-4 items-start">

                <img
                  src={product.mainImage}
                  alt={product.name}
                  className="w-20 h-24 object-contain bg-green-50 rounded-xl"
                />

                <div className="flex-1">
                  <h3 className="font-semibold">{product.name}</h3>

                  <p className="text-sm text-gray-500 mt-1">
                    {money(product.salePrice)} / item
                  </p>

                  <div className="flex items-center gap-3 mt-4">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={submitting || quantity <= minimum}
                      onClick={() => replaceCart(quantity-1)}
                      className="border rounded-lg p-2"
                    >
                      <Minus size={15}/>
                    </button>

                    <strong>{quantity}</strong>

                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={submitting || quantity >= maximum}
                      onClick={() => replaceCart(quantity+1)}
                      className="border rounded-lg p-2"
                    >
                      <Plus size={15}/>
                    </button>

                    <button
                      type="button"
                      aria-label="Remove product"
                      disabled={submitting}
                      onClick={clearCart}
                      className="text-red-600 ml-auto"
                    >
                      <Trash2 size={17}/>
                    </button>
                  </div>
                </div>
              </div>

              <div className="border-t my-6"/>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <strong>{money(subtotal)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Delivery</span>
                  <strong>{validDeliveryZone ? money(delivery) : "এলাকা নির্বাচন করুন"}</strong>
                </div>
              </div>

              <div className="border-t border-dashed my-6"/>

              <div className="flex justify-between items-center mb-6">
                <strong>Total</strong>
                <strong className="text-3xl text-[#234d35]">
                  {validDeliveryZone ? money(total) : "—"}
                </strong>
              </div>

              {!validDeliveryZone && (
                <p className="text-red-600 text-sm mb-4">
                  {deliveryZones.length
                    ? "আপনার ডেলিভারি এলাকা নির্বাচন করুন।"
                    : "বর্তমানে কোনো ডেলিভারি এলাকা চালু নেই।"}
                </p>
              )}

              {!codEnabled && (
                <p className="text-red-600 text-sm mb-4">
                  বর্তমানে অর্ডার গ্রহণ বন্ধ রয়েছে।
                </p>
              )}

              {!validQuantity && (
                <p role="alert" className="text-red-600 text-sm mb-4">
                  নির্বাচিত পরিমাণ স্টকে নেই অথবা অর্ডার সীমার বাইরে।
                </p>
              )}

              {error && (
                <div role="alert" className="bg-red-50 text-red-700 rounded-xl p-3 text-sm mb-4">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !validQuantity || !codEnabled || !validDeliveryZone}
                className="primary-button w-full"
              >
                {submitting
                  ? "Processing..."
                   : validDeliveryZone
                    ? `অর্ডার কনফার্ম করুন — ${money(total)}`
                    : "ডেলিভারি এলাকা নির্বাচন করুন"}
              </button>

              <div className="flex justify-center items-center gap-2 mt-4 text-xs text-gray-500">
                <LockKeyhole size={14}/>
                Secure Order Submission
              </div>
            </section>
          </form>
        </main>
      )}
    </div>
  );
}
