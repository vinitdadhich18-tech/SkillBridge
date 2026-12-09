import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="container">
      <section className="page-card">
        <h1>404 — Page Not Found</h1>
        <p>The page you requested does not exist.</p>
        <p>
          <Link to="/">Return to home</Link>
        </p>
      </section>
    </main>
  );
}
