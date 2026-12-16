import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';

// The cookie banner comes from Hub (hub.tk-design.no/api/consent/hkpc-no.js in index.html).
// It loads Google Analytics after consent. Vercel Analytics only runs when the visitor allowed statistics.
const allowed = () => window.SitePrivacy?.allows?.('analytics') === true;

export default function HubAnalytics() {
  const { pathname } = useLocation();
  const [on, setOn] = useState(allowed);
  useEffect(() => {
    const update = () => setOn(allowed());
    update();
    window.addEventListener('siteprivacychange', update);
    return () => window.removeEventListener('siteprivacychange', update);
  }, [pathname]);
  if (!on) return null;
  return <Analytics beforeSend={event => (allowed() ? window.SitePrivacy.cleanEvent(event) : null)} />;
}
