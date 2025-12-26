import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import './SkinDetail.css';

function SkinDetail() {
  const { id } = useParams();
  const [skin, setSkin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchSkin();
  }, [id]);

  const fetchSkin = async () => {
    try {
      const response = await axios.get(`/api/skins/${id}`);
      setSkin(response.data);
    } catch (err) {
      setError('Failed to load skin details.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading skin details...</div>;
  }

  if (error || !skin) {
    return (
      <div className="container">
        <div className="error">{error || 'Skin not found'}</div>
        <Link to="/" className="btn btn-secondary">Back to Dashboard</Link>
      </div>
    );
  }

  const chartData = (skin.prices || [])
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

  const latestSteamPrice = skin.prices
    ?.filter(p => p.source === 'steam')
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];

  const latestCSFloatPrice = skin.prices
    ?.filter(p => p.source === 'csfloat')
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];

  return (
    <div className="skin-detail">
      <div className="container">
        <Link to="/" className="back-link">← Back to Dashboard</Link>

        <div className="card">
          <div className="detail-header">
            {skin.image_url && (
              <img
                src={skin.image_url}
                alt={skin.name}
                className="detail-image"
              />
            )}
            <div>
              <h1>{skin.name}</h1>
              <p className="detail-subtitle">
                {skin.weapon} • {skin.rarity || 'Unknown'}
              </p>
            </div>
          </div>

          <div className="current-prices">
            <div className="price-box">
              <div className="price-label">Latest Steam Price</div>
              {latestSteamPrice ? (
                <>
                  <div className="price-value">
                    ${parseFloat(latestSteamPrice.price_usd).toFixed(2)}
                  </div>
                  <div className="price-after-fee">
                    After fee: ${parseFloat(latestSteamPrice.price_after_fee_usd).toFixed(2)}
                  </div>
                  <div className="price-date">
                    {format(new Date(latestSteamPrice.created_at), 'PPpp')}
                  </div>
                </>
              ) : (
                <div className="no-data">No data available</div>
              )}
            </div>

            <div className="price-box">
              <div className="price-label">Latest CSFloat Price</div>
              {latestCSFloatPrice ? (
                <>
                  <div className="price-value">
                    ${parseFloat(latestCSFloatPrice.price_usd).toFixed(2)}
                  </div>
                  <div className="price-after-fee">
                    After fee: ${parseFloat(latestCSFloatPrice.price_after_fee_usd).toFixed(2)}
                  </div>
                  <div className="price-date">
                    {format(new Date(latestCSFloatPrice.created_at), 'PPpp')}
                  </div>
                </>
              ) : (
                <div className="no-data">No data available</div>
              )}
            </div>
          </div>
        </div>

        {chartData.length > 0 && (
          <div className="card">
            <h2>Price History</h2>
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

        {skin.opportunities && skin.opportunities.length > 0 && (
          <div className="card">
            <h2>Recent Opportunities</h2>
            <div className="opportunities-list">
              {skin.opportunities.map(opp => (
                <Link
                  key={opp.id}
                  to={`/opportunity/${opp.id}`}
                  className="opportunity-item"
                >
                  <div className="opp-spread">
                    {parseFloat(opp.spread_percentage).toFixed(2)}% spread
                  </div>
                  <div className="opp-profit">
                    ${parseFloat(opp.profit_potential_usd).toFixed(2)} profit
                  </div>
                  <div className="opp-date">
                    {format(new Date(opp.detected_at), 'MMM d, yyyy')}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default SkinDetail;

