import { SiteLink as Link } from "@/content/site";
import { pageIds, useSite } from "@/content/store";
import { useLocation } from "react-router-dom";
import type { ReactNode } from "react";

interface PageIntroProps {
  label: string;
  title: ReactNode;
  description?: string;
}

export default function PageIntro({ label, title, description }: PageIntroProps) {
  const { text, visible } = useSite();
  const { pathname } = useLocation();
  const page = pageIds[pathname.replace(/\/+$/, "") || "/"];
  if (page && visible(page) && !visible(page + ".intro")) return null;
  return (
    <div className="page-intro">
      <p className="eyebrow"><span /><Link to="/" viewTransition>{text("shared.breadcrumb", "button")}</Link><b aria-hidden="true">/</b>{label}</p>
      <h1>{title}</h1>
      {description && <p className="page-description">{description}</p>}
    </div>
  );
}
