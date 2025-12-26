import React from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import './OpportunityTable.css';

function OpportunityTable({ opportunities }) {
  if (opportunities.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <p>No opportunities found. Try adjusting your filters or trigger a manual scan.</p>
        </div>
      </div>
    );
  }

  const getDirectionBadge = (direction) => {
    if (direction === 'buy_steam_sell_csfloat') {
      return <span className="badge badge-green">Steam → CSFloat</span>;
    }
    return <span className="badge badge-blue">CSFloat → Steam</span>;
  };

  const getSpreadColor = (spread) => {
    const spreadNum = parseFloat(spread);
    if (spreadNum >= 15) return '#4CAF50';
    if (spreadNum >= 10) return '#FFA500';
    return '#FF9800';
  };

  return (
    <div className="card">
      <div className="table-container">
        <table className="opportunity-table">
          <thead>
            <tr>
              <th>Skin</th>
              <th>Weapon</th>
              <th>Spread</th>
              <th>Profit Potential</th>
              <th>Steam Price</th>
              <th>CSFloat Price</th>
              <th>Direction</th>
              <th>Volume (24h)</th>
              <th>Detected</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {opportunities.map((opp) => (
              <tr key={opp.id}>
                <td>
                  <div className="skin-cell">
                    {opp.skin?.image_url && (
                      <img
                        src={opp.skin.image_url}
                        alt={opp.skin.name}
                        className="skin-image"
                      />
                    )}
                    <span className="skin-name">{opp.skin?.name || 'Unknown'}</span>
                  </div>
                </td>
                <td>{opp.skin?.weapon || '-'}</td>
                <td>
                  <span
                    className="spread-value"
                    style={{ color: getSpreadColor(opp.spread_percentage) }}
                  >
                    {parseFloat(opp.spread_percentage).toFixed(2)}%
                  </span>
                </td>
                <td className="profit-cell">
                  ${parseFloat(opp.profit_potential_usd).toFixed(2)}
                </td>
                <td>${parseFloat(opp.steam_price).toFixed(2)}</td>
                <td>${parseFloat(opp.csfloat_price).toFixed(2)}</td>
                <td>{getDirectionBadge(opp.direction)}</td>
                <td>{opp.steam_volume_24h || 0}</td>
                <td className="date-cell">
                  {format(new Date(opp.detected_at), 'MMM d, HH:mm')}
                </td>
                <td>
                  <Link
                    to={`/opportunity/${opp.id}`}
                    className="btn-link"
                  >
                    View Details
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default OpportunityTable;

