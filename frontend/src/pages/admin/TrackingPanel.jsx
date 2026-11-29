import { useEffect, useState } from "react";
import {
  Save, ShieldCheck, LoaderCircle
} from "lucide-react";

import api from "../../api/client";

export default function TrackingPanel() {
  const [settings, setSettings] = useState(null);
  const [token, setToken] = useState("");
  const [clearToken, setClearToken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    api.get("/tracking/admin")
      .then(({ data }) => setSettings(data.tracking))
      .catch(() => setError("Unable to load tracking settings"));
  }, []);

  function update(key, value) {
    setSettings(old => ({ ...old, [key]: value }));
  }

  async function save(e) {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const payload = {
        pixelId: settings.pixelId.trim(),
        pixelEnabled: settings.pixelEnabled,
        capiEnabled: settings.capiEnabled,
        testEventCode: settings.testEventCode,
        events: settings.events,
        clearToken,
        ...(token.trim()
          ? { accessToken: token.trim() }
          : {})
      };

      const { data } = await api.put(
        "/tracking/admin", payload
      );

      setSettings(data.tracking);
      setToken("");
      setClearToken(false);
      setMessage("Tracking settings saved successfully");

    } catch (err) {
      setError(
        err.response?.data?.message || "Save failed"
      );
    } finally {
      setSaving(false);
    }
  }

  if (!settings) return error
    ? <p role="alert">{error}</p>
    : <LoaderCircle className="animate-spin"/>;

  const inputClass =
    "w-full mt-2 border border-gray-200 rounded-xl p-3 text-sm";

  return (
    <form onSubmit={save} className="space-y-6 max-w-4xl">

      <header>
        <h2 className="text-2xl font-bold">
          Meta Pixel & Conversion API
        </h2>

        <p className="text-sm text-gray-500 mt-2">
          Manage your website tracking configuration.
        </p>
      </header>

      {error && (
        <p role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl">
          {error}
        </p>
      )}

      {message && (
        <p role="status" className="bg-green-50 text-green-800 p-4 rounded-xl">
          {message}
        </p>
      )}

      <fieldset disabled={saving} className="space-y-6">

        <section className="bg-white border rounded-2xl p-6 space-y-5">

          <h3 className="text-lg font-bold">
            Browser Pixel
          </h3>

          <label className="block text-sm font-medium">
            Meta Pixel ID
            <input
              inputMode="numeric"
              className={inputClass}
              value={settings.pixelId}
              onChange={e => update("pixelId", e.target.value)}
              placeholder="Enter Pixel ID"
            />
          </label>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.pixelEnabled}
              onChange={e =>
                update("pixelEnabled", e.target.checked)
              }
            />
            Enable Browser Pixel
          </label>

        </section>

        <section className="bg-white border rounded-2xl p-6 space-y-5">

          <h3 className="text-lg font-bold">
            Conversion API
          </h3>

          <label className="block text-sm font-medium">
            CAPI Access Token

            <input
              type="password"
              autoComplete="off"
              className={inputClass}
              value={token}
              onChange={e => {
                setToken(e.target.value);
                setClearToken(false);
              }}
              placeholder={
                settings.tokenConfigured
                  ? "Token stored securely"
                  : "Enter CAPI Access Token"
              }
            />
          </label>

          <p className="flex items-center gap-2 text-sm text-green-800">
            <ShieldCheck size={17}/>
            {settings.tokenConfigured
              ? "Encrypted token configured"
              : "No token configured"}
          </p>

          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={clearToken}
              onChange={e => {
                setClearToken(e.target.checked);
                if (e.target.checked) {
                  setToken("");
                  update("capiEnabled", false);
                }
              }}
            />
            Remove stored access token
          </label>

          <label className="block text-sm">
            Test Event Code
            <input
              className={inputClass}
              value={settings.testEventCode}
              onChange={e =>
                update("testEventCode", e.target.value)
              }
              placeholder="Optional"
            />
          </label>

          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.capiEnabled}
              onChange={e =>
                update("capiEnabled", e.target.checked)
              }
            />
            Enable Conversion API
          </label>

        </section>

        <section className="bg-white border rounded-2xl p-6">

          <h3 className="text-lg font-bold mb-5">
            Event Configuration
          </h3>

          <div className="space-y-3">
            {Object.entries(settings.events).map(([name, enabled]) => (
              <label key={name} className="flex justify-between items-center border rounded-xl p-4">

                <span>{name}</span>

                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={e =>
                    update("events", {
                      ...settings.events,
                      [name]: e.target.checked
                    })
                  }
                />

              </label>
            ))}
          </div>

        </section>

      </fieldset>

      <p className="text-sm text-gray-500">
        Browser events require visitor consent. Server CAPI currently supports Purchase events.
      </p>

      <button
        type="submit"
        disabled={saving}
        className="primary-button"
      >
        <Save size={18}/>
        {saving ? "Saving..." : "Save Tracking Settings"}
      </button>

    </form>
  );
}
