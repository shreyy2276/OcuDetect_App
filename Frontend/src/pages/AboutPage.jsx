/* eslint-disable no-unused-vars */
import React from 'react';
// Import the CSS Module
import styles from './AboutPage.module.css';

function AboutPage() {
  return (
    // Outer container with background, shadow, max-height
    <div className={`${styles.pageContainer} animate-fade-in-down`}> {/* Apply animation */}
      {/* Title (now has padding, might be sticky) */}
      <h1 className={styles.title}>
        About Ocudetect &amp; Instructions
      </h1>

      {/* NEW: Scrollable inner container */}
      <div className={styles.scrollableContent}>
        {/* All previous content goes inside here */}
        <div className={styles.content}>
          <p>
            Ocudetect leverages state-of-the-art Artificial Intelligence to perform a preliminary analysis of retinal fundus images. Our goal is to provide insights that may indicate the presence of various ophthalmological conditions, aiding in the crucial step of early detection.
          </p>

          <h2 className={styles.subtitle}>
            How It Works:
          </h2>
          <ol>
            <li>
              <strong className={styles.highlight}>Navigate:</strong> Go to the &apos;Scan&apos; page using the navigation bar.
            </li>
            <li>
              <strong className={styles.highlight}>Upload:</strong> Click the designated area or drag and drop your retinal fundus image file (common formats like .jpg, .png are supported) on the &apos;Analyze&apos; page (accessed via the &apos;Start Analysis&apos; button).
            </li>
            <li>
              <strong className={styles.highlight}>Analyze:</strong> Once the image preview appears, click the &apos;Analyze&apos; button to initiate the AI analysis. Please wait patiently as the model processes the image.
            </li>
            <li>
              <strong className={styles.highlight}>Review:</strong> The results will be displayed as confidence scores for several potential conditions. Scores above a certain threshold (e.g., 25%) may warrant further attention. A summary report highlights conditions meeting this threshold.
            </li>
          </ol>

          <div className={styles.disclaimerSection}>
            <h3 className={styles.disclaimerTitle}>Important Disclaimer:</h3>
            <p className={styles.disclaimerText}>
              Ocudetect is an <strong className={styles.disclaimerHighlight}>informational tool only</strong> and is <strong className={styles.disclaimerHighlight}>not a substitute for professional medical advice, diagnosis, or treatment</strong>. The results provided are based on AI analysis and may not be fully accurate or comprehensive. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition. Never disregard professional medical advice or delay in seeking it because of something you have read or seen on this application.
            </p>
          </div>
        </div>
      </div> {/* End scrollableContent */}
    </div> // End pageContainer
  );
}

export default AboutPage;