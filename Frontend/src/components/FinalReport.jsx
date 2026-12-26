/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */
import React from "react";
// Import the CSS Module
import styles from "./FinalReport.module.css";

// *** UPDATED PROPS ***
// results: The full object from the new backend
// {
//   class_names: ["opacity", ...],
//   probabilities: [0.87, ...],
//   predictions: [1, ...], // 0 or 1
//   thresholds_used: [0.60, ...]
// }
function FinalReport({ results }) {
  // Only receives 'results' now

  // --- Handle cases where results might be null or incomplete ---
  if (
    !results ||
    !results.class_names ||
    !results.probabilities ||
    !results.predictions ||
    !results.thresholds_used
  ) {
    // Don't render the report if data is missing
    return null; // Or return a placeholder/loading message if preferred
  }

  // Ensure arrays have the same length for safety
  const numClasses = results.class_names.length;
  if (
    results.probabilities.length !== numClasses ||
    results.predictions.length !== numClasses ||
    results.thresholds_used.length !== numClasses
  ) {
    console.error(
      "Data array length mismatch in FinalReport results:",
      results
    );
    return (
      <div className={styles.reportContainer}>
        <p style="color: red;">Error: Inconsistent data for report.</p>
      </div>
    ); // Show an error
  }

  // *** UPDATED LOGIC: Find detected conditions based on backend 'predictions' array ***
  const detectedConditions = results.class_names.reduce(
    (acc, className, index) => {
      // Check the 'predictions' array from the backend (0 or 1)
      if (results.predictions[index] === 1) {
        acc.push({
          label: className,
          probability: results.probabilities[index],
          threshold: results.thresholds_used[index], // Store threshold for potential display
        });
      }
      return acc;
    },
    []
  );

  return (
    // Use styles from the CSS Module
    <div className={styles.reportContainer}>
      <h3 className={styles.reportTitle}>
        Summary Report
        {/* Removed single threshold info, as thresholds vary */}
      </h3>
      {/* Check if any conditions were detected */}
      {detectedConditions.length > 0 ? (
        <ul className={styles.conditionList}>
          {/* Map over the detected conditions array */}
          {detectedConditions.map((condition) => (
            <li key={condition.label} className={styles.conditionItem}>
              {/* Disease name */}
              <span className={styles.conditionLabel}>
                {condition.label.replace(/_/g, " ")}
              </span>
              {/* Confidence score badge */}
              <span className={styles.confidenceBadge}>
                {Math.round(condition.probability * 100)}% Confidence
                {/* Optional: Display the threshold used for this specific detection */}
                {/* <span className={styles.thresholdInfoSmall}> (Threshold: {Math.round(condition.threshold * 100)}%)</span> */}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        // Message if nothing was detected
        <p className={styles.noDetectionMessage}>
          No potential conditions detected based on individual thresholds.
        </p>
      )}
      {/* Disclaimer */}
      <p className={styles.disclaimer}>
        Note: This is not a medical diagnosis. Consult a healthcare
        professional.
      </p>
    </div>
  );
}

export default FinalReport;
