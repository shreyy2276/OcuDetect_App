/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */
import React, { useState, useEffect } from "react";
import styles from "./CircularGauge.module.css"; // Import the CSS module

// *** UPDATED PROPS: Added thresholdPercentage ***
function CircularGauge({
  size = 120,
  strokeWidth = 10,
  percentage = 0,
  label = "N/A",
  isDetected = false,
  thresholdPercentage = "N/A",
  animationDelay = 0,
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const [strokeDashoffset, setStrokeDashoffset] = useState(circumference);

  // Animation effect (remains the same)
  useEffect(() => {
    const targetOffset = circumference - (percentage / 100) * circumference;
    const timer = setTimeout(() => {
      setStrokeDashoffset(targetOffset);
    }, animationDelay);
    return () => clearTimeout(timer);
  }, [percentage, circumference, animationDelay]);

  // Determine color classes (remains the same)
  const colorClass = isDetected
    ? styles.detectedColor
    : styles.notDetectedColor;
  const textClass = isDetected ? styles.detectedText : styles.notDetectedText;

  return (
    <div className={styles.gaugeContainer}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className={styles.gaugeSvg}
      >
        {/* Background track */}
        <circle
          className={styles.gaugeTrack}
          strokeWidth={strokeWidth}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        {/* Progress arc */}
        <circle
          className={`${styles.gaugeProgress} ${colorClass}`}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          style={{ strokeDashoffset }}
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        {/* Percentage Text */}
        <text
          x="50%"
          y="50%"
          dy=".3em"
          textAnchor="middle"
          className={`${styles.gaugeText} ${textClass}`}
        >
          {`${percentage}%`}
        </text>
      </svg>
      {/* Label */}
      <p className={`${styles.gaugeLabel} ${textClass}`}>
        {label.replace(/_/g, " ")}
      </p>
      {/* *** NEW: Threshold Display Text *** */}
      <p className={styles.thresholdText}>
        (Threshold: {thresholdPercentage}%)
      </p>
      {/* Detection Status */}
      <p
        className={`${styles.detectionStatus} ${
          isDetected ? styles.detectedStatus : styles.notDetectedStatus
        }`}
      >
        {isDetected ? "Detected" : "Not Detected"}
      </p>
    </div>
  );
}

export default CircularGauge;
