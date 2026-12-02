import ProductSkeleton from "../components/ProductSkeleton";
import {
  optimizedImage,
  responsiveImageSet
} from "../utils/imageOptimizer";
import { trackEvent } from "../tracking/meta";
import DynamicSections from "../components/DynamicSections";
import api from "../api/client";
import SiteBrand from "../components/SiteBrand";
import SiteFooter from "../components/SiteFooter";
import BenefitsMedia from "../components/BenefitsMedia";
import { useSettings } from "../context/SettingsContext";
import { useCart } from "../context/CartContext";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import {
  Leaf,
  ShoppingBag,
  Check,
  Plus,
  Minus,
  ImageIcon,
  ArrowRight,
  ZoomIn,
  PackageCheck,
  LogOut,
  LoaderCircle,
} from "lucide-react";

import {
  getPublicProduct,
  getAdminProduct,
} from "../api/product";

import { logoutAdmin } from "../api/auth";

const money = (value) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

function ProductImage({ src, className = "", alt }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div className={`image-placeholder ${className}`}>
        <ImageIcon size={44} strokeWidth={1} />
        <span>Product Image</span>
      </div>
    );
  }

  return (
    <img
      src={optimizedImage(
        src,
        className === "hero-image" ? 800 :
        className.includes("object-cover") ? 200 : 1000
      )}
      srcSet={
        className === "hero-image" ||
        !className.includes("object-cover")
          ? responsiveImageSet(src)
          : undefined
      }
      sizes={
        className === "hero-image"
          ? "(max-width: 1023px) 92vw, 560px"
          : className.includes("object-cover")
            ? "100px"
            : "(max-width: 767px) 92vw, 1050px"
      }
      alt={alt}
      className={className}
      loading={
        className === "hero-image"
          ? "eager"
          : "lazy"
      }
      fetchPriority={
        className === "hero-image"
          ? "high"
          : "auto"
      }
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

export default function LandingPage() {
  const settings = useSettings();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const preview = params.get("preview") === "1";

  const [pageContent, setPageContent] = useState(null);
  const [contentLoading, setContentLoading] = useState(true);

  useEffect(() => {
    let active = true;

    setContentLoading(true);
    setPageContent(null);

    api.get(preview ? "/landing/admin" : "/landing/public")
      .then(({ data }) => {
        if (active) setPageContent(data.content);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setContentLoading(false);
      });

    return () => { active = false; };
  }, [preview]);



  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState("");
  const [zoom, setZoom] = useState(false);
  const {
    quantity: cartQuantity,
    addItem,
    replaceCart
  } = useCart();
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");
    setProduct(null);
    setMessage("");

    const load = preview
      ? getAdminProduct
      : getPublicProduct;

    load()
      .then(data => {
        if (cancelled) return;

        setProduct(data);
        setQuantity(data?.minQuantity || 1);
        setSelectedImage(data?.mainImage || "");
      })
      .catch(err => {
        if (cancelled) return;

        if (preview && err.response?.status === 401) {
          navigate("/admin", { replace: true });
          return;
        }

        if (err.response?.status === 404) {
          setError("unavailable");
        } else {
          setError("সার্ভারের সাথে সংযোগ করা যাচ্ছে না।");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [preview, navigate]);

  useEffect(() => {
    if (!zoom) return;

    function closeOnEscape(e) {
      if (e.key === "Escape") setZoom(false);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [zoom]);

  useEffect(() => {
    if (preview || !product?.isActive) return;

    function trackView() {
      trackEvent("ViewContent", {
        content_ids: [String(product._id)],
        content_type: "product",
        value: product.salePrice,
        currency: "BDT"
      }, `view_${product._id}_${performance.timeOrigin}`, true);
    }

    trackView();

    window.addEventListener(
      "arisha-consent-changed", trackView
    );

    return () => window.removeEventListener(
      "arisha-consent-changed", trackView
    );
  }, [product, preview]);

  async function handleLogout() {
    try {
      await logoutAdmin();
      navigate("/");
    } catch {
      setMessage("Logout failed. Please try again.");
    }
  }

  const images = product
    ? [...new Set([
        product.mainImage,
        ...(product.gallery || [])
      ].filter(Boolean))]
    : [];

  const maxQuantity = product
    ? Math.min(
        product.maxQuantity || 10,
        product.trackStock
          ? product.stock
          : product.maxQuantity || 10
      )
    : 1;

  const canSelect = Boolean(
    settings.codEnabled && product?.isActive &&
    maxQuantity >= (product.minQuantity || 1)
  );

  function addToCart() {
    if (!canSelect || preview) return;

    const added = Math.max(
      0, Math.min(quantity, maxQuantity - cartQuantity)
    );

    addItem(quantity, maxQuantity);

    if (added > 0) {
      trackEvent("AddToCart", {
        content_ids: [String(product._id)],
        content_type: "product",
        value: product.salePrice * added,
        currency: "BDT",
        num_items: added
      });
    }

    setMessage("প্রোডাক্ট কার্টে যোগ হয়েছে।");
  }

  function buyNow() {
    if (!canSelect || preview) return;
    replaceCart(quantity);
    navigate("/checkout");
  }

  return (
    <div className="arisha-premium-v2 min-h-screen bg-white">

      {preview && (
        <div className="bg-[#172e20] text-white text-sm py-3">
          <div className="site-container flex justify-between items-center gap-3">
            <span>Private Admin Preview</span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2"
            >
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>
      )}

      {settings.announcementEnabled &&
        settings.announcement && (
          <div className="brand-announcement">
            {settings.announcement}
          </div>
        )}

        <header className="arisha-v2-header sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-green-950/5">
        <div className="site-container h-[76px] flex items-center justify-between gap-4">

          <Link to={preview ? "/?preview=1" : "/"} className="brand-logo">
            <SiteBrand />
          </Link>

          {product && (
            <nav className="hidden md:flex items-center gap-8 text-sm text-gray-600">
              <a href="#product">প্রোডাক্ট</a>
              {pageContent?.showGallery !== false && <a href="#gallery">গ্যালারি</a>}
              {pageContent?.showBenefits !== false && <a href="#benefits">বৈশিষ্ট্য</a>}
            </nav>
          )}

          <button
            className="cart-button"
            onClick={() => navigate("/checkout")}
            disabled={preview}
          >
            <ShoppingBag size={17} />
            Cart
            {cartQuantity > 0 && (
              <span className="cart-count">
                {cartQuantity}
              </span>
            )}
          </button>
        </div>
      </header>

      {message && (
        <div role="status" className="bg-green-50 text-green-900 text-center p-3 text-sm">
          {message}
          <button
            className="ml-4 underline"
            onClick={() => setMessage("")}
          >
            বন্ধ করুন
          </button>
        </div>
      )}

      {loading || contentLoading ? (
        <ProductSkeleton />
      ) : error || !product ? (
        <main className="min-h-[65vh] flex flex-col items-center justify-center p-6 text-center bg-[#f6f7f1]">
          <Leaf size={52} className="text-[#234d35] mb-6" />

          <h1 className="text-3xl md:text-5xl font-bold">
            {settings.brandName}
          </h1>

          <p className="text-gray-600 mt-4">
            {error === "unavailable" || !error
              ? "আমাদের প্রোডাক্ট শীঘ্রই আসছে।"
              : error}
          </p>
        </main>
      ) : (
        <main>
          <section id="product" className="hero-section arisha-v2-hero">
            <div className="site-container grid lg:grid-cols-2 gap-8 lg:gap-12 items-start">

              <div className="hero-image-frame arisha-v2-image-frame">
                <ProductImage
                  src={pageContent?.heroImage || product.mainImage}
                  alt={product.name}
                  className="hero-image"
                />
              </div>

              <div className="arisha-v2-product-info space-y-6">

                <div className="brand-tag">
                  <Leaf size={15} />
                  {settings.brandName}
                </div>

                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-[1.2] tracking-tight">
                  {pageContent?.heroHeading || product.name}
                </h1>

                {(pageContent?.heroSubheading || product.shortDescription) && (
                  <p className="text-gray-600 text-lg leading-relaxed whitespace-pre-line">
                    {pageContent?.heroSubheading || product.shortDescription}
                  </p>
                )}

                <div className="flex items-center gap-4 flex-wrap">

                  <span className="text-4xl md:text-5xl text-[#234d35] font-bold">
                    {money(product.salePrice)}
                  </span>

                  {product.regularPrice > product.salePrice && (
                    <>
                      <del className="text-gray-400 text-lg">
                        {money(product.regularPrice)}
                      </del>

                      <span className="discount-tag">
                        SAVE {money(
                          product.regularPrice -
                          product.salePrice
                        )}
                      </span>
                    </>
                  )}
                </div>

                {!product.isActive && (
                  <p className="text-amber-700 text-sm">
                    Draft Product · Not Published
                  </p>
                )}

                {product.isActive && product.trackStock && (
                  <p className="text-green-800 text-sm">
                    {product.stock > 0
                      ? `স্টকে রয়েছে ${product.stock}টি`
                      : "বর্তমানে স্টকে নেই"}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(product.features || []).slice(0, 4).map((feature, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-gray-700">
                      <span className="check-icon">
                        <Check size={14} />
                      </span>
                      {feature}
                    </div>
                  ))}
                </div>

                <div className="flex gap-3">

                  <div className="quantity-selector">
                    <button
                      aria-label="Decrease quantity"
                      disabled={quantity <= product.minQuantity}
                      onClick={() => setQuantity(q =>
                        Math.max(product.minQuantity, q - 1)
                      )}
                    >
                      <Minus size={17} />
                    </button>

                    <span>{quantity}</span>

                    <button
                      aria-label="Increase quantity"
                      disabled={quantity >= maxQuantity}
                      onClick={() => setQuantity(q =>
                        Math.min(maxQuantity, q + 1)
                      )}
                    >
                      <Plus size={17} />
                    </button>
                  </div>

                  <button
                    disabled={!canSelect || preview}
                    onClick={addToCart}
                    className="outline-button flex-1"
                  >
                    <ShoppingBag size={18} />
                    Add to Cart
                  </button>
                </div>

                <button
                  disabled={!canSelect || preview}
                  onClick={buyNow}
                  className="primary-button w-full"
                >
                  {product.buttonText || "এখনই অর্ডার করুন"}
                  <ArrowRight size={18} />
                </button>

                <p className="text-xs text-gray-500">
                  {preview
                    ? "Private Preview"
                    : "Cash on Delivery-তে অর্ডার করতে পারবেন।"}
                </p>

              </div>
            </div>
          </section>

          {pageContent?.showGallery !== false && (
<section id="gallery" className="site-container section-spacing">

            <div className="section-heading">
              <span>PRODUCT GALLERY</span>
              <h2>{pageContent?.galleryHeading || "প্রোডাক্টটি কাছ থেকে দেখুন"}</h2>
            </div>

            <div className="grid md:grid-cols-[96px_1fr] gap-5">

              <div className="flex md:flex-col gap-3 overflow-auto">
                {images.map((image, i) => (
                  <button
                    key={image}
                    onClick={() => setSelectedImage(image)}
                    aria-label={`Product photo ${i + 1}`}
                    className={`thumbnail ${
                      selectedImage === image ? "selected" : ""
                    }`}
                  >
                    <ProductImage
                      src={image}
                      alt={`Product photo ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>

              <div className="gallery-frame relative">
                <ProductImage
                  src={selectedImage}
                  alt={product.name}
                  className="gallery-main-image w-full object-contain rounded-2xl"
                />

                {selectedImage && (
                  <button
                    onClick={() => setZoom(true)}
                    aria-label="Enlarge product photo"
                    className="absolute top-4 right-4 bg-white p-3 rounded-full shadow"
                  >
                    <ZoomIn size={20} />
                  </button>
                )}
              </div>

            </div>
          </section>
)}

          {pageContent?.showBenefits !== false && (
<section id="benefits" className="arisha-v2-benefits bg-[#f4f6ef] section-spacing">

            <div className="site-container grid lg:grid-cols-2 gap-8 lg:gap-12 items-start arisha-v3-benefits-grid">

              {/* ARISHA_BENEFITS_MEDIA_V3 */}
              {(
                pageContent?.benefitsMediaType === "image" &&
                pageContent?.benefitsMediaImage
              ) || (
                pageContent?.benefitsMediaType === "video" &&
                pageContent?.benefitsMediaVideoUrl
              ) ? (
                <BenefitsMedia
                  type={pageContent.benefitsMediaType}
                  image={pageContent.benefitsMediaImage}
                  videoUrl={pageContent.benefitsMediaVideoUrl}
                  title={product.name}
                />
              ) : null}

              <div className="arisha-v4-details-copy">
                <div className="brand-tag mb-5">
                  <Leaf size={15} />
                  Product Details
                </div>

                <h2 className="text-3xl md:text-5xl font-bold leading-tight">
                  {pageContent?.benefitsHeading || "প্রোডাক্টের বিস্তারিত ও বিশেষত্ব"}
                </h2>

                <div className="arisha-v2-description arisha-v5-description mt-7">
                  {(() => {
                    const paragraphs = String(product.description || "")
                      .split(/\n+/)
                      .map(text => text.trim())
                      .filter(Boolean);

                    return (
                      <>
                        {paragraphs.slice(0, 2).map((text, index) => (
                          <p key={index}>{text}</p>
                        ))}

                        {paragraphs.length > 2 && (
                          <details className="arisha-v5-more">
                            <summary>সম্পূর্ণ বিস্তারিত পড়ুন</summary>
                            <div className="arisha-v5-more-content">
                              {paragraphs.slice(2).map((text, index) => (
                                <p key={index + 2}>{text}</p>
                              ))}
                            </div>
                          </details>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className={`arisha-v4-benefit-list grid sm:grid-cols-2 gap-4 ${
                (
                  pageContent?.benefitsMediaType === "image" &&
                  pageContent?.benefitsMediaImage
                ) || (
                  pageContent?.benefitsMediaType === "video" &&
                  pageContent?.benefitsMediaVideoUrl
                ) ? "lg:col-span-2" : ""
              }`}>
                {(product.benefits || []).map((benefit, i) => (
                  <div key={i} className="benefit-card">
                    <span className="benefit-icon">
                      <PackageCheck size={23} />
                    </span>
                    <p className="font-medium leading-relaxed">
                      {benefit}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
)}

          <DynamicSections
            sections={pageContent?.sections || []}
            canOrder={canSelect && !preview}
            onOrder={buyNow}
            buttonText={product.buttonText}
          />
        </main>
      )}

      <SiteFooter />

      {product && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t p-3 flex items-center gap-4">
          <div>
            <p className="text-xs text-gray-500">Product Price</p>
            <strong className="text-xl text-[#234d35]">
              {money(product.salePrice * quantity)}
            </strong>
          </div>
          <button
            disabled={!canSelect || preview}
            onClick={buyNow}
            className="primary-button flex-1"
          >
            {product.buttonText}
          </button>
        </div>
      )}

      {zoom && selectedImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Product image preview"
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
          onClick={() => setZoom(false)}
        >
          <button
            className="absolute right-5 top-5 text-white text-3xl"
            aria-label="Close image preview"
          >
            ×
          </button>
          <img
            src={selectedImage}
            alt={product?.name}
            className="max-w-full max-h-[85vh] object-contain"
          />
        </div>
      )}

    </div>
  );
}
