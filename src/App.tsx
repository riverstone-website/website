import { createBrowserRouter, Outlet, RouterProvider, useLocation } from "react-router-dom";
import { lazy, Suspense } from "react";
import { SiteProvider } from "./content/site";
import { pageIds, useSite } from "./content/store";
import Index from "./pages/Index";
import WhyChooseUs from "./pages/WhyChooseUs";
import Products from "./pages/Products";
import AboutFiberglass from "./pages/AboutFiberglass";
import Contact from "./pages/Contact";
import Gallery from "./pages/Gallery";
import FAQs from "./pages/FAQs";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import NotFound from "./pages/NotFound";
import ScrollToTop from "./components/ScrollToTop";
import Header from "./components/Header";
import Footer from "./components/Footer";

const Admin = lazy(() => import("./admin/Admin"));

function Layout() {
  const { pathname } = useLocation();
  const { visible } = useSite();
  const page = pageIds[pathname.replace(/\/+$/, "") || "/"];
  return (
    <>
      <ScrollToTop />
      {visible("header") && <Header />}
      <div className="route-content" key={pathname}>{page && !visible(page) ? <NotFound /> : <Outlet />}</div>
      {visible("footer") && <Footer />}
    </>
  );
}

const router = createBrowserRouter([{
  path: "/studio-admin/*",
  element: <Suspense fallback={<p className="studio-wrap">Loading the admin portal…</p>}><Admin /></Suspense>,
}, {
  element: <Layout />,
  children: [
    { index: true, element: <Index /> },
    { path: "why-choose-us", element: <WhyChooseUs /> },
    { path: "about", element: <WhyChooseUs /> },
    { path: "products", element: <Products /> },
    { path: "frp-planters", element: <Products /> },
    { path: "about-fiberglass", element: <AboutFiberglass /> },
    { path: "contact", element: <Contact /> },
    { path: "gallery", element: <Gallery /> },
    { path: "faqs", element: <FAQs /> },
    { path: "privacy", element: <Privacy /> },
    { path: "terms", element: <Terms /> },
    { path: "*", element: <NotFound /> },
  ],
}]);

export default function App() {
  return <SiteProvider><RouterProvider router={router} future={{ v7_startTransition: true }} /></SiteProvider>;
}
