const express = require('express');
const router = express.Router();
const opportunityService = require('../services/opportunityService');
const logger = require('../utils/logger');

// Get all active opportunities with filters
router.get('/', async (req, res, next) => {
  try {
    const filters = {
      minSpread: req.query.minSpread ? parseFloat(req.query.minSpread) : undefined,
      maxSpread: req.query.maxSpread ? parseFloat(req.query.maxSpread) : undefined,
      minProfit: req.query.minProfit ? parseFloat(req.query.minProfit) : undefined,
      direction: req.query.direction,
      weapon: req.query.weapon,
      limit: req.query.limit || 50,
      offset: req.query.offset || 0,
      sortBy: req.query.sortBy || 'spread_percentage',
      sortOrder: req.query.sortOrder || 'DESC'
    };

    const result = await opportunityService.getActiveOpportunities(filters);
    res.json(result);
  } catch (error) {
    logger.error('Error fetching opportunities:', error);
    next(error);
  }
});

// Get opportunity by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { Opportunity, Skin } = require('../models');
    const opportunity = await Opportunity.findByPk(req.params.id, {
      include: [{
        model: Skin,
        as: 'skin'
      }]
    });

    if (!opportunity) {
      return res.status(404).json({ error: 'Opportunity not found' });
    }

    res.json(opportunity);
  } catch (error) {
    logger.error('Error fetching opportunity:', error);
    next(error);
  }
});

// Trigger manual scan (only existing skins)
router.post('/scan', async (req, res, next) => {
  try {
    const opportunities = await opportunityService.scanAllOpportunities();
    res.json({
      message: 'Scan completed',
      opportunitiesFound: opportunities.length,
      opportunities
    });
  } catch (error) {
    logger.error('Error scanning opportunities:', error);
    next(error);
  }
});

// Auto-discover new skins and scan for opportunities
router.post('/auto-discover', async (req, res, next) => {
  try {
    const skinDiscoveryService = require('../services/skinDiscoveryService');
    const result = await skinDiscoveryService.autoDiscoverAndScan();
    
    res.json({
      message: 'Auto-discovery and scan completed',
      newSkins: result.newSkins,
      opportunitiesFound: result.opportunities,
      opportunities: result.opportunitiesList
    });
  } catch (error) {
    logger.error('Error in auto-discovery:', error);
    next(error);
  }
});

// Scan market for opportunities without adding to DB
router.post('/scan-market', async (req, res, next) => {
  try {
    const skinDiscoveryService = require('../services/skinDiscoveryService');
    const limit = req.body.limit || 50;
    const opportunities = await skinDiscoveryService.scanMarketForOpportunities(limit);
    
    res.json({
      message: 'Market scan completed',
      opportunitiesFound: opportunities.length,
      opportunities
    });
  } catch (error) {
    logger.error('Error scanning market:', error);
    next(error);
  }
});

module.exports = router;

