import React from 'react';
import './Filters.css';

function Filters({ filters, onFilterChange }) {
  const handleChange = (key, value) => {
    onFilterChange({ [key]: value });
  };

  return (
    <div className="filters-card card">
      <div className="filters-header">
        <h3>Filters</h3>
      </div>
      <div className="filters-grid">
        <div className="filter-group">
          <label>Min Spread (%)</label>
          <input
            type="number"
            step="0.1"
            value={filters.minSpread}
            onChange={(e) => handleChange('minSpread', e.target.value)}
            placeholder="8.0"
          />
        </div>

        <div className="filter-group">
          <label>Max Spread (%)</label>
          <input
            type="number"
            step="0.1"
            value={filters.maxSpread}
            onChange={(e) => handleChange('maxSpread', e.target.value)}
            placeholder="50.0"
          />
        </div>

        <div className="filter-group">
          <label>Min Profit ($)</label>
          <input
            type="number"
            step="0.01"
            value={filters.minProfit}
            onChange={(e) => handleChange('minProfit', e.target.value)}
            placeholder="5.00"
          />
        </div>

        <div className="filter-group">
          <label>Direction</label>
          <select
            value={filters.direction}
            onChange={(e) => handleChange('direction', e.target.value)}
          >
            <option value="">All</option>
            <option value="buy_steam_sell_csfloat">Buy Steam → Sell CSFloat</option>
            <option value="buy_csfloat_sell_steam">Buy CSFloat → Sell Steam</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Weapon</label>
          <input
            type="text"
            value={filters.weapon}
            onChange={(e) => handleChange('weapon', e.target.value)}
            placeholder="AK-47, AWP, etc."
          />
        </div>

        <div className="filter-group">
          <label>Sort By</label>
          <select
            value={filters.sortBy}
            onChange={(e) => handleChange('sortBy', e.target.value)}
          >
            <option value="spread_percentage">Spread %</option>
            <option value="profit_potential_usd">Profit Potential</option>
            <option value="detected_at">Date</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Order</label>
          <select
            value={filters.sortOrder}
            onChange={(e) => handleChange('sortOrder', e.target.value)}
          >
            <option value="DESC">Descending</option>
            <option value="ASC">Ascending</option>
          </select>
        </div>

        <div className="filter-group">
          <button
            className="btn btn-secondary"
            onClick={() => onFilterChange({
              minSpread: '',
              maxSpread: '',
              minProfit: '',
              direction: '',
              weapon: '',
              sortBy: 'spread_percentage',
              sortOrder: 'DESC'
            })}
          >
            Clear Filters
          </button>
        </div>
      </div>
    </div>
  );
}

export default Filters;

