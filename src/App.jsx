import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dock from "./components/Dock.jsx";

import LandingPage from "./pages/LandingPage.jsx";
import SignInPage from "./pages/SignInPage.jsx";
import ScopeLockPage from "./pages/ScopeLockPage.jsx";
import ScanResultsPage from "./pages/ScanResultsPage.jsx";
import AuditLogPage from "./pages/AuditLogPage.jsx";
import DecisionLogPage from "./pages/DecisionLogPage.jsx";
import EgressGateAuditPage from "./pages/EgressGateAuditPage.jsx";
import NearMissPatternsPage from "./pages/NearMissPatternsPage.jsx";
import ScanReceiptPage from "./pages/ScanReceiptPage.jsx";
import ScopeTimelinePage from "./pages/ScopeTimelinePage.jsx";

export default function App() {
  return (
    <BrowserRouter>
      {/* Page switcher now lives as a small top-right trigger (see
          components/Dock.jsx), not a bottom bar, so page content no
          longer needs bottom padding reserved for it. */}
      <div>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="/scope-lock" element={<ScopeLockPage />} />
          <Route path="/scan-results" element={<ScanResultsPage />} />
          <Route path="/audit-log" element={<AuditLogPage />} />
          <Route path="/decision-log" element={<DecisionLogPage />} />
          <Route path="/egress-gate-audit" element={<EgressGateAuditPage />} />
          <Route path="/near-miss-patterns" element={<NearMissPatternsPage />} />
          <Route path="/scan-receipt" element={<ScanReceiptPage />} />
          <Route path="/scope-timeline" element={<ScopeTimelinePage />} />
        </Routes>
      </div>
      <Dock />
    </BrowserRouter>
  );
}
