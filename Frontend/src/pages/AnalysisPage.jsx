/* eslint-disable no-unused-vars */
import React, { useState, useCallback } from "react";
import axios from "axios"; // For making API calls
import { Link } from "react-router-dom"; // For the Back button

// Import components
import UploadComponent from "../components/UploadComponent";
import LoadingIndicator from "../components/LoadingIndicator";
import ResultsDisplay from "../components/ResultsDisplay"; // We updated this earlier
import FinalReport from "../components/FinalReport"; // This might also need updates later

// Import the CSS Module for this page
import styles from "./AnalysisPage.module.css";

// API endpoint URL (make sure your Flask server is running here)
const API_URL = "http://127.0.0.1:5001/predict"; // Or your backend URL

// *** CHANGE: Removed DETECTION_THRESHOLD and DISEASE_LABELS, as backend sends them ***
// const DETECTION_THRESHOLD = 0.25; // No longer needed here
// const DISEASE_LABELS = [...]; // No longer needed here

function AnalysisPage() {
  // --- State Variables ---
  const [viewState, setViewState] = useState("upload");
  const [uploadedFile, setUploadedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  // *** CHANGE: Results state will now store the full new object ***
  const [results, setResults] = useState(null); // Will store { class_names: [], probabilities: [], ... }
  const [error, setError] = useState("");

  // --- Callback Functions ---

  // handleFileUpload (remains the same)
  const handleFileUpload = useCallback(
    (file) => {
      if (file && file.type.startsWith("image/")) {
        setUploadedFile(file);
        const objectUrl = URL.createObjectURL(file);
        if (previewUrl) {
          // Revoke previous URL first
          URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl(objectUrl);
        setViewState("preview");
        setError("");
      } else if (file) {
        setError("Invalid file type. Please upload an image (JPG, PNG).");
        setUploadedFile(null);
        setPreviewUrl("");
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        } // Cleanup
      }
    },
    [previewUrl] // Keep dependency for cleanup
  );

  // handleAnalyze (*** MAJOR CHANGES HERE ***)
  const handleAnalyze = useCallback(async () => {
    if (!uploadedFile) return;

    setViewState("loading");
    setError("");
    setResults(null);

    const formData = new FormData();
    formData.append("file", uploadedFile);

    try {
      console.log("Sending image to API...");
      const response = await axios.post(API_URL, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });

      console.log("API Response:", response.data);

      // *** CHANGE: New validation logic for the new backend response format ***
      const data = response.data;
      if (
        data &&
        typeof data === "object" &&
        !data.error && // Check if backend explicitly sent an error
        Array.isArray(data.class_names) &&
        Array.isArray(data.probabilities) &&
        Array.isArray(data.predictions) &&
        Array.isArray(data.thresholds_used) &&
        data.class_names.length === data.probabilities.length && // Check array lengths match
        data.class_names.length === data.predictions.length &&
        data.class_names.length === data.thresholds_used.length
      ) {
        // --- Store the ENTIRE results object ---
        setResults(data);
        setViewState("results");
      } else if (data && data.error) {
        setError(`Server error: ${data.error} ${data.details || ""}`);
        setViewState("preview");
      } else {
        // Handle cases where the structure is wrong
        console.error("Unexpected response format:", data);
        setError(
          "Received unexpected result format from the server. Check backend response."
        );
        setViewState("preview");
      }
      // *** END CHANGE ***
    } catch (err) {
      console.error("API Error:", err);
      let errorMsg = "Failed to analyze image. Ensure backend is running.";
      if (err.code === "ECONNABORTED") {
        errorMsg = "Request timed out.";
      } else if (err.response) {
        errorMsg += ` Server responded: ${err.response.status}. ${
          err.response.data?.error || ""
        }`;
      } else if (err.request) {
        errorMsg += " No response from server.";
      } else {
        errorMsg += ` Request error: ${err.message}`;
      }
      setError(errorMsg);
      setViewState("preview");
    }
  }, [uploadedFile]);

  // handleReset (remains the same)
  const handleReset = useCallback(() => {
    setViewState("upload");
    setUploadedFile(null);
    setResults(null);
    setError("");
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl("");
    }
  }, [previewUrl]);
  // --- END Callback Functions ---

  // --- Render Logic ---
  return (
    <div
      className={`${styles.container} ${styles.analysisPageContainer} animate-fade-in-down`}
    >
      <Link to="/" className={styles.backButton}>
        &larr; Back to Scan Intro
      </Link>
      <h1 className={styles.title}>Analyze Retinal Image</h1>
      {error && (
        <div className={styles.errorMessage}>
          <p>
            <strong>Error:</strong>
          </p>
          <p>{error}</p>
        </div>
      )}

      {/* Upload View */}
      {viewState === "upload" && (
        <UploadComponent onFileUpload={handleFileUpload} />
      )}

      {/* Preview View */}
      {viewState === "preview" && previewUrl && (
        <div className={styles.previewViewContainer}>
          <h2 className={styles.previewTitle}>Image Preview</h2>
          <img
            src={previewUrl}
            alt="Uploaded Retinal Scan"
            className={styles.previewImage}
          />
          <p className={styles.previewFilename}>{uploadedFile?.name}</p>
          <div className={styles.buttonGroup}>
            <button onClick={handleAnalyze} className={styles.analyzeButton}>
              {" "}
              Analyze Image{" "}
            </button>
            <button onClick={handleReset} className={styles.resetButton}>
              {" "}
              Change Image{" "}
            </button>
          </div>
        </div>
      )}

      {/* Loading View */}
      {viewState === "loading" && <LoadingIndicator />}

      {/* Results View */}
      {viewState === "results" && results && (
        <div className={styles.resultsViewContainer}>
          {/* Display Image Preview again */}
          <div className={styles.previewContainer}>
            <img
              src={previewUrl}
              alt="Analyzed Retinal Scan"
              className={styles.previewImage}
            />
            <p className={styles.previewFilename}>{uploadedFile?.name}</p>
          </div>

          {/* *** CHANGE: Pass only the results object to ResultsDisplay *** */}
          <ResultsDisplay results={results} />

          {/* *** CHANGE: Update FinalReport if needed, or remove threshold/labels *** */}
          {/* You might need to update FinalReport similarly to ResultsDisplay */}
          <FinalReport
            results={results} // Pass the new results object
            // threshold={DETECTION_THRESHOLD} // Remove single threshold
            // labels={DISEASE_LABELS} // Remove labels list
          />

          <button onClick={handleReset} className={styles.resetButton}>
            {" "}
            Analyze Another Image{" "}
          </button>
        </div>
      )}
    </div>
  );
}

export default AnalysisPage;
