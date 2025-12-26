import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import OpportunityDetail from './components/OpportunityDetail';
import SkinDetail from './components/SkinDetail';
import Navbar from './components/Navbar';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Navbar />
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/opportunity/:id" element={<OpportunityDetail />} />
          <Route path="/skin/:id" element={<SkinDetail />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

