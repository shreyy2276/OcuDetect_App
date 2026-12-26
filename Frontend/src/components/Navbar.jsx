/* eslint-disable no-unused-vars */
import React from 'react';
import { Link, NavLink } from 'react-router-dom';

// Import the CSS Module
import styles from './Navbar.module.css';

function Navbar() {
  return (
    // Use styles from the imported CSS Module object
    <nav className={styles.navContainer}>
      {/* Left side */}
      <div className={styles.leftSection}>
        <div className={styles.logoPlaceholder}>O</div>
        <Link to="/" className={styles.appName}>
          Ocudetect
        </Link>
      </div>

      {/* Right side */}
      <div className={styles.rightSection}>
        <NavLink
          to="/"
          // Conditionally apply active style using CSS Modules class name
          className={({ isActive }) =>
            isActive ? styles.navLinkActive : styles.navLink
          }
        >
          Home
        </NavLink>
        <NavLink
          to="/about"
          className={({ isActive }) =>
            isActive ? styles.navLinkActive : styles.navLink
          }
        >
          About
        </NavLink>
         <NavLink
          to="/analyze"
          className={({ isActive }) =>
            isActive ? styles.navLinkActive : styles.navLink
          }
        >
          Analyze
        </NavLink>
      </div>
    </nav>
  );
}

export default Navbar;