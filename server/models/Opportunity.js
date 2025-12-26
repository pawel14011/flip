const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Opportunity = sequelize.define('Opportunity', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  skin_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'skins',
      key: 'id'
    },
    index: true
  },
  steam_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  steam_price_after_fee: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  csfloat_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  csfloat_price_after_fee: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  spread_percentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false
  },
  profit_potential_usd: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  direction: {
    type: DataTypes.ENUM('buy_steam_sell_csfloat', 'buy_csfloat_sell_steam'),
    allowNull: false
  },
  steam_volume_24h: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 0
  },
  status: {
    type: DataTypes.ENUM('active', 'expired', 'closed'),
    defaultValue: 'active',
    index: true
  },
  detected_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    index: true
  },
  metadata: {
    type: DataTypes.JSON,
    allowNull: true
  }
}, {
  tableName: 'opportunities',
  indexes: [
    { fields: ['skin_id'] },
    { fields: ['status'] },
    { fields: ['spread_percentage'] },
    { fields: ['detected_at'] },
    { fields: ['status', 'spread_percentage'] }
  ]
});

module.exports = Opportunity;

