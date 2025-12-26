const Skin = require('./Skin');
const Price = require('./Price');
const Opportunity = require('./Opportunity');

// Define associations
Skin.hasMany(Price, { foreignKey: 'skin_id', as: 'prices' });
Price.belongsTo(Skin, { foreignKey: 'skin_id', as: 'skin' });

Skin.hasMany(Opportunity, { foreignKey: 'skin_id', as: 'opportunities' });
Opportunity.belongsTo(Skin, { foreignKey: 'skin_id', as: 'skin' });

module.exports = {
  Skin,
  Price,
  Opportunity
};

