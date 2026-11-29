import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  getConsent,
  setConsent,
  trackEvent,
  isPrivatePage
} from "./meta";

export default function TrackingProvider() {
  const location = useLocation();
  const [consent, updateConsent] = useState(getConsent);
  const [preferences, setPreferences] = useState(false);

  const privatePage =
    location.pathname.startsWith("/admin") ||
    new URLSearchParams(location.search).has("preview");

  useEffect(() => {
    const refresh = () => updateConsent(getConsent());

    window.addEventListener(
      "arisha-consent-changed", refresh
    );

    return () => window.removeEventListener(
      "arisha-consent-changed", refresh
    );
  }, []);

  useEffect(() => {
    if (consent !== "granted" || isPrivatePage()) return;

    trackEvent(
      "PageView",
      {},
      `page_${location.key}`,
      true
    );
  }, [location.key, consent]);

  function choose(value) {
    setConsent(value);
    updateConsent(value);
    setPreferences(false);
  }

  if (privatePage) return null;

  if (consent && !preferences) {
    return (
      <button
        onClick={() => setPreferences(true)}
        className="fixed bottom-24 left-3 z-40 bg-white border rounded-lg px-3 py-2 text-xs shadow-sm"
      >
        Cookie Settings
      </button>
    );
  }

  return (
    <section
      role="region"
      aria-label="Marketing consent"
      className="fixed bottom-4 left-4 right-4 md:left-auto md:max-w-md z-[70] bg-white border border-gray-200 shadow-xl rounded-2xl p-5"
    >
      <h3 className="font-bold mb-2">
        Privacy Preferences
      </h3>

      <p className="text-sm text-gray-600 leading-relaxed">
        বিজ্ঞাপনের কার্যকারিতা পরিমাপের জন্য আমরা Meta
        Pixel ও Conversion API ব্যবহার করতে পারি।
        আপনি চাইলে এই ট্র্যাকিং প্রত্যাখ্যান করতে পারবেন।
      </p>

      <div className="grid grid-cols-2 gap-3 mt-4">
        <button
          onClick={() => choose("denied")}
          className="outline-button text-sm"
        >
          Decline
        </button>

        <button
          onClick={() => choose("granted")}
          className="primary-button text-sm"
        >
          Accept
        </button>
      </div>
    </section>
  );
}
