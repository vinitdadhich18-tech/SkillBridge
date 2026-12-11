import { Link } from "react-router-dom";
import Card from "../components/ui/Card.jsx";
import "../styles/StudentPages.css";

export default function NotFound() {
  return (
    <main className="app-shell-main">
      <Card as="section" className="not-found-card stack-md">
        <h1>404 — Page Not Found</h1>
        <p className="muted-text">The page you requested does not exist.</p>
        <div>
          <Link to="/" className="btn btn-primary">
            Return to home
          </Link>
        </div>
      </Card>
    </main>
  );
}
