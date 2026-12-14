import { imagePosition, useSite } from "@/content/store";
import { useRef, useState } from "react";
import { ArrowUpRight, Maximize2 } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import ImageLightbox from "./ImageLightbox";
export default function Catalog({ gallery = false }: { gallery?: boolean }) {
  const { text, categories: allCategories } = useSite();
  const [params, setParams] = useSearchParams();
  const [imageIndex, setImageIndex] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const categories = allCategories.filter(({ key, images, hidden }) => !hidden && images.length && (gallery || key !== "gallery"));
  const active = categories.find(({ key }) => key === params.get("shape")) ?? categories[0];
  if (!active) return <p>{text("shared.catalog", "paragraph")}</p>;

  const { label, key, coverId } = active;
  const cover = active.images.find(image => image.id === coverId);
  const images = cover ? [cover, ...active.images.filter(image => image.id !== cover.id)] : active.images;
  function enquiryLink(image: { title: string; src: string }) {
    const url = new URL(image.src, window.location.origin);
    const message = text("shared.catalog", "enquiryMessage") + " " + image.title + ". " + url.href;
    return "https://wa.me/" + text("brand", "whatsapp").replace(/\D/g, "") + "?text=" + encodeURIComponent(message);
  }
  return (
    <section className={gallery ? "catalog catalog-gallery" : "catalog"} aria-label={text("shared.catalog", gallery ? "galleryLabel" : "collectionLabel")}>
      <div className="catalog-filters" role="group" aria-label={text("shared.catalog", "accessibleLabel")}>
        {categories.map((category) => (
          <button key={category.key} type="button" aria-pressed={category.key === key}
            onClick={() => setParams(category.key === categories[0].key ? {} : { shape: category.key })}>
            {category.label}
          </button>
        ))}
      </div>
      <div className="catalog-heading">
        <h2>{label}</h2>
        <span aria-live="polite">{images.length} {text("shared.catalog", images.length === 1 ? "singular" : "plural")}</span>
      </div>
      <div className="catalog-grid">
        {images.map((image, index) => (
          <article className="catalog-card" key={image.id}>
            <button className="catalog-image" type="button" aria-label={text("shared.catalog", "view") + " " + image.alt} onClick={(event) => {
              trigger.current = event.currentTarget;
              setImageIndex(index);
            }}>
              <img src={image.thumbnail || image.src} alt={image.alt} style={imagePosition(image)} loading="lazy" decoding="async" />
              <span><Maximize2 size={18} aria-hidden="true" /></span>
            </button>
            {!gallery && <div className="catalog-caption">
              <h3>{image.title}</h3>
              <a href={enquiryLink(image)} target="_blank" rel="noreferrer" aria-label={text("shared.catalog", "enquiryLabel") + " " + image.title}>{text("shared.catalog", "text") + " "}<ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>}
          </article>
        ))}
      </div>
      {imageIndex !== null && imageIndex < images.length && <ImageLightbox key={key} images={images.map((image) => ({ ...image, enquiryUrl: enquiryLink(image) }))} initialIndex={imageIndex} label={label}
        onClose={() => {
          setImageIndex(null);
          requestAnimationFrame(() => trigger.current?.focus());
        }} />}
    </section>
  );
}
