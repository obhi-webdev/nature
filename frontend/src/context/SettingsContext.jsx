import {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

import api from "../api/client";

const defaults = {
  brandName: "Arisha Natural",
  logo: "",
  favicon: "",
  phone: "",
  whatsapp: "",
  email: "",
  address: "",
  facebookUrl: "",
  instagramUrl: "",
  primaryColor: "#234D35",
  announcement: "",
  announcementEnabled: false,
  copyright: "",
  codEnabled: true
};

const SettingsContext = createContext(defaults);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(defaults);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const { data } = await api.get("/settings/public");

        if (active && data.settings) {
          setSettings({
            ...defaults,
            ...data.settings
          });
        }
      } catch {
        // Keep current settings if request fails.
      }
    }

    load();

    window.addEventListener(
      "arisha-settings-updated",
      load
    );

    window.addEventListener("focus", load);

    return () => {
      active = false;

      window.removeEventListener(
        "arisha-settings-updated",
        load
      );

      window.removeEventListener("focus", load);
    };
  }, []);

  useEffect(() => {
    document.title = settings.brandName;

    document.documentElement.style.setProperty(
      "--brand-primary",
      settings.primaryColor
    );

    let favicon = document.querySelector(
      'link[data-arisha-favicon]'
    );

    if (settings.favicon) {
      if (!favicon) {
        favicon = document.createElement("link");
        favicon.rel = "icon";
        favicon.dataset.arishaFavicon = "true";
        document.head.appendChild(favicon);
      }

      favicon.href = settings.favicon;

    } else if (favicon) {
      favicon.remove();
    }

    const theme = document.querySelector(
      'meta[name="theme-color"]'
    );

    if (theme) {
      theme.content = settings.primaryColor;
    }

  }, [settings]);

  return (
    <SettingsContext.Provider value={settings}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
