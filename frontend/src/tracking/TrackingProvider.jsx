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

  const [consent, updateConsent] =
    useState(getConsent);

  const [preferences, setPreferences] =
    useState(() => getConsent() === "");

  const privatePage =
    location.pathname.startsWith("/admin") ||
    new URLSearchParams(location.search).has("preview");

  useEffect(() => {

    const refresh = () =>
      updateConsent(getConsent());

    window.addEventListener(
      "arisha-consent-changed",
      refresh
    );

    return () => window.removeEventListener(
      "arisha-consent-changed",
      refresh
    );

  }, []);

  useEffect(() => {

    if (
      consent !== "granted" ||
      isPrivatePage()
    ) return;

    trackEvent(
      "PageView",
      {},
      `page_${location.key}`,
      true
    );

  }, [location.key, consent]);

  useEffect(() => {

    const open = () => setPreferences(true);

    window.addEventListener(
      "arisha-open-privacy", open
    );

    return () => window.removeEventListener(
      "arisha-open-privacy", open
    );

  }, []);

  function choose(value) {

    setConsent(value);
    updateConsent(value);
    setPreferences(false);
  }

  if (privatePage) return null;

  return (
    <>


      {preferences && (
        <section
          role="region"
          aria-label="Marketing consent"
          className="fixed bottom-28 left-3 right-3 md:right-auto md:max-w-sm z-[70] bg-white border border-gray-200 shadow-xl rounded-xl p-4"
        >

          <div className="flex justify-between items-center mb-3">

            <h3 className="font-semibold text-sm">
              Privacy Settings
            </h3>

            <button
              aria-label="Close privacy settings"
              onClick={() => setPreferences(false)}
            >
              ×
            </button>

          </div>

          <p className="text-xs text-gray-600 leading-relaxed">
            বিজ্ঞাপনের কার্যকারিতা পরিমাপের জন্য
            Meta Pixel ও Conversion API ব্যবহারের
            অনুমতি দিতে পারেন।
          </p>

          <div className="grid grid-cols-2 gap-2 mt-4">

            <button
              onClick={() => choose("denied")}
              className="outline-button text-xs"
            >
              Decline
            </button>

            <button
              onClick={() => choose("granted")}
              className="primary-button text-xs"
            >
              Accept
            </button>

          </div>

        </section>
      )}
    </>
  );
}
