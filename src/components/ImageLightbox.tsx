import { useSite } from "@/content/store";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";

interface ImageLightboxProps {
  images: Array<{ src: string; alt: string; enquiryUrl: string }>;
  initialIndex: number;
  label: string;
  onClose: () => void;
}

export default function ImageLightbox({ images, initialIndex, label, onClose }: ImageLightboxProps) {
  const { text } = useSite();
  const [index, setIndex] = useState(initialIndex);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const step = event.key === "ArrowLeft" ? -1 : 1;
        setIndex((current) => (current + step + images.length) % images.length);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [images.length]);

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="lightbox-overlay" />
        <Dialog.Content className="lightbox" aria-describedby={undefined}>
          <div className="lightbox-heading">
            <Dialog.Title>{label} <span aria-live="polite">{index + 1} / {images.length}</span></Dialog.Title>
            <Dialog.Close className="lightbox-button" aria-label={text("shared.lightbox", "accessibleLabel")}><X size={23} aria-hidden="true" /></Dialog.Close>
          </div>
          <img className="lightbox-image" src={images[index].src} alt={images[index].alt} />
          <div className="lightbox-controls">
            {images.length > 1 && <>
              <button className="lightbox-button" type="button" aria-label={text("shared.lightbox", "accessibleLabel2")} onClick={() => setIndex((index - 1 + images.length) % images.length)}><ArrowLeft size={21} aria-hidden="true" /></button>
              <button className="lightbox-button" type="button" aria-label={text("shared.lightbox", "accessibleLabel3")} onClick={() => setIndex((index + 1) % images.length)}><ArrowRight size={21} aria-hidden="true" /></button>
            </>}
            <a className="studio-button button-lime lightbox-enquiry" href={images[index].enquiryUrl} target="_blank" rel="noreferrer">{text("shared.lightbox", "text") + " "}<ArrowUpRight size={15} aria-hidden="true" /></a>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
