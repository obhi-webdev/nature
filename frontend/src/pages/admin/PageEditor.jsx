import { useEffect, useState } from "react";
import {
  Save, Plus, Trash2, UploadCloud,
  ArrowUp, ArrowDown, LoaderCircle
} from "lucide-react";

import api from "../../api/client";

const emptyItem = () => ({
  title: "",
  text: "",
  image: "",
});

const emptySection = type => ({
  type,
  title: "",
  description: "",
  image: "",
  enabled: true,
  items: [],
});

const inputClass =
  "w-full mt-2 border border-gray-200 rounded-xl p-3 text-sm";

const cardClass =
  "bg-white border border-gray-200 rounded-2xl p-5 md:p-7";

export default function PageEditor() {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("content");

  useEffect(() => {
    api.get("/landing/admin")
      .then(({ data }) => setContent(data.content))
      .catch(() => setError("Unable to load page content"))
      .finally(() => setLoading(false));
  }, []);

  const update = (key, value) => {
    setContent(old => ({ ...old, [key]: value }));
  };

  function updateSection(index, key, value) {
    setContent(old => ({
      ...old,
      sections: old.sections.map((section, i) =>
        i === index ? { ...section, [key]: value } : section
      ),
    }));
  }

  function updateItem(index, itemIndex, key, value) {
    setContent(old => ({
      ...old,
      sections: old.sections.map((section, i) =>
        i !== index ? section : {
          ...section,
          items: section.items.map((item, j) =>
            j === itemIndex ? { ...item, [key]: value } : item
          ),
        }
      ),
    }));
  }

  function moveSection(index, direction) {
    setContent(old => {
      const sections = [...old.sections];
      const target = index + direction;

      if (target < 0 || target >= sections.length) return old;

      [sections[index], sections[target]] =
        [sections[target], sections[index]];

      return { ...old, sections };
    });
  }

  async function upload(file, category, apply) {
    if (!file || uploading || saving) return;

    if (file.size > 4 * 1024 * 1024) {
      setError("Maximum image size is 4 MB");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const form = new FormData();
      form.append("image", file);
      form.append("category", category);

      const { data } = await api.post(
        "/media/upload", form, { timeout: 60000 }
      );

      apply(data.media.url);
      setMessage("Image uploaded. Save to apply changes.");

    } catch (err) {
      setError(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (saving || uploading) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const { data } = await api.put(
        "/landing/admin", content
      );

      setContent(data.content);
      setMessage("Landing page content saved successfully");

    } catch (err) {
      const issues = err.response?.data?.errors;

      setError(
        issues?.length
          ? issues.map(x => `${x.field}: ${x.message}`).join(" | ")
          : err.response?.data?.message || "Save failed"
      );
    } finally {
      setSaving(false);
    }
  }

  function imageField(url, category, apply) {
    return (
      <div className="space-y-3 mt-4">
        {url && (
          <div className="relative">
            <img
              src={url}
              alt="Uploaded content"
              className="max-h-52 w-full object-contain rounded-xl bg-gray-50"
            />
            <button
              type="button"
              onClick={() => apply("")}
              className="absolute right-2 top-2 p-2 bg-white rounded-lg text-red-600"
              aria-label="Remove image"
            >
              <Trash2 size={17}/>
            </button>
          </div>
        )}

        <label className="flex items-center justify-center gap-3 border-2 border-dashed rounded-xl p-5 cursor-pointer text-green-800">
          <UploadCloud size={20}/>
          {uploading ? "Uploading..." : "Upload Image"}

          <input
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploading || saving}
            onChange={e => {
              upload(e.target.files?.[0], category, apply);
              e.target.value = "";
            }}
          />
        </label>
      </div>
    );
  }

  if (loading) return (
    <div className="py-20 grid place-items-center">
      <LoaderCircle className="animate-spin"/>
    </div>
  );

  if (!content) return <p role="alert">{error}</p>;

  return (
    <div className="space-y-6">

      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Landing Page Editor</h2>
          <p className="text-sm text-gray-500 mt-2">
            Manage website sections and content.
          </p>
        </div>

        <button
          disabled={saving || uploading}
          onClick={save}
          className="primary-button"
        >
          <Save size={18}/>
          {saving ? "Saving..." : "Save Page"}
        </button>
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

      <fieldset disabled={saving || uploading} className="space-y-6">

        <section className={cardClass}>
          <h3 className="font-bold text-lg mb-5">Hero Section</h3>

          <label className="block text-sm mb-4">
            Hero Heading
            <input
              className={inputClass}
              value={content.heroHeading}
              maxLength={200}
              placeholder="Leave blank to use product name"
              onChange={e => update("heroHeading", e.target.value)}
            />
          </label>

          <label className="block text-sm">
            Hero Subheading
            <textarea
              rows={4}
              className={inputClass}
              value={content.heroSubheading}
              maxLength={2000}
              onChange={e => update("heroSubheading", e.target.value)}
            />
          </label>

          <p className="text-sm mt-5">Hero Banner</p>

          {imageField(
            content.heroImage,
            "banner",
            url => update("heroImage", url)
          )}
        </section>

        <section className={cardClass}>
          <h3 className="font-bold text-lg mb-5">Section Settings</h3>

          {[
            ["Gallery", "galleryHeading", "showGallery"],
            ["Benefits", "benefitsHeading", "showBenefits"],
          ].map(([label, heading, visible]) => (
            <div key={heading} className="border rounded-xl p-4 mb-4">
              <label className="flex justify-between items-center">
                <strong>{label} Section</strong>
                <input
                  type="checkbox"
                  checked={content[visible]}
                  onChange={e => update(visible, e.target.checked)}
                />
              </label>

              <input
                className={inputClass}
                value={content[heading]}
                maxLength={200}
                aria-label={`${label} heading`}
                onChange={e => update(heading, e.target.value)}
              />
            </div>
          ))}
        </section>


        {/* ARISHA_BENEFITS_MEDIA_V3 */}
        <section className={cardClass}>
          <div className="mb-5">
            <h3 className="text-xl font-bold text-[#183b2b]">
              Product Details Media
            </h3>
            <p className="text-sm text-gray-500 mt-2">
              Display an image or video alongside
              the Product Details description.
            </p>
          </div>

          <label className="block text-sm font-medium">
            Media Type
            <select
              className={inputClass}
              value={content.benefitsMediaType || "none"}
              onChange={e =>
                update("benefitsMediaType", e.target.value)
              }
            >
              <option value="none">No Media</option>
              <option value="image">Image</option>
              <option value="video">Video URL</option>
            </select>
          </label>

          {content.benefitsMediaType === "image" && (
            <div className="mt-5">
              <p className="font-semibold text-sm">
                Upload Product Details Image
              </p>

              {imageField(
                content.benefitsMediaImage || "",
                "banner",
                url => update("benefitsMediaImage", url)
              )}

              <p className="text-xs text-gray-500 mt-3">
                Recommended 1200 × 1400 pixels.
                JPG, PNG or WebP. Maximum 4 MB.
              </p>
            </div>
          )}

          {content.benefitsMediaType === "video" && (
            <div className="mt-5 space-y-4">
              <label className="block text-sm font-medium">
                Video URL
                <input
                  type="url"
                  className={inputClass}
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={content.benefitsMediaVideoUrl || ""}
                  onChange={e => update(
                    "benefitsMediaVideoUrl",
                    e.target.value
                  )}
                />
              </label>

              <p className="text-xs text-gray-500">
                Supports YouTube, HTTPS MP4 and WebM.
                Video playback requires the visitor
                to press Play.
              </p>

              {content.benefitsMediaVideoUrl && (
                <p className="text-sm text-green-800">
                  Video URL entered. Save and preview
                  on the storefront.
                </p>
              )}
            </div>
          )}

          <p className="mt-5 text-xs text-gray-500">
            Click Save Page to publish this media.
            Existing Product Description stays unchanged.
          </p>
        </section>

        {content.sections.map((section, index) => (
          <section key={index} className={cardClass}>

            <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
              <h3 className="font-bold capitalize">
                {index + 1}. {section.type} Section
              </h3>

              <div className="flex items-center gap-3">

                <button
                  type="button"
                  aria-label="Move section up"
                  disabled={index === 0}
                  onClick={() => moveSection(index, -1)}
                >
                  <ArrowUp size={18}/>
                </button>

                <button
                  type="button"
                  aria-label="Move section down"
                  disabled={index === content.sections.length - 1}
                  onClick={() => moveSection(index, 1)}
                >
                  <ArrowDown size={18}/>
                </button>

                <button
                  type="button"
                  aria-label="Remove section"
                  className="text-red-600"
                  onClick={() => {
                    if (window.confirm("Remove this section?")) {
                      update("sections",
                        content.sections.filter((_, i) => i !== index)
                      );
                    }
                  }}
                >
                  <Trash2 size={18}/>
                </button>

                <label className="flex gap-2 items-center text-sm">
                  <input
                    type="checkbox"
                    checked={section.enabled}
                    onChange={e =>
                      updateSection(index, "enabled", e.target.checked)
                    }
                  />
                  Visible
                </label>
              </div>
            </div>

            <input
              className={inputClass}
              value={section.title}
              maxLength={200}
              placeholder="Section Heading"
              onChange={e =>
                updateSection(index, "title", e.target.value)
              }
            />

            <textarea
              className={inputClass}
              value={section.description}
              maxLength={5000}
              rows={4}
              placeholder="Section Description"
              onChange={e =>
                updateSection(index, "description", e.target.value)
              }
            />

            {imageField(section.image, "general",
              url => updateSection(index, "image", url)
            )}

            {section.items.map((item, j) => (
              <div key={j} className="bg-gray-50 rounded-xl p-4 mt-5">

                <div className="flex justify-between">
                  <span className="text-sm font-semibold">
                    Item {j + 1}
                  </span>

                  <button
                    type="button"
                    aria-label="Remove item"
                    className="text-red-600"
                    onClick={() => updateSection(
                      index,
                      "items",
                      section.items.filter((_, k) => k !== j)
                    )}
                  >
                    <Trash2 size={16}/>
                  </button>
                </div>

                <input
                  className={inputClass}
                  value={item.title}
                  maxLength={200}
                  placeholder={
                    section.type === "faq" ? "Question"
                    : section.type === "reviews" ? "Customer Name"
                    : "Item Title"
                  }
                  onChange={e =>
                    updateItem(index, j, "title", e.target.value)
                  }
                />

                <textarea
                  className={inputClass}
                  value={item.text}
                  rows={3}
                  maxLength={5000}
                  placeholder={
                    section.type === "faq" ? "Answer"
                    : section.type === "reviews" ? "Customer Review"
                    : "Item Description"
                  }
                  onChange={e =>
                    updateItem(index, j, "text", e.target.value)
                  }
                />

                {section.type !== "faq" && imageField(
                  item.image,
                  section.type === "reviews" ? "review" : "general",
                  url => updateItem(index, j, "image", url)
                )}
              </div>
            ))}

            {section.type !== "cta" && (
              <button
                type="button"
                disabled={section.items.length >= 30}
                className="outline-button mt-5"
                onClick={() => updateSection(
                  index,
                  "items",
                  [...section.items, emptyItem()]
                )}
              >
                <Plus size={17}/> Add Item
              </button>
            )}

          </section>
        ))}

        <section className={cardClass}>
          <h3 className="font-bold mb-4">Add New Section</h3>

          <div className="flex flex-wrap gap-3">

            <select
              value={type}
              onChange={e => setType(e.target.value)}
              className="border rounded-xl p-3 flex-1"
            >
              <option value="content">Custom Content</option>
              <option value="reviews">Customer Reviews</option>
              <option value="faq">FAQ</option>
              <option value="cta">Call to Action</option>
            </select>

            <button
              type="button"
              disabled={content.sections.length >= 20}
              className="primary-button"
              onClick={() => update(
                "sections",
                [...content.sections, emptySection(type)]
              )}
            >
              <Plus size={18}/> Add Section
            </button>

          </div>
        </section>
      </fieldset>

      <button
        disabled={saving || uploading}
        onClick={save}
        className="primary-button"
      >
        <Save size={18}/> Save Landing Page
      </button>

    </div>
  );
}
