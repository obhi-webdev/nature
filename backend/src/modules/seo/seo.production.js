import express from "express";
import path from "node:path";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { getSEO } from "./seo.routes.js";
import { getSettings } from "../settings/settings.service.js";
import Product from "../products/product.model.js";

const router = express.Router();

const dist = fileURLToPath(
  new URL("../../../../frontend/dist/", import.meta.url)
);

const escapeHTML = value =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

async function loadMetadata() {
  const [seo, settings, product] = await Promise.all([
    getSEO(),
    getSettings(),
    Product.findOne({
      key: "main",
      isActive: true
    })
  ]);

  const indexable = Boolean(
    process.env.NODE_ENV === "production" &&
    seo.indexEnabled &&
    seo.canonicalUrl &&
    product
  );

  return {
    seo,
    settings,
    product,
    indexable
  };
}

router.get("/robots.txt", async (req, res) => {
  res.type("text/plain");
  res.set("Cache-Control", "no-cache");

  try {
    const { seo, indexable } = await loadMetadata();

    const lines = [
      "User-agent: *",
      "Allow: /",
      "Disallow: /api/"
    ];

    if (indexable) {
      const sitemap = new URL(
        "/sitemap.xml",
        seo.canonicalUrl
      ).href;

      lines.push("", `Sitemap: ${sitemap}`);
    }

    res.send(lines.join("\n") + "\n");

  } catch {
    res.status(503).send(
      "User-agent: *\nDisallow: /\n"
    );
  }
});

router.get("/sitemap.xml", async (req, res) => {
  res.type("application/xml");
  res.set("Cache-Control", "no-cache");

  try {
    const { seo, indexable } = await loadMetadata();

    const urls = indexable
      ? `<url><loc>${escapeHTML(seo.canonicalUrl)}</loc></url>`
      : "";

    res.send(
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls +
      '</urlset>'
    );

  } catch {
    res.status(503).send(
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<error>Sitemap temporarily unavailable</error>'
    );
  }
});

function buildMeta({
  seo,
  settings,
  product,
  indexable
}) {
  const title =
    seo.title ||
    product?.name ||
    settings.brandName;

  const description =
    seo.description ||
    product?.shortDescription ||
    "";

  const image =
    seo.ogImage ||
    product?.mainImage ||
    "";

  const tags = [
    `<title>${escapeHTML(title)}</title>`,

    `<meta name="description" content="${escapeHTML(description)}">`,

    `<meta name="robots" content="${indexable ? "index" : "noindex"},${seo.followEnabled ? "follow" : "nofollow"}">`,

    `<meta property="og:type" content="website">`,

    `<meta property="og:title" content="${escapeHTML(seo.ogTitle || title)}">`,

    `<meta property="og:description" content="${escapeHTML(seo.ogDescription || description)}">`,

    `<meta property="og:site_name" content="${escapeHTML(settings.brandName)}">`,

    `<meta name="twitter:card" content="summary_large_image">`,

    `<meta name="theme-color" content="${escapeHTML(settings.primaryColor)}">`
  ];

  if (image) {
    tags.push(
      `<meta property="og:image" content="${escapeHTML(image)}">`
    );
  }

  if (seo.canonicalUrl) {
    tags.push(
      `<link rel="canonical" href="${escapeHTML(seo.canonicalUrl)}">`,

      `<meta property="og:url" content="${escapeHTML(seo.canonicalUrl)}">`
    );
  }

  if (settings.favicon) {
    tags.push(
      `<link rel="icon" data-arisha-favicon="true" href="${escapeHTML(settings.favicon)}">`
    );
  }

  if (
    seo.structuredDataEnabled &&
    product &&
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

        availability: product.inStock
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock"
      }
    };

    const safeJSON = JSON.stringify(
      structuredData
    ).replaceAll("<", "\\u003c");

    tags.push(
      `<script id="arisha-product-schema" type="application/ld+json">${safeJSON}</script>`
    );
  }

  return tags.join("\n");
}

if (existsSync(path.join(dist, "index.html"))) {

  router.use(
    "/assets",
    express.static(path.join(dist, "assets"), {
      immutable: true,
      maxAge: "1y",
      index: false
    })
  );

  router.get([
    "/",
    "/checkout",
    "/order-success",
    "/admin",
    "/admin/dashboard"
  ], async (req, res, next) => {

    try {
      let html = await fs.readFile(
        path.join(dist, "index.html"),
        "utf8"
      );

      const isPublic =
        req.path === "/" &&
        !Object.hasOwn(req.query, "preview");

      let metadata =
        '<title>Arisha Natural</title>\n' +
        '<meta name="robots" content="noindex,nofollow">';

      let robotsHeader = "noindex, nofollow";

      if (isPublic) {
        try {
          const data = await loadMetadata();

          metadata = buildMeta(data);

          robotsHeader =
            `${data.indexable ? "index" : "noindex"}, ${data.seo.followEnabled ? "follow" : "nofollow"}`;

        } catch {
          // Fail closed: indexing remains disabled.
        }
      }

      html = html
        .replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, "")
        .replace(/<meta\b[^>]*name=["']robots["'][^>]*>/gi, "")
        .replace(/<link\b[^>]*rel=["']icon["'][^>]*>/gi, "")
        .replace(
          "</head>",
          () => metadata + "\n</head>"
        );

      res.set("X-Robots-Tag", robotsHeader);
      res.set("Cache-Control", "no-store");

      res.type("html").send(html);

    } catch (error) {
      next(error);
    }
  });
}

export default router;
