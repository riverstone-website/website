export function instagramUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password && !url.port &&
        ["www.instagram.com", "instagram.com"].includes(url.hostname)) {
      return url.href;
    }
  } catch {
    return null;
  }
  return null;
}
