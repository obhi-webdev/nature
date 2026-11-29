export function optimizedImage(src, width) {

  if (!src) return src;

  try {

    const url = new URL(src);

    if (
      url.protocol !== "https:" ||
      url.hostname !== "ik.imagekit.io"
    ) {
      return src;
    }

    if (url.searchParams.has("tr")) {
      return src;
    }

    url.searchParams.set(
      "tr",
      `w-${width},q-82`
    );

    return url.toString();

  } catch {
    return src;
  }
}

export function responsiveImageSet(
  src,
  widths = [400, 600, 800, 1200]
) {

  if (!src) return undefined;

  const candidates = widths.map(width => ({
    width,
    url: optimizedImage(src, width)
  }));

  if (
    new Set(
      candidates.map(item => item.url)
    ).size !== candidates.length
  ) {
    return undefined;
  }

  return candidates
    .map(item => `${item.url} ${item.width}w`)
    .join(", ");
}
