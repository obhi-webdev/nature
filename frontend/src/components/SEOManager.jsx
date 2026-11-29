import { getPublicProduct } from "../api/product";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import api from "../api/client";
import { useSettings } from "../context/SettingsContext";

function setMeta(attribute, key, content) {
  let element = document.querySelector(
    `meta[${attribute}="${key}"]`
  );

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }

  element.setAttribute("content", content || "");
}

function clearSEO() {
  document.querySelector(
    'link[rel="canonical"]'
  )?.remove();

  document.querySelector(
    "#arisha-product-schema"
  )?.remove();

  for (const key of [
    "og:title",
    "og:description",
    "og:image",
    "og:url",
    "og:type"
  ]) {
    document.querySelector(
      `meta[property="${key}"]`
    )?.remove();
  }

  setMeta("name", "description", "");
  setMeta("name", "keywords", "");
}

export default function SEOManager() {
  const location = useLocation();
  const settings = useSettings();

  useEffect(() => {
    let active = true;
    let revision = 0;

    async function applySEO() {
      const current = ++revision;

      clearSEO();

      document.title = settings.brandName;

      setMeta("name", "robots", "noindex,nofollow");

      const publicHome =
        location.pathname === "/" &&
        !new URLSearchParams(location.search).has("preview");

      if (!publicHome) return;

      try {
        const [seoResult, productResult] =
          await Promise.all([
            api.get("/seo/public"),
            getPublicProduct().catch(() => null)
          ]);

        if (!active || current !== revision) return;

        const seo = seoResult.data.seo;
        const product = productResult;

        const title =
          seo.title ||
          product?.name ||
          settings.brandName;

        const description =
          seo.description ||
          product?.shortDescription ||
          "";

        document.title = title;

        setMeta("name", "description", description);
        setMeta("name", "keywords", seo.keywords);

        const canIndex =
          seo.indexEnabled &&
          product?.isActive &&
          Boolean(seo.canonicalUrl);

        setMeta(
          "name",
          "robots",
          `${canIndex ? "index" : "noindex"},${seo.followEnabled ? "follow" : "nofollow"}`
        );

        setMeta(
          "property",
          "og:title",
          seo.ogTitle || title
        );

        setMeta(
          "property",
          "og:description",
          seo.ogDescription || description
        );

        setMeta("property", "og:type", "website");

        const ogImage =
          seo.ogImage || product?.mainImage;

        if (ogImage) {
          setMeta("property", "og:image", ogImage);
        }

        if (seo.canonicalUrl) {
          setMeta(
            "property",
            "og:url",
            seo.canonicalUrl
          );

          const canonical =
            document.createElement("link");

          canonical.rel = "canonical";
          canonical.href = seo.canonicalUrl;

          document.head.appendChild(canonical);
        }

        if (
          seo.structuredDataEnabled &&
          product?.isActive &&
          seo.canonicalUrl
        ) {
          const structuredData = {
            "@context": "https://schema.org",
            "@type": "Product",

            name: product.name,

            description:
              product.description ||
              product.shortDescription,

            image: [
              product.mainImage,
              ...(product.gallery || [])
            ].filter(Boolean),

            sku: product.sku,

            brand: {
              "@type": "Brand",
              name: settings.brandName
            },

            offers: {
              "@type": "Offer",
              url: seo.canonicalUrl,
              price: product.salePrice,
              priceCurrency: "BDT",

              availability:
                product.inStock
                ? "https://schema.org/InStock"
                : "https://schema.org/OutOfStock"
            }
          };

          const script =
            document.createElement("script");

          script.id = "arisha-product-schema";
          script.type = "application/ld+json";

          script.textContent =
            JSON.stringify(structuredData);

          document.head.appendChild(script);
        }

      } catch {
        if (active && current === revision) {
          setMeta(
            "name",
            "robots",
            "noindex,nofollow"
          );
        }
      }
    }

    applySEO();

    window.addEventListener(
      "arisha-seo-updated",
      applySEO
    );

    window.addEventListener(
      "focus",
      applySEO
    );

    return () => {
      active = false;

      window.removeEventListener(
        "arisha-seo-updated",
        applySEO
      );

      window.removeEventListener(
        "focus",
        applySEO
      );
    };

  }, [
    location.pathname,
    location.search,
    settings.brandName
  ]);

  return null;
}
