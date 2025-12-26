const express = require('express');
const router = express.Router();
const { Price, Skin } = require('../models');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

// Get price history for a skin
router.get('/skin/:skinId', async (req, res, next) => {
  try {
    const { skinId } = req.params;
    const { source, limit = 100, days = 7 } = req.query;

    const where = {
      skin_id: skinId
    };

    if (source) {
      where.source = source;
    }

    if (days) {
      const dateLimit = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);
      where.created_at = {
        [Op.gte]: dateLimit
      };
    }

    const prices = await Price.findAll({
      where,
      include: [{
        model: Skin,
        as: 'skin',
        attributes: ['id', 'name', 'weapon']
      }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit)
    });

    res.json(prices);
  } catch (error) {
    logger.error('Error fetching price history:', error);
    next(error);
  }
});

// Get latest prices for all skins
router.get('/latest', async (req, res, next) => {
  try {
    const { source } = req.query;

    const where = {};
    if (source) {
      where.source = source;
    }

    // Get latest price for each skin
    const prices = await Price.findAll({
      where,
      include: [{
        model: Skin,
        as: 'skin',
        attributes: ['id', 'name', 'weapon', 'rarity']
      }],
      order: [['created_at', 'DESC']],
      group: ['skin_id', 'source'],
      limit: 1000
    });

    res.json(prices);
  } catch (error) {
    logger.error('Error fetching latest prices:', error);
    next(error);
  }
});

module.exports = router;

