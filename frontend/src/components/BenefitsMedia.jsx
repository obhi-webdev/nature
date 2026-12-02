import { ImageIcon, PlayCircle } from "lucide-react";

// ARISHA_BENEFITS_MEDIA_V3

function youtubeEmbed(value) {
  try {
    const url = new URL(value);

    if (url.protocol !== "https:") return null;

    const host = url.hostname.toLowerCase();

    const hosts = [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "youtu.be",
      "youtube-nocookie.com",
      "www.youtube-nocookie.com"
    ];

    if (!hosts.includes(host)) return null;

    const parts = url.pathname.split("/").filter(Boolean);

    const id = host === "youtu.be"
      ? parts[0]
      : url.searchParams.get("v") ||
        (["embed", "shorts", "live"].includes(parts[0])
          ? parts[1]
          : "");

    if (!/^[A-Za-z0-9_-]{11}$/.test(id || "")) {
      return null;
    }

    return "https://www.youtube-nocookie.com/embed/" + id;
  } catch {
    return null;
  }
}

function directVideo(value) {
  try {
    const url = new URL(value);

    return url.protocol === "https:" &&
      /\.(mp4|webm)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export default function BenefitsMedia({
  type,
  image,
  videoUrl,
  title
}) {
  if (type === "image" && image) {
    let valid = false;

    try {
      valid = new URL(image).protocol === "https:";
    } catch {
      valid = false;
    }

    if (!valid) return null;

    return (
      <figure className="arisha-v3-media-frame">
        <img
          src={image}
          alt={title || "Product details"}
          loading="lazy"
          decoding="async"
          className="arisha-v3-media-image"
        />
        <figcaption className="arisha-v3-media-caption">
          <ImageIcon size={16}/>
          Product Details
        </figcaption>
      </figure>
    );
  }

  if (type === "video" && videoUrl) {
    const embed = youtubeEmbed(videoUrl);

    if (embed) {
      return (
        <div className="arisha-v3-media-frame">
          <div className="arisha-v3-video-wrap">
            <iframe
              src={embed}
              title={title || "Product video"}
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
          <div className="arisha-v3-media-caption">
            <PlayCircle size={16}/>
            Watch Product Video
          </div>
        </div>
      );
    }

    if (directVideo(videoUrl)) {
      return (
        <div className="arisha-v3-media-frame">
          <video
            controls
            playsInline
            preload="metadata"
            className="arisha-v3-direct-video"
          >
            <source src={videoUrl}/>
            Your browser does not support this video.
          </video>

          <div className="arisha-v3-media-caption">
            <PlayCircle size={16}/>
            Product Video
          </div>
        </div>
      );
    }
  }

  return null;
}
