/* eslint-disable no-unused-vars */
import React from "react";
// Import the CSS Module
import styles from "./LoadingIndicator.module.css";

function LoadingIndicator() {
  return (
    // Use styles from the imported object
    <div className={styles.container}>
      <p className={styles.loadingText}>Analyzing your image, please wait...</p>
      {/* Apply spinner style */}
      <div className={styles.spinner}></div>
      <p className={styles.loadingSubtext}>This may take a moment.</p>
    </div>
  );
}

export default LoadingIndicator;
