import { ImageIcon, PlayCircle } from "lucide-react";


// ARISHA_VIDEO_PLAYER_V4
// ARISHA_DETAILS_CLEAN_V5
function YouTubePlayer({ embed, title }) {
  const videoId = embed.split("/embed/")[1]?.split("?")[0];

  if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
    return null;
  }

  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    loop: "1",
    playlist: videoId,
    playsinline: "1",
    controls: "1"
  });

  const playerUrl =
    `https://www.youtube-nocookie.com/embed/${videoId}?${params}`;

  return (
    <div className="arisha-v3-media-frame">
      <div className="arisha-v3-video-wrap">
        <iframe
          src={playerUrl}
          title={title || "Product video"}
          loading="eager"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>

      <div className="arisha-v3-media-caption">
        <span className="flex items-center gap-2">
          <PlayCircle size={16}/>
          Product Video
        </span>
        <a
          href={`https://www.youtube.com/watch?v=${videoId}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Watch on YouTube
        </a>
      </div>
    </div>
  );
}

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
      return <YouTubePlayer embed={embed} title={title} />;
    }

    if (directVideo(videoUrl)) {
      return (
        <div className="arisha-v3-media-frame">
          <video
            autoPlay
            muted
            loop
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
