import api from "../api/client";

let config = null;
let initialized = false;
let loading = null;

const seenEvents = new Set();

export function getConsent() {
  try {
    return localStorage.getItem(
      "arisha_marketing_consent"
    ) || "granted";
  } catch {
    return "";
  }
}

export function setConsent(value) {
  if (!["granted", "denied"].includes(value)) return;

  localStorage.setItem(
    "arisha_marketing_consent", value
  );

  document.cookie =
    `arisha_marketing_consent=${value}; Path=/; SameSite=Lax; Max-Age=15552000` +
    (location.protocol === "https:" ? "; Secure" : "");

  if (window.fbq) {
    window.fbq(
      "consent",
      value === "granted" ? "grant" : "revoke"
    );
  }

  window.dispatchEvent(
    new Event("arisha-consent-changed")
  );
}

export function isPrivatePage() {
  return location.pathname.startsWith("/admin") ||
    new URLSearchParams(location.search).has("preview");
}

export async function initPixel() {
  if (getConsent() !== "granted" || isPrivatePage()) {
    return false;
  }

  if (loading) return loading;

  loading = (async () => {
    try {
      const { data } = await api.get("/tracking/public");

      config = data.tracking;

      if (
        getConsent() !== "granted" ||
        isPrivatePage() ||
        !config.pixelEnabled ||
        !/^\d{5,30}$/.test(config.pixelId)
      ) {
        return false;
      }

      if (!window.fbq) {
        const fbq = function (...args) {
          if (fbq.callMethod) {
            fbq.callMethod.apply(fbq, args);
          } else {
            fbq.queue.push(args);
          }
        };

        fbq.push = fbq;
        fbq.loaded = true;
        fbq.version = "2.0";
        fbq.queue = [];

        window.fbq = fbq;
        window._fbq = fbq;

        const script = document.createElement("script");
        script.async = true;
        script.src =
          "https://connect.facebook.net/en_US/fbevents.js";

        document.head.appendChild(script);
      }

      if (!initialized) {
        window.fbq("consent", "grant");
        window.fbq("init", config.pixelId);
        initialized = true;
      }

      return true;

    } catch {
      return false;
    }
  })();

  try {
    return await loading;
  } finally {
    loading = null;
  }
}

export async function trackEvent(
  name,
  parameters = {},
  eventId,
  once = false
) {
  if (
    isPrivatePage() ||
    getConsent() !== "granted"
  ) return false;

  const ready = await initPixel();

  if (
    !ready ||
    isPrivatePage() ||
    getConsent() !== "granted" ||
    !config?.events?.[name]
  ) return false;

  const id = eventId || crypto.randomUUID();
  const key = `${name}:${id}`;

  if (once && seenEvents.has(key)) return false;

  if (name === "Purchase") {
    try {
      if (sessionStorage.getItem(key)) return false;
      sessionStorage.setItem(key, "1");
    } catch {}
  }

  seenEvents.add(key);

  window.fbq(
    "track",
    name,
    parameters,
    { eventID: id }
  );

  return true;
}
