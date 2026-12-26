/* eslint-disable no-unused-vars */
// src/pages/ScanIntroPage.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';

// Import CSS Module (We'll create this next)
import styles from './ScanIntroPage.module.css';

function ScanIntroPage() {
  const navigate = useNavigate();

  const handleStartClick = () => {
    navigate('/analysis'); // Navigate to the analysis page route
  };

  return (
    <div className={styles.container}>
      {/* Update classes to use CSS Modules */}
      <h1 className={`${styles.title} animate-fade-in-down`}> {/* Apply animation */}
        Ready to Scan?
      </h1>
      <p className={`${styles.subtitle} animate-fade-in-down animation-delay-300`}>
        Upload your retinal fundus image to get started with the AI analysis.
      </p>
      <button
        onClick={handleStartClick}
        className={`${styles.startButton} animate-fade-in-up animation-delay-600`}
      >
        Start Analysis
      </button>
    </div>
  );
}

export default ScanIntroPage;
