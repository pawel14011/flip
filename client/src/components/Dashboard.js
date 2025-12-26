import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import OpportunityTable from './OpportunityTable';
import Filters from './Filters';
import './Dashboard.css';

function Dashboard() {
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    minSpread: '',
    maxSpread: '',
    minProfit: '',
    direction: '',
    weapon: '',
    sortBy: 'spread_percentage',
    sortOrder: 'DESC'
  });
  const [stats, setStats] = useState({
    total: 0,
    avgSpread: 0,
    maxProfit: 0
  });

  useEffect(() => {
    fetchOpportunities();
  }, [filters]);

  const fetchOpportunities = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      Object.keys(filters).forEach(key => {
        if (filters[key]) {
          params.append(key, filters[key]);
        }
      });

      const response = await axios.get(`/api/opportunities?${params.toString()}`);
      setOpportunities(response.data.opportunities || []);
      
      // Calculate stats
      if (response.data.opportunities && response.data.opportunities.length > 0) {
        const spreads = response.data.opportunities.map(o => parseFloat(o.spread_percentage));
        const profits = response.data.opportunities.map(o => parseFloat(o.profit_potential_usd));
        
        setStats({
          total: response.data.total,
          avgSpread: (spreads.reduce((a, b) => a + b, 0) / spreads.length).toFixed(2),
          maxProfit: Math.max(...profits).toFixed(2)
        });
      } else {
        setStats({ total: 0, avgSpread: 0, maxProfit: 0 });
      }
      
      setError(null);
    } catch (err) {
      setError('Failed to load opportunities. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  const handleManualScan = async () => {
    try {
      setLoading(true);
      await axios.post('/api/opportunities/scan');
      await fetchOpportunities();
    } catch (err) {
      setError('Failed to trigger scan. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAutoDiscover = async () => {
    try {
      setLoading(true);
      const response = await axios.post('/api/opportunities/auto-discover');
      setError(null);
      await fetchOpportunities();
      alert(`Auto-discovery completed! Found ${response.data.newSkins} new skins and ${response.data.opportunitiesFound} opportunities.`);
    } catch (err) {
      setError('Failed to auto-discover. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <div className="container">
        <div className="dashboard-header">
          <h1>Arbitrage Opportunities</h1>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-primary" onClick={handleAutoDiscover} disabled={loading}>
              {loading ? 'Discovering...' : 'Auto-Discover & Scan'}
            </button>
            <button className="btn btn-secondary" onClick={handleManualScan} disabled={loading}>
              {loading ? 'Scanning...' : 'Scan Existing'}
            </button>
          </div>
        </div>

        {error && <div className="error">{error}</div>}

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Opportunities</div>
            <div className="stat-value">{stats.total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Average Spread</div>
            <div className="stat-value">{stats.avgSpread}%</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Max Profit Potential</div>
            <div className="stat-value">${stats.maxProfit}</div>
          </div>
        </div>

        <Filters filters={filters} onFilterChange={handleFilterChange} />

        {loading ? (
          <div className="loading">Loading opportunities...</div>
        ) : (
          <OpportunityTable opportunities={opportunities} />
        )}
      </div>
    </div>
  );
}

export default Dashboard;

