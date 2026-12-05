import { createBrowserRouter, Outlet, RouterProvider, useLocation } from "react-router-dom";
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

function Layout() {
  const { pathname } = useLocation();
  return (
    <>
      <ScrollToTop />
      <Header />
      <div className="route-content" key={pathname}><Outlet /></div>
      <Footer />
    </>
  );
}

const router = createBrowserRouter([{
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
  return <RouterProvider router={router} future={{ v7_startTransition: true }} />;
}
