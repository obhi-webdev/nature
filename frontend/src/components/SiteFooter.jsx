import { Phone, Mail, MapPin, MessageCircle } from "lucide-react";

import SiteBrand from "./SiteBrand";
import { useSettings } from "../context/SettingsContext";


function Facebook({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M14 8h3V4h-3c-3.3 0-5 2-5 5v2H6v4h3v9h4v-9h3l1-4h-4V9c0-.7.3-1 1-1Z"/>
    </svg>
  );
}

function Instagram({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5"/>
      <circle cx="12" cy="12" r="4"/>
      <circle cx="17.5" cy="6.5" r="1"
        fill="currentColor" stroke="none"/>
    </svg>
  );
}

export default function SiteFooter() {
  const s = useSettings();

  const digits = s.whatsapp.replace(/\D/g, "");
  const wa = /^01\d{9}$/.test(digits)
    ? "88" + digits
    : digits;

  return (
    <footer className="bg-[#172e20] text-white py-12">
      <div className="site-container">

        <div className="grid md:grid-cols-2 gap-8">

          <div>
            <div className="flex items-center gap-3 font-bold text-xl">
              <SiteBrand/>
            </div>

            <div className="flex gap-4 mt-6">

              {s.facebookUrl && (
                <a href={s.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook">
                  <Facebook size={22}/>
                </a>
              )}

              {s.instagramUrl && (
                <a href={s.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram">
                  <Instagram size={22}/>
                </a>
              )}

              {wa && (
                <a href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp">
                  <MessageCircle size={22}/>
                </a>
              )}

            </div>
          </div>

          <div className="space-y-4 text-sm text-white/75">

            {s.phone && (
              <a href={`tel:${s.phone}`}
                className="flex gap-3 items-center">
                <Phone size={17}/>
                {s.phone}
              </a>
            )}

            {s.email && (
              <a href={`mailto:${s.email}`}
                className="flex gap-3 items-center">
                <Mail size={17}/>
                {s.email}
              </a>
            )}

            {s.address && (
              <p className="flex gap-3 items-start">
                <MapPin size={17} className="shrink-0"/>
                {s.address}
              </p>
            )}

          </div>

        </div>

        <div className="border-t border-white/10 mt-8 pt-6 text-sm text-white/50">
          {s.copyright ||
            `© ${new Date().getFullYear()} ${s.brandName}. All rights reserved.`}

          <button
            type="button"
            className="ml-4 text-white/50 hover:text-white underline"
            onClick={() =>
              window.dispatchEvent(
                new Event("arisha-open-privacy")
              )
            }
          >
            Privacy
          </button>

        </div>

      </div>
    </footer>
  );
}
