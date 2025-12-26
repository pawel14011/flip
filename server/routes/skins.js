const express = require('express');
const router = express.Router();
const { Skin, Price, Opportunity } = require('../models');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

// Get all skins with filters
router.get('/', async (req, res, next) => {
  try {
    const {
      weapon,
      rarity,
      search,
      active,
      limit = 50,
      offset = 0
    } = req.query;

    const where = {};
    
    if (weapon) {
      where.weapon = weapon;
    }
    
    if (rarity) {
      where.rarity = rarity;
    }
    
    if (active !== undefined) {
      where.active = active === 'true';
    }
    
    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { steam_market_hash_name: { [Op.like]: `%${search}%` } }
      ];
    }

    const skins = await Skin.findAndCountAll({
      where,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['name', 'ASC']]
    });

    res.json({
      skins: skins.rows,
      total: skins.count,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    logger.error('Error fetching skins:', error);
    next(error);
  }
});

// Get skin by ID with price history
router.get('/:id', async (req, res, next) => {
  try {
    const skin = await Skin.findByPk(req.params.id, {
      include: [
        {
          model: Price,
          as: 'prices',
          limit: 100,
          order: [['created_at', 'DESC']]
        },
        {
          model: Opportunity,
          as: 'opportunities',
          limit: 10,
          order: [['detected_at', 'DESC']]
        }
      ]
    });

    if (!skin) {
      return res.status(404).json({ error: 'Skin not found' });
    }

    res.json(skin);
  } catch (error) {
    logger.error('Error fetching skin:', error);
    next(error);
  }
});

// Create or update skin
router.post('/', async (req, res, next) => {
  try {
    const { name, weapon, rarity, steam_market_hash_name, csfloat_id, image_url } = req.body;

    const [skin, created] = await Skin.findOrCreate({
      where: { name },
      defaults: {
        weapon,
        rarity,
        steam_market_hash_name: steam_market_hash_name || name,
        csfloat_id,
        image_url,
        active: true
      }
    });

    if (!created) {
      await skin.update({
        weapon,
        rarity,
        steam_market_hash_name: steam_market_hash_name || skin.steam_market_hash_name,
        csfloat_id: csfloat_id || skin.csfloat_id,
        image_url: image_url || skin.image_url
      });
    }

    res.status(created ? 201 : 200).json(skin);
  } catch (error) {
    logger.error('Error creating/updating skin:', error);
    next(error);
  }
});

// Auto-discover skins from external APIs
router.post('/discover', async (req, res, next) => {
  try {
    const skinDiscoveryService = require('../services/skinDiscoveryService');
    const { source, limit } = req.body;
    
    let discoveredSkins = [];
    
    if (source === 'steam' || !source) {
      const steamSkins = await skinDiscoveryService.discoverSkinsFromSteam(limit || 100);
      discoveredSkins = discoveredSkins.concat(steamSkins);
    }
    
    if (source === 'csfloat' || !source) {
      const csfloatSkins = await skinDiscoveryService.discoverSkinsFromCSFloat(limit || 100);
      discoveredSkins = discoveredSkins.concat(csfloatSkins);
    }
    
    res.json({
      message: 'Skin discovery completed',
      discovered: discoveredSkins.length,
      skins: discoveredSkins
    });
  } catch (error) {
    logger.error('Error discovering skins:', error);
    next(error);
  }
});

module.exports = router;

