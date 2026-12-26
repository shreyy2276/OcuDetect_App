/* eslint-disable no-unused-vars */
import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Link,
  NavLink,
} from "react-router-dom";

// Import Pages
import ScanIntroPage from "./pages/ScanIntroPage";
import AboutPage from "./pages/AboutPage";
import AnalysisPage from "./pages/AnalysisPage";

// --- NEW: Import the video file ---
import eyeballVideo from "./assets/eyeball-02.mp4"; // Adjust filename if needed

// Import global CSS
import "./index.css";

// --- Main Layout Component (Header + Navbar + Content Outlet) ---
function MainLayout() {
  return (
    <div className="app-layout">
      {/* Header Section */}
      <header className="main-header container">
        {/* --- UPDATED: Eyeball Video --- */}
        <div className="logo-container hidden">
          {" "}
          {/* Container for positioning */}
          <video
            src={eyeballVideo} // Use the imported video variable
            width="200" // Set desired width (adjust as needed)
            height="200" // Set desired height (adjust as needed)
            autoPlay // Play automatically
            loop // Loop the video
            muted // Muted is required for autoplay in most browsers
            playsInline // Important for iOS playback
            className="eyeball-video" // Add a class for styling
          >
            Your browser does not support the video tag.
          </video>
        </div>
        {/* --- END UPDATED --- */}

        {/* App Name - Top Center */}
        <h1 className="app-title">Ocudetect</h1>
      </header>

      {/* Navbar Section (Below Header) */}
      <nav className="main-navbar container">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `nav-link ${isActive ? "nav-link-active" : ""}`
          }
        >
          Scan
        </NavLink>
        <NavLink
          to="/about"
          className={({ isActive }) =>
            `nav-link ${isActive ? "nav-link-active" : ""}`
          }
        >
          About
        </NavLink>
      </nav>

      {/* Page Content Area */}
      <main className="main-content container">
        <Outlet />
      </main>

      <footer className="app-footer">
        © 2025 Ocudetect. For informational purposes only. Consult a medical
        professional for diagnosis.
      </footer>
    </div>
  );
}

// --- Main App Component (No changes needed here) ---
function App() {
  // ... (rest of App component remains the same)
  return (
    <Router>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<ScanIntroPage />} />
          <Route path="about" element={<AboutPage />} />
        </Route>
        <Route path="/analysis" element={<AnalysisPage />} />
      </Routes>
    </Router>
  );
}

export default App;
