import { useRef, useState } from "react";
import { ArrowUpRight, Maximize2 } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import ImageLightbox from "./ImageLightbox";
import { galleryCategories } from "@/data/galleryData";

const categoryLabel = (key: string, label: string) => key === "gallery" ? "All projects" : label;

function enquiryLink(image: { title: string; src: string }) {
  const url = new URL(image.src, "https://www.riverstonegardendecor.com");
  const message = `Hi Riverstone, I'm interested in ${image.title}. ${url.href}`;
  return `https://wa.me/918088281908?text=${encodeURIComponent(message)}`;
}

export default function Catalog({ gallery = false }: { gallery?: boolean }) {
  const [params, setParams] = useSearchParams();
  const [imageIndex, setImageIndex] = useState<number | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const categories = galleryCategories.filter(({ key, images }) => images.length && (gallery || key !== "gallery"));
  const active = categories.find(({ key }) => key === params.get("shape")) ?? categories[0];
  if (!active) return <p>No images are available right now.</p>;

  const { label, key, images } = active;
  return (
    <section className={gallery ? "catalog catalog-gallery" : "catalog"} aria-label={gallery ? "Filter the gallery" : "Filter the collection"}>
      <div className="catalog-filters" role="group" aria-label="Categories">
        {categories.map((category) => (
          <button key={category.key} type="button" aria-pressed={category.key === key}
            onClick={() => setParams(category.key === categories[0].key ? {} : { shape: category.key })}>
            {categoryLabel(category.key, category.label)}
          </button>
        ))}
      </div>
      <div className="catalog-heading">
        <h2>{categoryLabel(key, label)}</h2>
        <span aria-live="polite">{images.length} {images.length === 1 ? "photo" : "photos"}</span>
      </div>
      <div className="catalog-grid">
        {images.map((image, index) => (
          <article className="catalog-card" key={image.src}>
            <button className="catalog-image" type="button" aria-label={`View ${image.alt}`} onClick={(event) => {
              trigger.current = event.currentTarget;
              setImageIndex(index);
            }}>
              <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
              <span><Maximize2 size={18} aria-hidden="true" /></span>
            </button>
            {!gallery && <div className="catalog-caption">
              <h3>{image.title}</h3>
              <a href={enquiryLink(image)} target="_blank" rel="noreferrer" aria-label={`Enquire about ${image.title} on WhatsApp`}>
                Enquire <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>}
          </article>
        ))}
      </div>
      {imageIndex !== null && <ImageLightbox key={key} images={images.map((image) => ({ ...image, enquiryUrl: enquiryLink(image) }))} initialIndex={imageIndex} label={categoryLabel(key, label)}
        onClose={() => {
          setImageIndex(null);
          requestAnimationFrame(() => trigger.current?.focus());
        }} />}
    </section>
  );
}
