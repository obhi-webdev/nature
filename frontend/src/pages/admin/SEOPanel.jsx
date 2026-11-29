import { useEffect, useState } from "react";
import {
  Save, UploadCloud, LoaderCircle, X
} from "lucide-react";

import api from "../../api/client";

export default function SEOPanel() {
  const [seo, setSEO] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get("/seo/admin")
      .then(({ data }) => setSEO(data.seo))
      .catch(() => setError("Unable to load SEO settings"));
  }, []);

  function update(key, value) {
    setSEO(old => ({ ...old, [key]: value }));
  }

  async function save(e) {
    e.preventDefault();

    if (saving || uploading) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const { data } = await api.put("/seo/admin", seo);

      setSEO(data.seo);
      setMessage("SEO settings saved successfully");

      window.dispatchEvent(new Event("arisha-seo-updated"));

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save SEO settings"
      );
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(file) {
    if (!file || uploading || saving) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("Maximum image size is 5 MB");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const form = new FormData();
      form.append("image", file);
      form.append("category", "general");

      const { data } = await api.post(
        "/media/upload", form, { timeout: 60000 }
      );

      update("ogImage", data.media.url);

      setMessage("Image uploaded. Save SEO settings.");

    } catch (err) {
      setError(
        err.response?.data?.message || "Upload failed"
      );
    } finally {
      setUploading(false);
    }
  }

  const inputClass =
    "w-full mt-2 border border-gray-200 rounded-xl p-3 text-sm";

  const cardClass =
    "bg-white border border-gray-200 rounded-2xl p-6";

  if (!seo) return error
    ? <p role="alert">{error}</p>
    : <LoaderCircle className="animate-spin"/>;

  return (
    <form onSubmit={save} className="space-y-6 max-w-5xl">

      <header className="flex flex-wrap justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">
            SEO Settings
          </h2>
          <p className="text-sm text-gray-500 mt-2">
            Manage search visibility and social sharing.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="primary-button"
        >
          <Save size={18}/>
          {saving ? "Saving..." : "Save SEO Settings"}
        </button>
      </header>

      {error && (
        <p role="alert" className="bg-red-50 text-red-700 rounded-xl p-4">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="bg-green-50 text-green-800 rounded-xl p-4">
          {message}
        </p>
      )}

      <fieldset disabled={saving || uploading}
        className="space-y-6">

        <section className={cardClass}>

          <h3 className="text-lg font-bold mb-5">
            Search Engine Optimization
          </h3>

          <label className="block text-sm mb-5">
            Meta Title
            <input
              value={seo.title}
              maxLength={200}
              className={inputClass}
              onChange={e => update("title", e.target.value)}
            />
            <span className="text-xs text-gray-500">
              {seo.title.length} characters
            </span>
          </label>

          <label className="block text-sm mb-5">
            Meta Description
            <textarea
              rows={4}
              value={seo.description}
              maxLength={500}
              className={inputClass}
              onChange={e =>
                update("description", e.target.value)
              }
            />
            <span className="text-xs text-gray-500">
              {seo.description.length} characters
            </span>
          </label>

          <label className="block text-sm mb-5">
            Meta Keywords (Optional)
            <input
              value={seo.keywords}
              maxLength={500}
              className={inputClass}
              onChange={e =>
                update("keywords", e.target.value)
              }
            />
          </label>

          <label className="block text-sm">
            Canonical URL
            <input
              type="url"
              value={seo.canonicalUrl}
              className={inputClass}
              placeholder="https://your-domain.com/"
              onChange={e =>
                update("canonicalUrl", e.target.value)
              }
            />
          </label>

        </section>

        <section className={cardClass}>

          <h3 className="text-lg font-bold mb-5">
            Search Result Preview
          </h3>

          <div className="border rounded-xl p-5">
            <p className="text-sm text-gray-500 break-all">
              {seo.canonicalUrl || "https://your-domain.com"}
            </p>

            <h4 className="text-xl text-blue-800 mt-2">
              {seo.title || "Arisha Natural"}
            </h4>

            <p className="text-gray-600 mt-2 text-sm">
              {seo.description || "Your website description"}
            </p>
          </div>

          <p className="text-xs text-gray-500 mt-3">
            Illustrative preview. Search engines may display different text.
          </p>

        </section>

        <section className={cardClass}>

          <h3 className="text-lg font-bold mb-5">
            Social Media Sharing
          </h3>

          <label className="block text-sm mb-5">
            Open Graph Title
            <input
              value={seo.ogTitle}
              maxLength={200}
              className={inputClass}
              onChange={e =>
                update("ogTitle", e.target.value)
              }
            />
          </label>

          <label className="block text-sm mb-5">
            Open Graph Description
            <textarea
              rows={4}
              maxLength={500}
              value={seo.ogDescription}
              className={inputClass}
              onChange={e =>
                update("ogDescription", e.target.value)
              }
            />
          </label>

          <p className="text-sm font-medium mb-3">
            Social Sharing Image
          </p>

          {seo.ogImage && (
            <div className="relative mb-4">

              <img
                src={seo.ogImage}
                alt="Social sharing preview"
                className="w-full max-h-72 object-contain rounded-xl bg-gray-50"
              />

              <button
                type="button"
                aria-label="Remove sharing image"
                onClick={() => update("ogImage", "")}
                className="absolute top-2 right-2 bg-white p-2 rounded-full"
              >
                <X size={18}/>
              </button>

            </div>
          )}

          <label className="border-2 border-dashed rounded-xl p-8 flex items-center justify-center gap-3 cursor-pointer">

            <UploadCloud size={22}/>
            {uploading ? "Uploading..." : "Upload OG Image"}

            <input
              hidden
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={e => {
                uploadImage(e.target.files?.[0]);
                e.target.value = "";
              }}
            />

          </label>

          <p className="text-xs text-gray-500 mt-3">
            Recommended image dimensions: 1200 × 630 px.
          </p>

        </section>

        <section className={cardClass}>

          <h3 className="text-lg font-bold mb-5">
            Search Visibility
          </h3>

          {[
            ["Allow Search Engine Indexing", "indexEnabled"],
            ["Allow Search Engine Follow", "followEnabled"],
            ["Enable Product Structured Data", "structuredDataEnabled"]
          ].map(([label, key]) => (
            <label
              key={key}
              className="flex justify-between items-center border rounded-xl p-4 mb-3"
            >
              {label}
              <input
                type="checkbox"
                checked={seo[key]}
                onChange={e =>
                  update(key, e.target.checked)
                }
              />
            </label>
          ))}

        </section>

      </fieldset>

      <button
        type="submit"
        disabled={saving || uploading}
        className="primary-button"
      >
        <Save size={18}/>
        Save SEO Settings
      </button>

    </form>
  );
}
