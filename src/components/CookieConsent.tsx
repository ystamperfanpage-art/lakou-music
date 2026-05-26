import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";

const STORAGE_KEY = "lakou-cookie-consent";

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setVisible(true);
    } catch {}
  }, []);

  if (!visible) return null;

  const accept = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "accepted");
    } catch {}
    setVisible(false);
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:bottom-6 md:max-w-md z-50">
      <div className="bg-[#0D0D0D] border border-gold rounded-lg shadow-2xl p-5">
        <p className="text-sm text-foreground/90 leading-relaxed">
          Lakou Music uses cookies to improve your experience and remember your language preference.
          By continuing to use this site you accept our use of cookies.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <button
            onClick={accept}
            className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-gold-foreground hover:opacity-90 transition-opacity"
          >
            Accept
          </button>
          <Link
            to="/privacy-policy"
            hash="cookies"
            onClick={accept}
            className="rounded-full border border-gold/60 px-5 py-2 text-sm font-semibold text-gold hover:bg-gold/10 transition-colors"
          >
            Learn More
          </Link>
        </div>
      </div>
    </div>
  );
}
