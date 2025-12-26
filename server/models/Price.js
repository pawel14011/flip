const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Price = sequelize.define('Price', {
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
  source: {
    type: DataTypes.ENUM('steam', 'csfloat'),
    allowNull: false,
    index: true
  },
  price_usd: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  price_after_fee_usd: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  volume_24h: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 0
  },
  listings_count: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 0
  },
  wear: {
    type: DataTypes.ENUM('Factory New', 'Minimal Wear', 'Field-Tested', 'Well-Worn', 'Battle-Scarred'),
    allowNull: true
  },
  float_value: {
    type: DataTypes.DECIMAL(8, 6),
    allowNull: true
  },
  metadata: {
    type: DataTypes.JSON,
    allowNull: true
  }
}, {
  tableName: 'prices',
  indexes: [
    { fields: ['skin_id'] },
    { fields: ['source'] },
    { fields: ['created_at'] },
    { fields: ['skin_id', 'source', 'created_at'] }
  ]
});

module.exports = Price;

