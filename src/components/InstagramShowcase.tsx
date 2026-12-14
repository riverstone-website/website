import { useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Instagram } from "lucide-react";
import { imagePosition, useSite } from "@/content/store";
import { instagramUrl } from "@/content/instagram-url.js";

const section = "home.instagram";
const slots = ["poolside", "indoors", "garden", "terrace", "balcony"];
const cardCount = slots.length;
const middleCard = Math.floor(cardCount / 2);

export default function InstagramShowcase() {
  const { text, photo } = useSite();
  const copy = (key: string) => text(section, key);
  const [active, setActive] = useState(middleCard);
  const activeSlot = slots[active];
  const profile = instagramUrl(copy("profileUrl"));
  const activePost = instagramUrl(copy(activeSlot + "Url"));

  function move(step: number) {
    setActive(current => (current + step + cardCount) % cardCount);
  }

  function onGalleryKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <section id="instagram" className="social-section" aria-labelledby="instagram-title">
      <div className="studio-wrap social-layout">
        <div className="social-intro">
          <p className="eyebrow"><span />{copy("eyebrow")}</p>
          <h2 id="instagram-title">{copy("heading")} <em>{copy("accent")}</em></h2>
          {copy("description") && <p className="social-description">{copy("description")}</p>}
          {profile && <a className="studio-button button-outline social-follow" href={profile} target="_blank" rel="noopener noreferrer">
            <Instagram size={17} aria-hidden="true" /> {copy("button")} <ArrowUpRight size={16} aria-hidden="true" />
          </a>}
        </div>
        <div className="social-gallery" onKeyDown={onGalleryKey}>
          <div className="social-stage" role="group" aria-label={copy("galleryLabel")}>
            {slots.map((slot, index) => {
              const image = photo(section, slot);
              const offset = (index - active + middleCard + cardCount) % cardCount - middleCard;
              const distance = Math.abs(offset);
              const position = { "--offset": offset, "--distance": distance, zIndex: cardCount - distance } as CSSProperties;
              return (
                <button className="social-card" key={slot} type="button" style={position} aria-pressed={index === active}
                  aria-label={image.alt || copy(slot + "Caption") || copy("photoLabel")} onClick={() => setActive(index)}>
                  <img src={image.src} alt="" style={imagePosition(image)} loading="lazy" decoding="async" />
                </button>
              );
            })}
          </div>
          <div className="social-controls">
            <div className="social-selection">
              <p aria-live="polite" aria-atomic="true">{copy(activeSlot + "Caption")}</p>
              {activePost && <a href={activePost} target="_blank" rel="noopener noreferrer">
                {copy("postButton")} <ArrowUpRight size={15} aria-hidden="true" />
              </a>}
            </div>
            <div className="social-arrows">
              <button type="button" aria-label={copy("previous")} onClick={() => move(-1)}><ArrowLeft size={18} aria-hidden="true" /></button>
              <button type="button" aria-label={copy("next")} onClick={() => move(1)}><ArrowRight size={18} aria-hidden="true" /></button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
