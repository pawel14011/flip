const express = require('express');
const router = express.Router();
const { Skin, Price, Opportunity } = require('../models');
const logger = require('../utils/logger');

// Get application diagnostics
router.get('/', async (req, res, next) => {
  try {
    const stats = {
      database: {
        connected: false,
        skins: 0,
        prices: 0,
        opportunities: 0,
        activeOpportunities: 0
      },
      timestamp: new Date().toISOString()
    };

    try {
      // Test database connection
      await require('../config/database').sequelize.authenticate();
      stats.database.connected = true;

      // Get counts
      stats.database.skins = await Skin.count();
      stats.database.prices = await Price.count();
      stats.database.opportunities = await Opportunity.count();
      stats.database.activeOpportunities = await Opportunity.count({ where: { status: 'active' } });

      // Get recent data
      const recentSkins = await Skin.findAll({
        limit: 5,
        order: [['created_at', 'DESC']],
        attributes: ['id', 'name', 'weapon', 'active']
      });

      const recentPrices = await Price.findAll({
        limit: 5,
        order: [['created_at', 'DESC']],
        include: [{
          model: Skin,
          as: 'skin',
          attributes: ['name']
        }],
        attributes: ['id', 'source', 'price_usd', 'created_at']
      });

      const recentOpportunities = await Opportunity.findAll({
        limit: 5,
        where: { status: 'active' },
        order: [['detected_at', 'DESC']],
        include: [{
          model: Skin,
          as: 'skin',
          attributes: ['name']
        }],
        attributes: ['id', 'spread_percentage', 'profit_potential_usd', 'detected_at']
      });

      stats.recent = {
        skins: recentSkins,
        prices: recentPrices,
        opportunities: recentOpportunities
      };

    } catch (dbError) {
      stats.database.error = dbError.message;
      logger.error('Database diagnostic error:', dbError);
    }

    res.json(stats);
  } catch (error) {
    logger.error('Error getting diagnostics:', error);
    next(error);
  }
});

module.exports = router;

