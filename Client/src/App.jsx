import { useRef } from "react";
import { AuthProvider } from "./auth/AuthContext.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import SiteHeader from "./components/layout/SiteHeader.jsx";
import RouteManager from "./components/RouteManager.jsx";
import AppRoutes from "./routes.jsx";

export default function App() {
  const contentRef = useRef(null);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <RouteManager contentRef={contentRef} />
        <SiteHeader />
        <div id="main-content" ref={contentRef} tabIndex={-1} className="main-region">
          <AppRoutes />
        </div>
      </AuthProvider>
    </ErrorBoundary>
  );
}
