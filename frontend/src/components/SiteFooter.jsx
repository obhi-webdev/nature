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
    <footer className="arisha-v2-footer">
      <div className="site-container">
        <div className="arisha-v2-footer-top">
          <div className="arisha-v2-footer-brand">
            <div className="arisha-v2-footer-logo">
              <SiteBrand />
            </div>

            <p className="arisha-v2-footer-description">
              প্রকৃতির ছোঁয়ায় যত্নে বাছাই করা পণ্য।
              আপনার প্রতিদিনের প্রয়োজনের জন্য
              সহজ ও সুন্দর অনলাইন শপিং অভিজ্ঞতা।
            </p>

            <div className="arisha-v2-socials">
              {s.facebookUrl && (
                <a
                  href={s.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                >
                  <Facebook size={20}/>
                </a>
              )}

              {s.instagramUrl && (
                <a
                  href={s.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                >
                  <Instagram size={20}/>
                </a>
              )}

              {wa && (
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                >
                  <MessageCircle size={20}/>
                </a>
              )}
            </div>
          </div>

          <div className="arisha-v2-footer-column">
            <span className="arisha-v2-footer-eyebrow">
              EXPLORE
            </span>
            <h3>Quick Links</h3>

            <a href="/#product">আমাদের প্রোডাক্ট</a>
            <a href="/#gallery">প্রোডাক্ট গ্যালারি</a>
            <a href="/#benefits">বিস্তারিত ও বৈশিষ্ট্য</a>
          </div>

          <div className="arisha-v2-footer-column">
            <span className="arisha-v2-footer-eyebrow">
              GET IN TOUCH
            </span>
            <h3>Contact Us</h3>

            {s.phone && (
              <a href={`tel:${s.phone}`}>
                <Phone size={17}/>
                <span>{s.phone}</span>
              </a>
            )}

            {s.email && (
              <a href={`mailto:${s.email}`}>
                <Mail size={17}/>
                <span>{s.email}</span>
              </a>
            )}

            {s.address && (
              <div className="arisha-v2-address">
                <MapPin size={17}/>
                <span>{s.address}</span>
              </div>
            )}

            {!s.phone && !s.email && !s.address && (
              <p>অনলাইনে আমাদের সঙ্গে থাকুন।</p>
            )}
          </div>
        </div>

        <div className="arisha-v2-footer-bottom">
          <p>
            {s.copyright ||
              `© ${new Date().getFullYear()} ${s.brandName}. All rights reserved.`}
          </p>

          <button
            type="button"
            onClick={() => window.dispatchEvent(
              new Event("arisha-open-privacy")
            )}
          >
            Privacy Settings
          </button>
        </div>
      </div>
    </footer>
  );
}
