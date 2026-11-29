import { useEffect, useState, useCallback } from "react";

import {
  ShoppingCart,
  Clock,
  CheckCircle2,
  Truck,
  RefreshCw,
  Search,
  X,
  Phone,
  MapPin,
  Package,
  ChevronLeft,
  ChevronRight,
  Save,
  LoaderCircle,
} from "lucide-react";

import api from "../../api/client";

const statuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

const transitions = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

const colors = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-purple-50 text-purple-700",
  shipped: "bg-cyan-50 text-cyan-700",
  delivered: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-700",
  returned: "bg-gray-100 text-gray-600",
};

const money = value =>
  `৳${Number(value || 0).toLocaleString("en-BD", {
    maximumFractionDigits: 2
  })}`;

const formatDate = value =>
  new Date(value).toLocaleString("en-BD", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short"
  });

const capitalize = value =>
  value.charAt(0).toUpperCase() + value.slice(1);

function StatusBadge({ status }) {
  return (
    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${colors[status] || "bg-gray-100"}`}>
      {capitalize(status)}
    </span>
  );
}

export default function OrdersPanel() {
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState([]);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState(null);
  const [nextStatus, setNextStatus] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [orderResponse, statsResponse] =
        await Promise.all([
          api.get("/orders/admin", {
            params: {
              page,
              ...(status ? { status } : {})
            }
          }),
          api.get("/orders/admin/stats")
        ]);

      setOrders(orderResponse.data.orders || []);
      setPagination(orderResponse.data.pagination);
      setStats(statsResponse.data.stats || []);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selected) return;

    const handler = e => {
      if (e.key === "Escape" && !saving) {
        setSelected(null);
      }
    };

    window.addEventListener("keydown", handler);

    return () =>
      window.removeEventListener("keydown", handler);
  }, [selected, saving]);

  function openOrder(order) {
    setSelected(order);
    setNextStatus(order.status);
    setNote(order.adminNote || "");
    setMessage("");
    setError("");
  }

  async function saveOrder() {
    if (!selected || saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const { data } = await api.patch(
        `/orders/admin/${selected._id}`,
        {
          status: nextStatus,
          adminNote: note
        }
      );

      setSelected(data.order);
      setNextStatus(data.order.status);
      setMessage("Order updated successfully.");

      await load();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update order."
      );
    } finally {
      setSaving(false);
    }
  }

  const count = key =>
    stats.find(item => item._id === key)?.count || 0;

  const totalOrders = stats.reduce(
    (sum, item) => sum + item.count, 0
  );

  const deliveredValue = stats
    .filter(item => item._id === "delivered")
    .reduce((sum, item) => sum + item.orderValue, 0);

  const activeValue = stats
    .filter(item =>
      !["cancelled", "returned"].includes(item._id)
    )
    .reduce((sum, item) => sum + item.orderValue, 0);

  const keyword = search.trim().toLowerCase();

  const visibleOrders = orders.filter(order => {
    if (!keyword) return true;

    return [
      order.orderId,
      order.customer?.name,
      order.customer?.phone,
      order.customer?.district,
    ].some(value =>
      String(value || "").toLowerCase().includes(keyword)
    );
  });

  const cards = [
    ["Total Orders", totalOrders, ShoppingCart],
    ["Pending Orders", count("pending"), Clock],
    ["Shipped Orders", count("shipped"), Truck],
    ["Delivered Orders", count("delivered"), CheckCircle2],
    ["Active Order Value", money(activeValue), Package],
    ["Delivered Order Value", money(deliveredValue), CheckCircle2],
  ];

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">
            Order Management
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Manage all customer orders.
          </p>
        </div>

        <button
          onClick={load}
          disabled={loading}
          className="outline-button"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map(([label, value, Icon]) => (
          <div
            key={label}
            className="bg-white border border-gray-200 rounded-2xl p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">{label}</p>
              <span className="bg-green-50 text-green-800 p-3 rounded-xl">
                <Icon size={19}/>
              </span>
            </div>
            <h3 className="text-2xl font-bold mt-4">
              {value}
            </h3>
          </div>
        ))}
      </div>

      {!selected && error && (
        <div role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl">
          {error}
        </div>
      )}

      <section className="bg-white border border-gray-200 rounded-2xl overflow-hidden">

        <div className="p-5 flex flex-wrap gap-3 justify-between border-b">
          <div className="flex items-center gap-2 border rounded-xl px-4 py-3 flex-1 min-w-48">
            <Search size={18} className="text-gray-400"/>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search current page..."
              className="outline-none w-full text-sm"
            />
          </div>

          <select
            value={status}
            onChange={e => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className="border rounded-xl px-4 py-3 text-sm"
          >
            <option value="">All Statuses</option>
            {statuses.map(item => (
              <option key={item} value={item}>
                {capitalize(item)}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="py-20 grid place-items-center">
            <LoaderCircle className="animate-spin text-green-800"/>
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="py-20 text-center text-gray-500">
            <ShoppingCart
              size={40}
              className="mx-auto mb-4 text-gray-300"
            />
            No orders found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left whitespace-nowrap text-sm">
              <thead className="bg-gray-50 text-gray-500">
                <tr>
                  {[
                    "Order ID",
                    "Customer",
                    "Phone",
                    "Qty",
                    "Total",
                    "Status",
                    "Date",
                    "Action"
                  ].map(label => (
                    <th
                      key={label}
                      className="px-5 py-4 font-medium"
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y">
                {visibleOrders.map(order => (
                  <tr
                    key={order._id}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-5 py-4 font-semibold">
                      {order.orderId}
                    </td>
                    <td className="px-5 py-4">
                      {order.customer.name}
                    </td>
                    <td className="px-5 py-4">
                      {order.customer.phone}
                    </td>
                    <td className="px-5 py-4">
                      {order.product.quantity}
                    </td>
                    <td className="px-5 py-4 font-semibold">
                      {money(order.pricing.total)}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={order.status}/>
                    </td>
                    <td className="px-5 py-4 text-gray-500">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => openOrder(order)}
                        className="text-green-800 font-semibold"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="p-5 border-t flex items-center justify-between">
          <p className="text-sm text-gray-500">
            {pagination.total} orders in selected filter
          </p>

          <div className="flex items-center gap-3">
            <button
              aria-label="Previous page"
              disabled={page <= 1 || loading}
              onClick={() => setPage(p => p - 1)}
              className="border rounded-lg p-2"
            >
              <ChevronLeft size={17}/>
            </button>

            <span className="text-sm">
              {page} / {Math.max(1, pagination.totalPages)}
            </span>

            <button
              aria-label="Next page"
              disabled={
                loading ||
                page >= pagination.totalPages
              }
              onClick={() => setPage(p => p + 1)}
              className="border rounded-lg p-2"
            >
              <ChevronRight size={17}/>
            </button>
          </div>
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex justify-end">

          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Order details"
            className="w-full max-w-xl bg-white h-full overflow-y-auto shadow-xl"
          >

            <header className="sticky top-0 bg-white border-b p-5 flex justify-between items-center z-10">
              <div>
                <h2 className="font-bold text-xl">Order Details</h2>
                <p className="text-gray-500 text-sm mt-1">
                  {selected.orderId}
                </p>
              </div>

              <button
                disabled={saving}
                onClick={() => setSelected(null)}
                aria-label="Close order details"
              >
                <X size={24}/>
              </button>
            </header>

            <div className="p-6 space-y-6">

              {message && (
                <p role="status" className="bg-green-50 text-green-800 p-4 rounded-xl">
                  {message}
                </p>
              )}

              {error && (
                <p role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl">
                  {error}
                </p>
              )}

              <section className="border rounded-2xl p-5">
                <h3 className="font-bold mb-4">
                  Customer Information
                </h3>

                <p className="font-semibold">
                  {selected.customer.name}
                </p>

                <a
                  href={`tel:${selected.customer.phone}`}
                  className="flex items-center gap-2 text-green-800 mt-3"
                >
                  <Phone size={16}/>
                  {selected.customer.phone}
                </a>

                <p className="flex items-start gap-2 mt-3 text-sm text-gray-600">
                  <MapPin size={18} className="shrink-0"/>
                  {selected.customer.address},
                  {" "}{selected.customer.district}
                </p>

                {selected.customer.postCode && (
                  <p className="text-sm text-gray-600">
                    Postcode: {selected.customer.postCode}
                  </p>
                )}

                {selected.customer.email && (
                  <p className="mt-3 text-sm">
                    {selected.customer.email}
                  </p>
                )}

                {selected.customer.note && (
                  <p className="mt-4 bg-gray-50 rounded-lg p-3 text-sm">
                    Customer Note: {selected.customer.note}
                  </p>
                )}
              </section>

              <section className="border rounded-2xl p-5">
                <h3 className="font-bold mb-4">
                  Ordered Product
                </h3>

                <div className="flex gap-4">
                  {selected.product.image && (
                    <img
                      src={selected.product.image}
                      alt={selected.product.name}
                      className="w-20 h-24 rounded-xl object-contain bg-gray-50"
                    />
                  )}

                  <div>
                    <p className="font-semibold">
                      {selected.product.name}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                      SKU: {selected.product.sku}
                    </p>
                    <p className="text-sm mt-2">
                      {money(selected.product.unitPrice)}
                      {" × "}
                      {selected.product.quantity}
                    </p>
                  </div>
                </div>

                <div className="border-t mt-5 pt-5 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <strong>
                      {money(selected.pricing.subtotal)}
                    </strong>
                  </div>

                  <div className="flex justify-between">
                    <div>
                      <span>Delivery Charge</span>
                      <p className="text-xs text-gray-500 mt-1">
                        {selected.deliveryZoneName ||
                          ({
                            inside_dhaka: "ঢাকার ভিতরে",
                            outside_dhaka: "ঢাকার বাইরে"
                          })[selected.deliveryZone] ||
                          selected.deliveryZone}
                      </p>
                    </div>
                    <strong>
                      {money(selected.pricing.deliveryCharge)}
                    </strong>
                  </div>

                  <div className="border-t pt-4 flex justify-between">
                    <strong>Total</strong>
                    <strong className="text-xl text-green-800">
                      {money(selected.pricing.total)}
                    </strong>
                  </div>

                  <p className="text-gray-500">
                    Payment: Cash on Delivery
                  </p>
                  <p className="text-gray-500">
                    Payment Status: {selected.paymentStatus}
                  </p>
                </div>
              </section>

              <section className="border rounded-2xl p-5">
                <h3 className="font-bold mb-4">
                  Manage Order
                </h3>

                <StatusBadge status={selected.status}/>

                <label className="block mt-5 text-sm font-medium">
                  Update Status

                  <select
                    value={nextStatus}
                    onChange={e => setNextStatus(e.target.value)}
                    disabled={saving}
                    className="w-full mt-2 border rounded-xl p-3"
                  >
                    {[
                      selected.status,
                      ...(transitions[selected.status] || [])
                    ].map(item => (
                      <option key={item} value={item}>
                        {capitalize(item)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block mt-5 text-sm font-medium">
                  Internal Admin Note
                  <textarea
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    maxLength={2000}
                    rows={4}
                    disabled={saving}
                    className="w-full mt-2 border rounded-xl p-3"
                    placeholder="Internal order notes..."
                  />
                </label>

                <button
                  onClick={saveOrder}
                  disabled={saving}
                  className="primary-button w-full mt-5"
                >
                  <Save size={17}/>
                  {saving ? "Saving..." : "Save Order Changes"}
                </button>

              </section>
            </div>

          </aside>
        </div>
      )}

    </div>
  );
}
