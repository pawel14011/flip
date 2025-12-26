const { Skin, Price } = require('../models');
const steamService = require('./steamService');
const csfloatService = require('./csfloatService');
const logger = require('../utils/logger');

const MIN_VOLUME_FOR_TRACKING = 10; // Minimum volume to track a skin
const MAX_SKINS_TO_DISCOVER = 200; // Maximum skins to discover per run

/**
 * Discover popular skins from Steam Market
 * Searches for skins with high volume and trading activity
 */
async function discoverSkinsFromSteam(limit = 100) {
  try {
    logger.info(`Discovering skins from Steam Market (limit: ${limit})...`);
    
    const discoveredSkins = [];
    const popularQueries = [
      '', // All items
      'AK-47',
      'AWP',
      'M4A4',
      'M4A1-S',
      'Glock-18',
      'USP-S',
      'Desert Eagle',
      'AUG',
      'SG 553',
      'FAMAS',
      'Galil',
      'P250',
      'Five-SeveN',
      'Tec-9',
      'CZ75',
      'P2000',
      'Karambit',
      'Huntsman Knife',
      'Butterfly Knife'
    ];

    for (const query of popularQueries) {
      try {
        // Get items from Steam
        const searchResult = await steamService.searchItems(query, 0, 50);
        
        if (searchResult && searchResult.items) {
          for (const item of searchResult.items) {
            // Only track items with sufficient volume
            if (item.volume >= MIN_VOLUME_FOR_TRACKING) {
              // Check if we already have this skin
              const existingSkin = await Skin.findOne({
                where: { 
                  steam_market_hash_name: item.marketHashName 
                }
              });

              if (!existingSkin) {
                // Try to get more info from CSFloat
                const csfloatInfo = await csfloatService.getItemInfo(item.marketHashName);
                
                // Extract weapon and rarity from name or CSFloat
                const weapon = extractWeaponFromName(item.name) || csfloatInfo?.weapon || 'Unknown';
                const rarity = csfloatInfo?.rarity || null;

                // Create skin in database
                const [skin, created] = await Skin.findOrCreate({
                  where: { steam_market_hash_name: item.marketHashName },
                  defaults: {
                    name: item.name,
                    weapon: weapon,
                    rarity: rarity,
                    steam_market_hash_name: item.marketHashName,
                    csfloat_id: csfloatInfo?.id || null,
                    image_url: csfloatInfo?.imageUrl || null,
                    active: true
                  }
                });

                if (created) {
                  discoveredSkins.push(skin);
                  logger.info(`Discovered new skin: ${skin.name} (Volume: ${item.volume})`);
                }

                // Rate limiting
                await new Promise(resolve => setTimeout(resolve, 300));
              }

              if (discoveredSkins.length >= limit) {
                break;
              }
            }
          }
        }

        // Rate limiting between queries
        await new Promise(resolve => setTimeout(resolve, 500));
        
        if (discoveredSkins.length >= limit) {
          break;
        }
      } catch (error) {
        logger.error(`Error discovering skins for query "${query}":`, error.message);
        continue;
      }
    }

    logger.info(`Discovered ${discoveredSkins.length} new skins from Steam`);
    return discoveredSkins;

  } catch (error) {
    logger.error('Error in discoverSkinsFromSteam:', error);
    throw error;
  }
}

/**
 * Discover skins from CSFloat API
 */
async function discoverSkinsFromCSFloat(limit = 100) {
  try {
    logger.info(`Discovering skins from CSFloat (limit: ${limit})...`);
    
    const discoveredSkins = [];
    
    // Popular weapon types to search
    const weaponTypes = [
      'AK-47',
      'AWP',
      'M4A4',
      'M4A1-S',
      'Glock-18',
      'USP-S',
      'Desert Eagle'
    ];

    for (const weapon of weaponTypes) {
      try {
        const searchResult = await csfloatService.searchItems(weapon, 50);
        
        if (searchResult && searchResult.items) {
          for (const item of searchResult.items) {
            // Check if we already have this skin
            const existingSkin = await Skin.findOne({
              where: { 
                steam_market_hash_name: item.market_hash_name 
              }
            });

            if (!existingSkin) {
              // Get price from Steam to check volume
              const steamPrice = await steamService.getPriceOverview(item.market_hash_name);
              
              // Only track if Steam has sufficient volume
              if (steamPrice && steamPrice.volume24h >= MIN_VOLUME_FOR_TRACKING) {
                const [skin, created] = await Skin.findOrCreate({
                  where: { steam_market_hash_name: item.market_hash_name },
                  defaults: {
                    name: item.name || item.market_hash_name,
                    weapon: item.weapon || weapon,
                    rarity: item.rarity || null,
                    steam_market_hash_name: item.market_hash_name,
                    csfloat_id: item.id || null,
                    image_url: item.image_url || null,
                    active: true
                  }
                });

                if (created) {
                  discoveredSkins.push(skin);
                  logger.info(`Discovered new skin from CSFloat: ${skin.name}`);
                }
              }

              if (discoveredSkins.length >= limit) {
                break;
              }
            }

            // Rate limiting
            await new Promise(resolve => setTimeout(resolve, 200));
          }
        }

        // Rate limiting between weapon types
        await new Promise(resolve => setTimeout(resolve, 500));
        
        if (discoveredSkins.length >= limit) {
          break;
        }
      } catch (error) {
        logger.error(`Error discovering skins for weapon "${weapon}":`, error.message);
        continue;
      }
    }

    logger.info(`Discovered ${discoveredSkins.length} new skins from CSFloat`);
    return discoveredSkins;

  } catch (error) {
    logger.error('Error in discoverSkinsFromCSFloat:', error);
    throw error;
  }
}

/**
 * Auto-discover and scan for opportunities
 * This is the main function that should be called periodically
 */
async function autoDiscoverAndScan() {
  try {
    logger.info('Starting auto-discovery and scan...');

    // Step 1: Discover new skins from both sources
    const steamSkins = await discoverSkinsFromSteam(MAX_SKINS_TO_DISCOVER / 2);
    const csfloatSkins = await discoverSkinsFromCSFloat(MAX_SKINS_TO_DISCOVER / 2);

    logger.info(`Total new skins discovered: ${steamSkins.length + csfloatSkins.length}`);

    // Step 2: Scan all active skins for opportunities
    const opportunityService = require('./opportunityService');
    const opportunities = await opportunityService.scanAllOpportunities();

    logger.info(`Auto-discovery and scan completed. Found ${opportunities.length} opportunities.`);

    return {
      newSkins: steamSkins.length + csfloatSkins.length,
      opportunities: opportunities.length,
      opportunitiesList: opportunities
    };

  } catch (error) {
    logger.error('Error in autoDiscoverAndScan:', error);
    throw error;
  }
}

/**
 * Extract weapon name from skin name
 */
function extractWeaponFromName(name) {
  const weapons = [
    'AK-47', 'AWP', 'M4A4', 'M4A1-S', 'M4A1', 'Glock-18', 'USP-S', 'USP',
    'Desert Eagle', 'AUG', 'SG 553', 'FAMAS', 'Galil', 'P250', 'Five-SeveN',
    'Tec-9', 'CZ75', 'P2000', 'Karambit', 'Huntsman Knife', 'Butterfly Knife',
    'Bayonet', 'Flip Knife', 'Gut Knife', 'Shadow Daggers', 'Bowie Knife',
    'Falchion Knife', 'Navaja Knife', 'Stiletto Knife', 'Talon Knife', 'Ursus Knife'
  ];

  for (const weapon of weapons) {
    if (name.includes(weapon)) {
      return weapon;
    }
  }

  return null;
}

/**
 * Scan market for skins with opportunities (without adding to DB)
 * This finds skins that have good spreads but aren't tracked yet
 */
async function scanMarketForOpportunities(limit = 50) {
  try {
    logger.info(`Scanning market for opportunities (limit: ${limit})...`);
    
    const opportunities = [];
    
    // Search popular items
    const searchResult = await steamService.searchItems('', 0, limit * 2);
    
    if (searchResult && searchResult.items) {
      for (const item of searchResult.items) {
        try {
          // Only check items with good volume
          if (item.volume < MIN_VOLUME_FOR_TRACKING) {
            continue;
          }

          // Get prices from both sources
          const steamPrice = await steamService.getPriceOverview(item.marketHashName);
          const csfloatPrice = await csfloatService.getListings(item.marketHashName);

          if (steamPrice && csfloatPrice && steamPrice.volume24h >= 5) {
            const steamAfterFee = steamPrice.priceAfterFee;
            const csfloatAfterFee = csfloatPrice.priceAfterFee;
            
            const higher = Math.max(steamAfterFee, csfloatAfterFee);
            const lower = Math.min(steamAfterFee, csfloatAfterFee);
            const spread = ((higher - lower) / lower) * 100;

            // If spread is good, add to opportunities
            if (spread >= 8) {
              opportunities.push({
                name: item.name,
                marketHashName: item.marketHashName,
                steamPrice: steamPrice.price,
                steamPriceAfterFee: steamAfterFee,
                csfloatPrice: csfloatPrice.price,
                csfloatPriceAfterFee: csfloatAfterFee,
                spread: spread,
                profit: Math.abs(csfloatAfterFee - steamAfterFee),
                direction: steamAfterFee < csfloatAfterFee 
                  ? 'buy_steam_sell_csfloat' 
                  : 'buy_csfloat_sell_steam',
                volume: steamPrice.volume24h
              });

              if (opportunities.length >= limit) {
                break;
              }
            }
          }

          // Rate limiting
          await new Promise(resolve => setTimeout(resolve, 500));
        } catch (error) {
          logger.error(`Error scanning item ${item.name}:`, error.message);
          continue;
        }
      }
    }

    logger.info(`Found ${opportunities.length} potential opportunities in market scan`);
    return opportunities;

  } catch (error) {
    logger.error('Error in scanMarketForOpportunities:', error);
    throw error;
  }
}

module.exports = {
  discoverSkinsFromSteam,
  discoverSkinsFromCSFloat,
  autoDiscoverAndScan,
  scanMarketForOpportunities,
  extractWeaponFromName
};

