/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */
import React, { useState, useEffect } from "react";
import CircularGauge from "./CircularGauge";
import styles from "./ResultsDisplay.module.css";

function ResultsDisplay({ results }) {
  const [visibleGauges, setVisibleGauges] = useState(0);

  // --- Find the index of the "normal" class (case-insensitive) ---
  // We do this outside the useEffect so it's available for filtering later
  const normalIndex = results?.class_names
    ? results.class_names.findIndex((name) => name.toLowerCase() === "normal")
    : -1; // Returns -1 if not found or results are null

  useEffect(() => {
    // Determine the number of *disease* labels to show
    const numDiseaseLabels =
      normalIndex !== -1
        ? results.class_names.length - 1
        : results?.class_names?.length || 0;

    if (results && results.class_names && numDiseaseLabels > 0) {
      setVisibleGauges(0);
      const timers = [];

      // Only loop up to the number of disease labels for the stagger effect
      for (let i = 0; i < numDiseaseLabels; i++) {
        const timer = setTimeout(() => {
          setVisibleGauges((prevCount) => prevCount + 1);
        }, i * 800); // Stagger delay based on disease index
        timers.push(timer);
      }

      return () => {
        timers.forEach(clearTimeout);
      };
    } else {
      setVisibleGauges(0);
    }
  }, [results, normalIndex]); // Add normalIndex to dependencies

  if (
    !results ||
    !results.class_names ||
    !results.probabilities ||
    !results.predictions ||
    !results.thresholds_used
  ) {
    return (
      <div className={styles.resultsContainer}>
        <p>Waiting for results...</p>
      </div>
    );
  }

  const numClasses = results.class_names.length;
  if (
    results.probabilities.length !== numClasses ||
    results.predictions.length !== numClasses ||
    results.thresholds_used.length !== numClasses
  ) {
    console.error("Data array length mismatch in results:", results);
    return (
      <div className={styles.resultsContainer}>
        <p style={{ color: "red" }}>
          Error: Received inconsistent data from server.
        </p>
      </div>
    );
  }

  // --- FILTER OUT "normal" before mapping ---
  const diseaseData = results.class_names
    .map((label, index) => ({
      // Create objects first
      label,
      probability: results.probabilities[index] || 0,
      isDetected: results.predictions[index] === 1,
      thresholdUsed: results.thresholds_used[index],
    }))
    .filter((item, index) => index !== normalIndex); // Filter out the 'normal' item

  return (
    <div className={styles.resultsContainer}>
      <h2 className={styles.resultsTitle}>Analysis Details</h2>
      <div className={styles.gaugesGrid}>
        {/* Map over the FILTERED diseaseData array */}
        {diseaseData.map((disease, diseaseIndex) => {
          // Use diseaseIndex for stagger logic
          // Use diseaseIndex for visibility check
          if (diseaseIndex >= visibleGauges) {
            // Use disease.label for the key, assuming labels are unique
            return (
              <div
                key={disease.label}
                className={styles.gaugePlaceholder}
              ></div>
            );
          }

          const percentage = Math.round(disease.probability * 100);

          return (
            <CircularGauge
              key={disease.label} // Key uses the unique label
              label={disease.label}
              percentage={percentage}
              isDetected={disease.isDetected}
              thresholdPercentage={(disease.thresholdUsed * 100).toFixed(1)}
              animationDelay={100} // Keep individual gauge animation delay
            />
          );
        })}
      </div>
    </div>
  );
}

export default ResultsDisplay;
