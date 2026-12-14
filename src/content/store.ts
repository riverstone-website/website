import { createContext, useContext, type CSSProperties } from "react";
import { galleryCategories } from "@/data/galleryData";
import definitions from "./fields.json";

export type Photo = { src: string; alt: string; x: number; y: number };
export type CatalogPhoto = Photo & { id: string; title: string; thumbnail?: string };
export type Category = { key: string; label: string; hidden?: boolean; coverId?: string; images: CatalogPhoto[] };
export type Content = { text: Record<string, string>; images: Record<string, Photo>; hidden: string[]; categories: Category[] | null };
export type TextField = { label: string; value: string; format?: string };
export type ImageField = { label: string; value: Photo };
export type Group = {
  id: string; area: string; name: string; hide?: boolean;
  text?: Record<string, TextField>; images?: Record<string, ImageField>;
};

export const groups: Group[] = definitions;
export const initialContent: Content = { text: {}, images: {}, hidden: [], categories: null };
const groupById = new Map(groups.map(group => [group.id, group]));
const defaultCategories: Category[] = galleryCategories.map(category => ({
  ...category,
  label: category.key === "gallery" ? "All projects" : category.label,
  images: category.images.map((photo, index) => ({ ...photo, id: `${category.key}-${index + 1}`, x: 50, y: 50 })),
}));

export const pageIds: Record<string, string> = {
  "/": "home", "/products": "products", "/frp-planters": "products", "/gallery": "gallery",
  "/about": "story", "/why-choose-us": "story", "/about-fiberglass": "materials",
  "/contact": "contact", "/faqs": "faq", "/privacy": "privacy", "/terms": "terms",
};

export const catalogFor = (content: Content) => content.categories ?? defaultCategories;
export const imagePosition = ({ x, y }: Photo): CSSProperties => ({ objectPosition: `${x}% ${y}%` });

function readText(content: Content, group: string, key: string) {
  return content.text[`${group}.${key}`] ?? groupById.get(group)?.text?.[key]?.value ?? "";
}

function readPhoto(content: Content, group: string, key: string): Photo {
  return content.images[`${group}.${key}`] ?? groupById.get(group)?.images?.[key]?.value ?? { src: "", alt: "", x: 50, y: 50 };
}

export const SiteContext = createContext<Content>(initialContent);

export function useSite() {
  const content = useContext(SiteContext);
  return {
    content,
    text: (group: string, key: string) => readText(content, group, key),
    photo: (group: string, key: string) => readPhoto(content, group, key),
    visible: (group: string) => !content.hidden.includes(group),
    categories: catalogFor(content),
  };
}
