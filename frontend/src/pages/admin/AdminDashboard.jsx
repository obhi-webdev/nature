import SEOPanel from "./SEOPanel";
import TrackingPanel from "./TrackingPanel";
import PageEditor from "./PageEditor";
import SettingsPanel from "./SettingsPanel";
import OrdersPanel from "./OrdersPanel";
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
  Leaf,
  LayoutDashboard,
  Package,
  Images,
  ShoppingCart,
  Settings,
  LogOut,
  Eye,
  Save,
  UploadCloud,
  X,
  Menu,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";

import api from "../../api/client";
import {
  getCurrentAdmin,
  logoutAdmin,
} from "../../api/auth";

const emptyProduct = {
  name: "",
  sku: "AN-001",
  shortDescription: "",
  description: "",
  regularPrice: 0,
  salePrice: 0,
  stock: 0,
  trackStock: true,
  mainImage: "",
  gallery: [],
  benefits: [],
  features: [],
  buttonText: "এখনই অর্ডার করুন",
  stockText: "",
  minQuantity: 1,
  maxQuantity: 10,
  isActive: false,
};

const fields = Object.keys(emptyProduct);

const menu = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Product", icon: Package },
  { name: "Media Library", icon: Images },
  { name: "Orders", icon: ShoppingCart },
  { name: "Page Editor", icon: Settings },
  { name: "Meta Pixel & CAPI", icon: Settings },
  { name: "SEO Settings", icon: Settings },
  { name: "Settings", icon: Settings },
];

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [product, setProduct] = useState(emptyProduct);
  const [media, setMedia] = useState([]);
  const [configured, setConfigured] = useState(false);
  const [tab, setTab] = useState("Product");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingMediaId, setDeletingMediaId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sidebar, setSidebar] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const user = await getCurrentAdmin();
        setAdmin(user);

        const [p, m, s] = await Promise.all([
          api.get("/products/admin"),
          api.get("/media"),
          api.get("/media/status"),
        ]);

        if (p.data.product) {
          const clean = {};
          for (const key of fields) {
            clean[key] =
              p.data.product[key] ?? emptyProduct[key];
          }
          setProduct(clean);
        }

        setMedia(m.data.media || []);
        setConfigured(s.data.configured);

      } catch (err) {
        if (err.response?.status === 401) {
          navigate("/admin", { replace: true });
        } else {
          setError("Unable to load dashboard.");
        }
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [navigate]);

  const update = (key, value) => {
    setProduct(prev => ({ ...prev, [key]: value }));
  };

  async function saveProduct() {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {};

      for (const key of fields) {
        payload[key] = product[key];
      }

      const { data } = await api.put(
        "/products/admin",
        payload
      );

      const clean = {};

      for (const key of fields) {
        clean[key] =
          data.product[key] ?? emptyProduct[key];
      }

      setProduct(clean);
      setMessage("Product saved successfully.");

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(file, category) {
    if (!file || uploading) return;

    if (file.size > 4 * 1024 * 1024) {
      setError("Maximum image size is 4 MB.");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const form = new FormData();
      form.append("category", category);
      form.append("image", file);

      const { data } = await api.post(
        "/media/upload",
        form,
        { timeout: 60000 }
      );

      const uploaded = data.media;

      setMedia(prev => [uploaded, ...prev]);

      if (category === "product") {
        update("mainImage", uploaded.url);
      }

      if (category === "gallery") {
        setProduct(prev => ({
          ...prev,
          gallery: [
            ...new Set([...prev.gallery, uploaded.url])
          ].slice(0, 20),
        }));
      }

      setMessage(
        "Image uploaded. Save product changes to apply it."
      );

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Image upload failed."
      );
    } finally {
      setUploading(false);
    }
  }


  // ARISHA_IMAGEKIT_DELETE_V2
  async function deleteMedia(item) {
    if (!item?._id || deletingMediaId) return;

    const accepted = window.confirm(
      `Permanently delete "${item.name}" from ImageKit and Media Library? This cannot be undone.`
    );

    if (!accepted) return;

    setDeletingMediaId(item._id);
    setError("");
    setMessage("");

    try {
      const { data } = await api.delete(
        `/media/${encodeURIComponent(item._id)}`,
        { timeout: 60000 }
      );

      if (!data?.success) {
        throw new Error("Image deletion was not confirmed");
      }

      setMedia(previous =>
        previous.filter(file => file._id !== item._id)
      );

      setMessage(
        "Image deleted from ImageKit and Media Library."
      );

    } catch (error) {
      setError(
        error.response?.data?.message ||
        error.message ||
        "Unable to delete image."
      );

    } finally {
      setDeletingMediaId(null);
    }
  }

  async function handleLogout() {
    try {
      await logoutAdmin();
      navigate("/admin", { replace: true });
    } catch {
      setError("Logout failed.");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <LoaderCircle className="animate-spin text-green-800" />
      </div>
    );
  }

  if (!admin) {
    return (
      <main className="p-10 text-center">
        <p>{error || "Authentication required."}</p>
        <Link to="/admin">Sign In</Link>
      </main>
    );
  }

  const discount = product.regularPrice > product.salePrice
    ? Math.round(
        (1 - product.salePrice / product.regularPrice) * 100
      )
    : 0;

  const inputClass =
    "w-full mt-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm";

  const cardClass =
    "bg-white border border-gray-200 rounded-2xl p-5 md:p-7";

  return (
    <div className="min-h-screen bg-[#f5f7f3]">

      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#172e20] text-white p-5 flex flex-col transition-transform lg:translate-x-0 ${
        sidebar ? "translate-x-0" : "-translate-x-full"
      }`}>

        <div className="flex items-center gap-3 mb-10">
          <Leaf size={27} />
          <div>
            <h2 className="font-bold">Arisha Natural</h2>
            <p className="text-xs text-white/50">
              Administration
            </p>
          </div>

          <button
            className="lg:hidden ml-auto"
            onClick={() => setSidebar(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="space-y-2">
          {menu.map(item => (
            <button
              key={item.name}
              onClick={() => {
                setTab(item.name);
                setSidebar(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm ${
                tab === item.name
                  ? "bg-white/15 text-white"
                  : "text-white/65 hover:bg-white/10"
              }`}
            >
              <item.icon size={19} />
              {item.name}
            </button>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="mt-auto flex items-center gap-3 p-3 text-sm text-white/70"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </aside>

      {sidebar && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={() => setSidebar(false)}
        />
      )}

      <div className="lg:ml-64">

        <header className="bg-white border-b sticky top-0 z-30 px-5 md:px-8 py-4 flex items-center justify-between gap-3">

          <div className="flex items-center gap-3">
            <button
              className="lg:hidden"
              onClick={() => setSidebar(true)}
            >
              <Menu size={23} />
            </button>
            <h1 className="text-lg font-semibold">{tab}</h1>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="/?preview=1"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-green-800"
            >
              <Eye size={18} />
              Preview
            </a>

            <div className="hidden sm:block text-sm font-semibold">
              {admin.name}
            </div>
          </div>

        </header>

        <main className="max-w-7xl mx-auto p-5 md:p-8 space-y-5">

          {message && (
            <div role="status" className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-xl flex items-center gap-2">
              <CheckCircle2 size={18} />
              {message}
            </div>
          )}

          {error && (
            <div role="alert" className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl">
              {error}
            </div>
          )}

          {tab === "Overview" && (
            <>
              <h2 className="text-2xl font-bold">
                Welcome, {admin.name}
              </h2>

              <div className="grid sm:grid-cols-3 gap-4">
                {[
                  ["Product Status", product.isActive ? "Published" : "Draft"],
                  ["Current Stock", product.stock],
                  ["Media Files Loaded", media.length],
                ].map(([label, value]) => (
                  <div key={label} className={cardClass}>
                    <p className="text-gray-500 text-sm">{label}</p>
                    <h3 className="text-2xl font-bold mt-3">
                      {value}
                    </h3>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setTab("Product")}
                className="primary-button"
              >
                Manage Product
              </button>
            </>
          )}

          {tab === "Product" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold">
                    Product Management
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Manage your landing page product.
                  </p>
                </div>

                <button
                  disabled={saving || uploading}
                  onClick={saveProduct}
                  className="primary-button"
                >
                  <Save size={18} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>

              <div className="grid xl:grid-cols-[1.5fr_1fr] gap-5">

                <div className="space-y-5">

                  <section className={cardClass}>
                    <h3 className="font-bold mb-5">
                      General Information
                    </h3>

                    {[
                      ["Product Name", "name"],
                      ["Product SKU", "sku"],
                      ["Order Button Text", "buttonText"],
                      ["Stock Message", "stockText"],
                    ].map(([label, key]) => (
                      <label key={key} className="block mb-4 text-sm font-medium">
                        {label}
                        <input
                          className={inputClass}
                          value={product[key]}
                          onChange={e => update(key, e.target.value)}
                        />
                      </label>
                    ))}

                    {[
                      ["Short Description", "shortDescription", 3],
                      ["Full Description", "description", 6],
                    ].map(([label, key, rows]) => (
                      <label key={key} className="block mb-4 text-sm font-medium">
                        {label}
                        <textarea
                          rows={rows}
                          className={inputClass}
                          value={product[key]}
                          onChange={e => update(key, e.target.value)}
                        />
                      </label>
                    ))}
                  </section>

                  <section className={cardClass}>
                    <h3 className="font-bold mb-5">
                      Pricing & Inventory
                    </h3>

                    <div className="grid sm:grid-cols-2 gap-4">
                      {[
                        ["Regular Price (৳)", "regularPrice", 0, "0.01"],
                        ["Sale Price (৳)", "salePrice", 0, "0.01"],
                        ["Stock Quantity", "stock", 0, "1"],
                        ["Minimum Order", "minQuantity", 1, "1"],
                        ["Maximum Order", "maxQuantity", 1, "1"],
                      ].map(([label, key, min, step]) => (
                        <label key={key} className="text-sm font-medium">
                          {label}
                          <input
                            type="number"
                            min={min}
                            step={step}
                            className={inputClass}
                            value={product[key]}
                            onChange={e =>
                              update(key, Number(e.target.value))
                            }
                          />
                        </label>
                      ))}

                      <div>
                        <p className="text-sm font-medium">
                          Discount
                        </p>
                        <div className="mt-2 bg-green-50 text-green-800 rounded-xl p-3 font-bold">
                          {discount}%
                        </div>
                      </div>
                    </div>

                    <label className="flex items-center gap-3 mt-5 text-sm">
                      <input
                        type="checkbox"
                        checked={product.trackStock}
                        onChange={e =>
                          update("trackStock", e.target.checked)
                        }
                      />
                      Enable Stock Tracking
                    </label>

                  </section>

                  <section className={cardClass}>
                    <h3 className="font-bold mb-5">
                      Product Benefits & Features
                    </h3>

                    {[
                      ["Product Benefits", "benefits"],
                      ["Product Features", "features"],
                    ].map(([label, key]) => (
                      <label key={key} className="block mb-5 text-sm font-medium">
                        {label}
                        <textarea
                          rows={6}
                          className={inputClass}
                          value={product[key].join("\n")}
                          onChange={e =>
                            update(key, e.target.value.split("\n"))
                          }
                          onBlur={() =>
                            update(
                              key,
                              product[key]
                                .map(s => s.trim())
                                .filter(Boolean)
                            )
                          }
                          placeholder="One item per line"
                        />
                        <span className="text-xs text-gray-400">
                          One item per line
                        </span>
                      </label>
                    ))}
                  </section>

                </div>

                <div className="space-y-5">

                  <section className={cardClass}>
                    <h3 className="font-bold mb-5">
                      Main Product Image
                    </h3>

                    {product.mainImage ? (
                      <div className="relative mb-4">
                        <img
                          src={product.mainImage}
                          alt="Main product"
                          className="w-full aspect-square object-contain rounded-xl bg-gray-50"
                        />
                        <button
                          onClick={() => update("mainImage", "")}
                          className="absolute top-2 right-2 bg-white rounded-full p-2 shadow"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : null}

                    <label className="border-2 border-dashed border-green-200 rounded-xl p-8 flex flex-col items-center gap-3 cursor-pointer text-green-800">
                      <UploadCloud size={30} />
                      <span className="text-sm font-semibold">
                        {uploading ? "Uploading..." : "Upload Main Image"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        disabled={uploading}
                        onChange={e => {
                          uploadImage(e.target.files?.[0], "product");
                          e.target.value = "";
                        }}
                      />
                    </label>

                    <input
                      className={inputClass}
                      value={product.mainImage}
                      placeholder="Or enter HTTPS image URL"
                      onChange={e => update("mainImage", e.target.value)}
                    />

                  </section>

                  <section className={cardClass}>
                    <h3 className="font-bold mb-5">
                      Product Gallery
                    </h3>

                    <div className="grid grid-cols-3 gap-3">
                      {product.gallery.map((url, i) => (
                        <div key={`${url}-${i}`} className="relative">
                          <img
                            src={url}
                            alt="Gallery"
                            className="aspect-square object-cover rounded-xl w-full"
                          />
                          <button
                            onClick={() =>
                              update(
                                "gallery",
                                product.gallery.filter((_, j) => i !== j)
                              )
                            }
                            className="absolute top-1 right-1 bg-white rounded-full p-1"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <label className="mt-4 border-2 border-dashed border-green-200 rounded-xl p-6 flex flex-col items-center gap-3 cursor-pointer">
                      <UploadCloud size={25} />
                      <span className="text-sm">Add Gallery Image</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        disabled={uploading || product.gallery.length >= 20}
                        onChange={e => {
                          uploadImage(e.target.files?.[0], "gallery");
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </section>

                  <section className={cardClass}>
                    <h3 className="font-bold mb-5">
                      Publishing Status
                    </h3>

                    <select
                      className={inputClass}
                      value={product.isActive ? "published" : "draft"}
                      onChange={e =>
                        update("isActive", e.target.value === "published")
                      }
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>

                    <p className="text-xs text-gray-500 mt-3">
                      Save changes to apply publishing status.
                    </p>

                    <button
                      disabled={saving || uploading}
                      onClick={saveProduct}
                      className="primary-button w-full mt-5"
                    >
                      <Save size={18} />
                      {saving ? "Saving..." : "Save Product"}
                    </button>
                  </section>
                </div>
              </div>
            </>
          )}

          {tab === "Media Library" && (
            <section className={cardClass}>
              <div className="flex flex-wrap justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold">Media Library</h2>
                  <p className="text-sm text-gray-500 mt-2">
                    ImageKit: {configured ? "Configured" : "Not configured"}
                  </p>
                </div>

                <label className="primary-button cursor-pointer">
                  <UploadCloud size={18} />
                  Upload Image
                  <input
                    hidden
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={e => {
                      uploadImage(e.target.files?.[0], "general");
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>

              {media.length === 0 && (
                <p className="text-gray-500 py-10 text-center">
                  No uploaded images yet.
                </p>
              )}

              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {media.map(item => (
                  <div key={item._id} className="border rounded-xl overflow-hidden">
                    <img
                      src={item.url}
                      alt={item.name}
                      loading="lazy"
                      className="aspect-square w-full object-cover"
                    />
                    <div className="p-3 text-sm">
                      <p className="text-gray-500 mb-3">
                        {item.category}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          className="text-green-800 font-medium"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(item.url);
                              setMessage("Image URL copied.");
                            } catch {
                              setError("Unable to copy image URL.");
                            }
                          }}
                        >
                          Copy URL
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteMedia(item)}
                          disabled={deletingMediaId !== null}
                          className="rounded-lg border border-red-200 px-3 py-2 text-red-700 font-semibold hover:bg-red-50 disabled:opacity-50"
                          aria-label={`Delete ${item.name}`}
                        >
                          {deletingMediaId === item._id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === "Orders" && <OrdersPanel />}

          {tab === "Page Editor" && <PageEditor />}
          {tab === "Meta Pixel & CAPI" && <TrackingPanel />}
          {tab === "SEO Settings" && <SEOPanel />}
          {tab === "Settings" && <SettingsPanel />}

        </main>
      </div>
    </div>
  );
}
