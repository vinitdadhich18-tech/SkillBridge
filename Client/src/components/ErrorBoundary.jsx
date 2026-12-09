import { Component } from "react";
import Button from "./Button.jsx";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="container">
          <section className="page-card" role="alert">
            <h1>Something went wrong</h1>
            <p className="muted-text">
              An unexpected error occurred while rendering this page.
            </p>
            <div className="hero-actions">
              <Button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  window.location.assign("/");
                }}
              >
                Return to home
              </Button>
            </div>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
