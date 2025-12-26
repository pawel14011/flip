import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import './OpportunityDetail.css';

function OpportunityDetail() {
  const { id } = useParams();
  const [opportunity, setOpportunity] = useState(null);
  const [priceHistory, setPriceHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchOpportunity();
    fetchPriceHistory();
  }, [id]);

  const fetchOpportunity = async () => {
    try {
      const response = await axios.get(`/api/opportunities/${id}`);
      setOpportunity(response.data);
    } catch (err) {
      setError('Failed to load opportunity details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPriceHistory = async () => {
    try {
      if (opportunity?.skin_id) {
        const response = await axios.get(`/api/prices/skin/${opportunity.skin_id}?days=7&limit=100`);
        setPriceHistory(response.data);
      }
    } catch (err) {
      console.error('Failed to load price history:', err);
    }
  };

  useEffect(() => {
    if (opportunity?.skin_id) {
      fetchPriceHistory();
    }
  }, [opportunity?.skin_id]);

  if (loading) {
    return <div className="loading">Loading opportunity details...</div>;
  }

  if (error || !opportunity) {
    return (
      <div className="container">
        <div className="error">{error || 'Opportunity not found'}</div>
        <Link to="/" className="btn btn-secondary">Back to Dashboard</Link>
      </div>
    );
  }

  const getDirectionText = (direction) => {
    return direction === 'buy_steam_sell_csfloat'
      ? 'Buy on Steam → Sell on CSFloat'
      : 'Buy on CSFloat → Sell on Steam';
  };

  const chartData = priceHistory
    .filter(p => p.source === 'steam' || p.source === 'csfloat')
    .reduce((acc, price) => {
      const date = format(new Date(price.created_at), 'MMM d, HH:mm');
      const existing = acc.find(item => item.date === date);
      
      if (existing) {
        existing[price.source] = parseFloat(price.price_after_fee_usd);
      } else {
        acc.push({
          date,
          [price.source]: parseFloat(price.price_after_fee_usd)
        });
      }
      
      return acc;
    }, [])
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const roi = ((parseFloat(opportunity.profit_potential_usd) / 
    (opportunity.direction === 'buy_steam_sell_csfloat' 
      ? parseFloat(opportunity.steam_price_after_fee)
      : parseFloat(opportunity.csfloat_price_after_fee))) * 100).toFixed(2);

  return (
    <div className="opportunity-detail">
      <div className="container">
        <Link to="/" className="back-link">← Back to Dashboard</Link>

        <div className="card">
          <div className="detail-header">
            {opportunity.skin?.image_url && (
              <img
                src={opportunity.skin.image_url}
                alt={opportunity.skin.name}
                className="detail-image"
              />
            )}
            <div>
              <h1>{opportunity.skin?.name || 'Unknown Skin'}</h1>
              <p className="detail-subtitle">
                {opportunity.skin?.weapon} • {opportunity.skin?.rarity}
              </p>
            </div>
          </div>

          <div className="detail-stats">
            <div className="detail-stat">
              <div className="detail-stat-label">Spread</div>
              <div className="detail-stat-value" style={{ color: '#4CAF50' }}>
                {parseFloat(opportunity.spread_percentage).toFixed(2)}%
              </div>
            </div>
            <div className="detail-stat">
              <div className="detail-stat-label">Profit Potential</div>
              <div className="detail-stat-value" style={{ color: '#4CAF50' }}>
                ${parseFloat(opportunity.profit_potential_usd).toFixed(2)}
              </div>
            </div>
            <div className="detail-stat">
              <div className="detail-stat-label">ROI</div>
              <div className="detail-stat-value" style={{ color: '#4CAF50' }}>
                {roi}%
              </div>
            </div>
            <div className="detail-stat">
              <div className="detail-stat-label">Direction</div>
              <div className="detail-stat-value">
                {getDirectionText(opportunity.direction)}
              </div>
            </div>
          </div>

          <div className="detail-prices">
            <div className="price-comparison">
              <div className="price-box">
                <div className="price-label">Steam Price</div>
                <div className="price-value">${parseFloat(opportunity.steam_price).toFixed(2)}</div>
                <div className="price-after-fee">
                  After fee (15%): ${parseFloat(opportunity.steam_price_after_fee).toFixed(2)}
                </div>
              </div>
              <div className="price-box">
                <div className="price-label">CSFloat Price</div>
                <div className="price-value">${parseFloat(opportunity.csfloat_price).toFixed(2)}</div>
                <div className="price-after-fee">
                  After fee (2%): ${parseFloat(opportunity.csfloat_price_after_fee).toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          <div className="detail-meta">
            <div className="meta-item">
              <span className="meta-label">Steam Volume (24h):</span>
              <span className="meta-value">{opportunity.steam_volume_24h || 0}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Detected:</span>
              <span className="meta-value">
                {format(new Date(opportunity.detected_at), 'PPpp')}
              </span>
            </div>
            <div className="meta-item">
              <span className="meta-label">Status:</span>
              <span className="meta-value">{opportunity.status}</span>
            </div>
          </div>
        </div>

        {chartData.length > 0 && (
          <div className="card">
            <h2>Price History (Last 7 Days)</h2>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                <XAxis dataKey="date" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip
                  contentStyle={{
                    background: '#1a1a1a',
                    border: '1px solid #2a2a2a',
                    color: '#e0e0e0'
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="steam"
                  stroke="#4CAF50"
                  strokeWidth={2}
                  name="Steam (after fee)"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="csfloat"
                  stroke="#2196F3"
                  strokeWidth={2}
                  name="CSFloat (after fee)"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="card">
          <h2>Analysis</h2>
          <div className="analysis-content">
            <p>
              This opportunity shows a <strong>{parseFloat(opportunity.spread_percentage).toFixed(2)}%</strong> spread
              between Steam and CSFloat markets. 
              {opportunity.direction === 'buy_steam_sell_csfloat' ? (
                <>
                  You could potentially buy on Steam for ${parseFloat(opportunity.steam_price_after_fee).toFixed(2)}
                  (after fees) and sell on CSFloat for ${parseFloat(opportunity.csfloat_price_after_fee).toFixed(2)}
                  (after fees), resulting in a profit of <strong>${parseFloat(opportunity.profit_potential_usd).toFixed(2)}</strong>.
                </>
              ) : (
                <>
                  You could potentially buy on CSFloat for ${parseFloat(opportunity.csfloat_price_after_fee).toFixed(2)}
                  (after fees) and sell on Steam for ${parseFloat(opportunity.steam_price_after_fee).toFixed(2)}
                  (after fees), resulting in a profit of <strong>${parseFloat(opportunity.profit_potential_usd).toFixed(2)}</strong>.
                </>
              )}
            </p>
            <p className="disclaimer">
              <strong>Disclaimer:</strong> This tool is for informational purposes only. 
              Prices are subject to change rapidly, and actual execution may differ. 
              Always verify current prices before making any transactions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OpportunityDetail;

