/* eslint-disable react/prop-types */
/* eslint-disable no-unused-vars */
import React, { useCallback } from "react";
import styles from "./UploadComponent.module.css"; // Import CSS Module

// Accept onFileUpload prop from AnalysisPage
function UploadComponent({ onFileUpload }) {
  // Handle file selection from input
  const handleFileChange = (event) => {
    if (event.target.files && event.target.files[0]) {
      onFileUpload(event.target.files[0]);
    }
  };

  // Trigger the hidden file input when the div is clicked
  const triggerFileInput = () => {
    document.getElementById("fileInput").click();
  };

  // --- Drag and Drop Handlers ---
  const handleDragOver = useCallback((event) => {
    event.preventDefault(); // Prevent default browser behavior
    event.stopPropagation();
    event.currentTarget.classList.add(styles.dragover); // Add visual feedback class
  }, []);

  const handleDragLeave = useCallback((event) => {
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.classList.remove(styles.dragover); // Remove visual feedback
  }, []);

  const handleDrop = useCallback(
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.classList.remove(styles.dragover); // Remove visual feedback

      if (event.dataTransfer.files && event.dataTransfer.files[0]) {
        // Pass the dropped file up to the AnalysisPage
        onFileUpload(event.dataTransfer.files[0]);
      }
    },
    [onFileUpload]
  ); // Include onFileUpload in dependency array

  return (
    <div className={styles.uploadViewContainer}>
      <p className={styles.uploadPrompt}>
        Click or drag your fundus image below to begin analysis.
      </p>
      {/* Use the CSS Module class for the main upload area */}
      <div
        className={styles.uploadArea} // Updated class name
        onClick={triggerFileInput}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <svg
          className={styles.uploadIcon}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
          ></path>
        </svg>
        <span className={styles.uploadTextPrimary}>
          Click to upload or drag & drop
        </span>
        <span className={styles.uploadTextSecondary}>JPG, PNG supported</span>
        {/* Hidden file input */}
        <input
          id="fileInput"
          type="file"
          className={styles.hiddenInput}
          accept="image/jpeg, image/png" // Specify acceptable image types
          onChange={handleFileChange}
        />
      </div>
    </div>
  );
}

export default UploadComponent;
