import { useEffect, useState } from "react";
import BrandMark from "@/components/BrandMark";

// The first thing a document load opens with: the lockup over the brand's light,
// then it lifts away on its own. It is decorative — pointer events stay off, so
// the page underneath is usable at once — and it unmounts once its exit finishes
// rather than sitting invisibly on top of the app.
const VISIBLE_MS = 1800;

export default function SplashScreen() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDone(true), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []);

  if (done) return null;

  return (
    <div className="riq-splash" role="status" aria-label="Loading ReflectIQ Workspace">
      <span className="riq-splash-aurora riq-splash-aurora--violet" aria-hidden="true" />
      <span className="riq-splash-aurora riq-splash-aurora--blue" aria-hidden="true" />
      <span className="riq-splash-aurora riq-splash-aurora--pink" aria-hidden="true" />
      <span className="riq-splash-grid" aria-hidden="true" />

      <div className="riq-splash-stage">
        <span className="riq-splash-mark">
          <span className="riq-splash-ring" aria-hidden="true" />
          <BrandMark size={52} className="riq-splash-bot" />
        </span>

        <span className="riq-splash-word">
          <span className="riq-splash-name">
            Reflect<span className="riq-splash-iq">IQ</span>
          </span>
        </span>

        <span className="riq-splash-sub">Workspace</span>

        <span className="riq-splash-track" aria-hidden="true">
          <span className="riq-splash-bar" />
        </span>
      </div>
    </div>
  );
}
