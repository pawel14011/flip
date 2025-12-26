const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Skin = sequelize.define('Skin', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
    index: true
  },
  weapon: {
    type: DataTypes.STRING(100),
    allowNull: false,
    index: true
  },
  rarity: {
    type: DataTypes.ENUM('Consumer Grade', 'Industrial Grade', 'Mil-Spec Grade', 'Restricted', 'Classified', 'Covert', 'Contraband'),
    allowNull: true
  },
  steam_market_hash_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
    index: true
  },
  csfloat_id: {
    type: DataTypes.STRING(100),
    allowNull: true,
    index: true
  },
  image_url: {
    type: DataTypes.STRING(500),
    allowNull: true
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
}, {
  tableName: 'skins',
  indexes: [
    { fields: ['name'] },
    { fields: ['weapon'] },
    { fields: ['steam_market_hash_name'] }
  ]
});

module.exports = Skin;

