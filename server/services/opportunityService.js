const { Skin, Price, Opportunity } = require('../models');
const { Op } = require('sequelize');
const steamService = require('./steamService');
const csfloatService = require('./csfloatService');
const logger = require('../utils/logger');

const MIN_SPREAD_PERCENTAGE = 8.0; // Minimum 8% spread
const MIN_STEAM_VOLUME = 5; // Minimum volume on Steam for opportunity

// Calculate spread percentage
function calculateSpread(price1, price2) {
  if (!price1 || !price2 || price1 <= 0 || price2 <= 0) {
    return 0;
  }
  const higher = Math.max(price1, price2);
  const lower = Math.min(price1, price2);
  return ((higher - lower) / lower) * 100;
}

// Detect opportunities for a single skin
async function detectOpportunity(skin) {
  try {
    // Get latest prices from both sources
    const steamPriceData = await steamService.getPriceOverview(skin.steam_market_hash_name);
    const csfloatPriceData = await csfloatService.getListings(skin.steam_market_hash_name);

    if (!steamPriceData || !csfloatPriceData) {
      return null;
    }

    // Check if Steam has sufficient volume
    if (steamPriceData.volume24h < MIN_STEAM_VOLUME) {
      return null;
    }

    const steamPriceAfterFee = steamPriceData.priceAfterFee;
    const csfloatPriceAfterFee = csfloatPriceData.priceAfterFee;

    // Calculate spread
    const spread = calculateSpread(steamPriceAfterFee, csfloatPriceAfterFee);

    // Check if spread meets minimum threshold
    if (spread < MIN_SPREAD_PERCENTAGE) {
      return null;
    }

    // Determine direction
    let direction;
    let profitPotential;
    
    if (steamPriceAfterFee < csfloatPriceAfterFee) {
      // Buy on Steam, sell on CSFloat
      direction = 'buy_steam_sell_csfloat';
      profitPotential = csfloatPriceAfterFee - steamPriceAfterFee;
    } else {
      // Buy on CSFloat, sell on Steam
      direction = 'buy_csfloat_sell_steam';
      profitPotential = steamPriceAfterFee - csfloatPriceAfterFee;
    }

    // Save prices to database
    await Price.create({
      skin_id: skin.id,
      source: 'steam',
      price_usd: steamPriceData.price,
      price_after_fee_usd: steamPriceAfterFee,
      volume_24h: steamPriceData.volume24h,
      metadata: { raw: steamPriceData }
    });

    await Price.create({
      skin_id: skin.id,
      source: 'csfloat',
      price_usd: csfloatPriceData.price,
      price_after_fee_usd: csfloatPriceAfterFee,
      listings_count: csfloatPriceData.listingsCount,
      metadata: { raw: csfloatPriceData }
    });

    // Check if opportunity already exists
    const existingOpportunity = await Opportunity.findOne({
      where: {
        skin_id: skin.id,
        status: 'active'
      },
      order: [['detected_at', 'DESC']]
    });

    if (existingOpportunity) {
      // Update existing opportunity if spread changed significantly
      const spreadDiff = Math.abs(existingOpportunity.spread_percentage - spread);
      if (spreadDiff > 1.0) {
        await existingOpportunity.update({
          steam_price: steamPriceData.price,
          steam_price_after_fee: steamPriceAfterFee,
          csfloat_price: csfloatPriceData.price,
          csfloat_price_after_fee: csfloatPriceAfterFee,
          spread_percentage: spread,
          profit_potential_usd: profitPotential,
          direction: direction,
          steam_volume_24h: steamPriceData.volume24h,
          metadata: {
            steam: steamPriceData,
            csfloat: csfloatPriceData
          }
        });
        return existingOpportunity;
      }
      return existingOpportunity;
    }

    // Create new opportunity
    const opportunity = await Opportunity.create({
      skin_id: skin.id,
      steam_price: steamPriceData.price,
      steam_price_after_fee: steamPriceAfterFee,
      csfloat_price: csfloatPriceData.price,
      csfloat_price_after_fee: csfloatPriceAfterFee,
      spread_percentage: spread,
      profit_potential_usd: profitPotential,
      direction: direction,
      steam_volume_24h: steamPriceData.volume24h,
      status: 'active',
      metadata: {
        steam: steamPriceData,
        csfloat: csfloatPriceData
      }
    });

    logger.info(`New opportunity detected: ${skin.name} - ${spread.toFixed(2)}% spread`);
    return opportunity;

  } catch (error) {
    logger.error(`Error detecting opportunity for skin ${skin.id}:`, error);
    return null;
  }
}

// Scan all active skins for opportunities
async function scanAllOpportunities() {
  try {
    const skins = await Skin.findAll({
      where: { active: true },
      limit: 100 // Process in batches
    });

    logger.info(`Scanning ${skins.length} skins for opportunities...`);

    const opportunities = [];
    for (const skin of skins) {
      const opportunity = await detectOpportunity(skin);
      if (opportunity) {
        opportunities.push(opportunity);
      }
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    // Expire old opportunities (older than 1 hour)
    await Opportunity.update(
      { status: 'expired' },
      {
        where: {
          status: 'active',
          detected_at: {
            [Op.lt]: new Date(Date.now() - 60 * 60 * 1000)
          }
        }
      }
    );

    logger.info(`Found ${opportunities.length} opportunities`);
    return opportunities;

  } catch (error) {
    logger.error('Error scanning opportunities:', error);
    throw error;
  }
}

// Get active opportunities
async function getActiveOpportunities(filters = {}) {
  const {
    minSpread,
    maxSpread,
    minProfit,
    direction,
    weapon,
    limit = 50,
    offset = 0,
    sortBy = 'spread_percentage',
    sortOrder = 'DESC'
  } = filters;

  const where = {
    status: 'active'
  };

  if (minSpread !== undefined) {
    where.spread_percentage = {
      [Op.gte]: minSpread
    };
  }

  if (maxSpread !== undefined) {
    where.spread_percentage = {
      ...where.spread_percentage,
      [Op.lte]: maxSpread
    };
  }

  if (minProfit !== undefined) {
    where.profit_potential_usd = {
      [Op.gte]: minProfit
    };
  }

  if (direction) {
    where.direction = direction;
  }

  const include = [{
    model: Skin,
    as: 'skin',
    attributes: ['id', 'name', 'weapon', 'rarity', 'image_url'],
    ...(weapon && { where: { weapon } })
  }];

  const opportunities = await Opportunity.findAndCountAll({
    where,
    include,
    limit: parseInt(limit),
    offset: parseInt(offset),
    order: [[sortBy, sortOrder]],
    distinct: true
  });

  return {
    opportunities: opportunities.rows,
    total: opportunities.count,
    limit: parseInt(limit),
    offset: parseInt(offset)
  };
}

module.exports = {
  detectOpportunity,
  scanAllOpportunities,
  getActiveOpportunities,
  MIN_SPREAD_PERCENTAGE,
  MIN_STEAM_VOLUME
};

