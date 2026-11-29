import DeliveryZonesEditor from "./DeliveryZonesEditor";
import { useEffect, useState } from "react";

import {
  Settings,
  Save,
  UploadCloud,
  ImageIcon,
  LoaderCircle,
  X,
  CheckCircle2
} from "lucide-react";

import api from "../../api/client";

export default function SettingsPanel() {

  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get("/settings/admin")
      .then(({ data }) => {
        setSettings(data.settings);
      })
      .catch(() => {
        setError("Unable to load website settings.");
      })
      .finally(() => setLoading(false));
  }, []);

  function update(key, value) {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  }

  function updateDelivery(key, value) {
    setSettings(prev => ({
      ...prev,
      delivery: {
        ...prev.delivery,
        [key]: value
      }
    }));
  }

  async function uploadImage(file, category) {
    if (!file || uploading) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("Maximum file size is 5 MB.");
      return;
    }

    setUploading(category);
    setError("");
    setMessage("");

    try {
      const form = new FormData();

      form.append("image", file);
      form.append("category", category);

      const { data } = await api.post(
        "/media/upload",
        form,
        { timeout: 60000 }
      );

      update(category, data.media.url);

      setMessage(
        "Image uploaded. Save settings to apply changes."
      );

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Image upload failed."
      );
    } finally {
      setUploading("");
    }
  }

  async function saveSettings(e) {
    e.preventDefault();

    if (saving || uploading) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const { data } = await api.put(
        "/settings/admin",
        settings
      );

      setSettings(data.settings);

      setMessage("Website settings saved successfully.");

      window.dispatchEvent(
        new Event("arisha-settings-updated")
      );

    } catch (err) {
      const issues = err.response?.data?.errors;

      setError(
        issues?.length
          ? issues.map(item =>
              `${item.field}: ${item.message}`
            ).join(" | ")
          : err.response?.data?.message ||
            "Unable to save settings."
      );

    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full mt-2 border border-gray-200 rounded-xl " +
    "bg-white px-4 py-3 text-sm";

  const cardClass =
    "bg-white border border-gray-200 rounded-2xl p-6";

  if (loading) {
    return (
      <div className="py-24 grid place-items-center">
        <LoaderCircle className="animate-spin"/>
      </div>
    );
  }

  if (!settings) {
    return (
      <p role="alert" className="text-red-600">
        {error || "Settings unavailable"}
      </p>
    );
  }

  return (
    <form
      onSubmit={saveSettings}
      className="space-y-6"
    >

      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">
            Website Settings
          </h2>

          <p className="text-gray-500 text-sm mt-2">
            Manage website branding and configuration.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving || Boolean(uploading)}
          className="primary-button"
        >
          <Save size={18}/>
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </header>

      {message && (
        <div role="status" className="bg-green-50 text-green-800 border border-green-200 p-4 rounded-xl flex items-center gap-2">
          <CheckCircle2 size={18}/>
          {message}
        </div>
      )}

      {error && (
        <div role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl">
          {error}
        </div>
      )}

      <fieldset disabled={saving || Boolean(uploading)}
        className="grid xl:grid-cols-2 gap-6">

        <div className="space-y-6">

          <section className={cardClass}>

            <h3 className="text-lg font-bold mb-6">
              Brand Identity
            </h3>

            <label className="block text-sm font-medium">
              Brand Name
              <input
                required
                maxLength={100}
                className={inputClass}
                value={settings.brandName}
                onChange={e =>
                  update("brandName", e.target.value)
                }
              />
            </label>

            <div className="grid sm:grid-cols-2 gap-4 mt-6">

              {["logo", "favicon"].map(key => (
                <div key={key}>

                  <p className="text-sm font-medium capitalize mb-3">
                    {key}
                  </p>

                  <div className="relative border border-gray-200 bg-gray-50 rounded-xl h-36 flex items-center justify-center overflow-hidden">

                    {settings[key] ? (
                      <>
                        <img
                          src={settings[key]}
                          alt={key}
                          className="max-w-full max-h-full object-contain p-4"
                        />

                        <button
                          type="button"
                          aria-label={`Remove ${key}`}
                          onClick={() => update(key, "")}
                          className="absolute top-2 right-2 p-2 bg-white rounded-full shadow"
                        >
                          <X size={15}/>
                        </button>
                      </>
                    ) : (
                      <ImageIcon
                        size={34}
                        className="text-gray-300"
                      />
                    )}

                  </div>

                  <label className="outline-button mt-3 text-sm cursor-pointer">

                    <UploadCloud size={17}/>

                    {uploading === key
                      ? "Uploading..."
                      : `Upload ${key}`}

                    <input
                      hidden
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={e => {
                        uploadImage(e.target.files?.[0], key);
                        e.target.value = "";
                      }}
                    />
                  </label>

                </div>
              ))}

            </div>
          </section>

          <section className={cardClass}>
            <h3 className="text-lg font-bold mb-5">
              Contact Information
            </h3>

            {[
              ["Phone Number", "phone", "tel"],
              ["WhatsApp Number", "whatsapp", "tel"],
              ["Email Address", "email", "email"],
              ["Facebook Page URL", "facebookUrl", "url"],
              ["Instagram URL", "instagramUrl", "url"]
            ].map(([label, key, type]) => (
              <label
                key={key}
                className="block text-sm font-medium mb-4"
              >
                {label}
                <input
                  type={type}
                  className={inputClass}
                  value={settings[key] || ""}
                  onChange={e =>
                    update(key, e.target.value)
                  }
                />
              </label>
            ))}

            <label className="block text-sm font-medium">
              Business Address
              <textarea
                rows={3}
                maxLength={500}
                className={inputClass}
                value={settings.address}
                onChange={e =>
                  update("address", e.target.value)
                }
              />
            </label>
          </section>

        </div>

        <div className="space-y-6">

          <DeliveryZonesEditor
              zones={settings.deliveryZones || []}
              onChange={zones => update("deliveryZones", zones)}
            />

          <section className={cardClass}>
            <h3 className="text-lg font-bold mb-5">
              Payment Settings
            </h3>

            <label className="flex items-center justify-between border rounded-xl p-4 gap-4">
              <div>
                <p className="font-medium">
                  Cash on Delivery
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Allow customers to place COD orders.
                </p>
              </div>

              <input
                type="checkbox"
                checked={settings.codEnabled}
                onChange={e =>
                  update("codEnabled", e.target.checked)
                }
                className="w-5 h-5 accent-green-800"
              />
            </label>

          </section>

          <section className={cardClass}>
            <h3 className="text-lg font-bold mb-5">
              Website Appearance
            </h3>

            <label className="block text-sm font-medium">
              Primary Theme Color

              <div className="flex items-center gap-4 mt-3">
                <input
                  type="color"
                  value={settings.primaryColor}
                  onChange={e =>
                    update("primaryColor", e.target.value)
                  }
                  className="w-16 h-12 rounded-lg border cursor-pointer"
                />

                <span className="font-mono">
                  {settings.primaryColor}
                </span>
              </div>
            </label>

            <label className="flex items-center gap-3 mt-7 text-sm">
              <input
                type="checkbox"
                checked={settings.announcementEnabled}
                onChange={e =>
                  update(
                    "announcementEnabled",
                    e.target.checked
                  )
                }
              />
              Enable Announcement Bar
            </label>

            <label className="block text-sm font-medium mt-4">
              Announcement Text
              <textarea
                rows={3}
                maxLength={300}
                className={inputClass}
                value={settings.announcement}
                onChange={e =>
                  update("announcement", e.target.value)
                }
              />
            </label>

            <label className="block text-sm font-medium mt-4">
              Footer Copyright
              <textarea
                rows={2}
                maxLength={300}
                className={inputClass}
                value={settings.copyright}
                onChange={e =>
                  update("copyright", e.target.value)
                }
              />
            </label>

          </section>

        </div>

      </fieldset>

      <button
        type="submit"
        disabled={saving || Boolean(uploading)}
        className="primary-button"
      >
        <Save size={17}/>
        {saving ? "Saving..." : "Save Website Settings"}
      </button>

    </form>
  );
}
