import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface PageIntroProps {
  label: string;
  title: ReactNode;
  description?: string;
}

export default function PageIntro({ label, title, description }: PageIntroProps) {
  return (
    <div className="page-intro">
      <p className="eyebrow"><span /><Link to="/" viewTransition>Home</Link><b aria-hidden="true">/</b>{label}</p>
      <h1>{title}</h1>
      {description && <p className="page-description">{description}</p>}
    </div>
  );
}
