import LandingLayout from "./LandingPanel/layout";
import Home from "./LandingPanel/home/page";

export default function RootPage() {
  return (
    <LandingLayout>
      <Home />
    </LandingLayout>
  );
}
