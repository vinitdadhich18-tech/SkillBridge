import Hero from "../components/landing/Hero.jsx";
import Marquee from "../components/landing/Marquee.jsx";
import SplitCards from "../components/landing/SplitCards.jsx";
import HowItWorks from "../components/landing/HowItWorks.jsx";
import RecommendationsSection from "../components/landing/RecommendationsSection.jsx";
import TrackingWorkflow from "../components/landing/TrackingWorkflow.jsx";
import FinalCta from "../components/landing/FinalCta.jsx";
import SiteFooter from "../components/landing/SiteFooter.jsx";
import "../components/landing/Landing.css";

export default function Landing() {
  return (
    <main className="landing-page">
      <Hero />
      <Marquee />
      <SplitCards />
      <HowItWorks />
      <RecommendationsSection />
      <TrackingWorkflow />
      <FinalCta />
      <SiteFooter />
    </main>
  );
}
