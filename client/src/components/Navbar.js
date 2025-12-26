import React from 'react';
import { Link } from 'react-router-dom';
import './Navbar.css';

function Navbar() {
  return (
    <nav className="navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">💰</span>
          CS2 Flip Analyzer
        </Link>
        <div className="navbar-links">
          <Link to="/" className="navbar-link">Dashboard</Link>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;

