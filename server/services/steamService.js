const axios = require('axios');
const logger = require('../utils/logger');
const cache = require('../config/redis');

const STEAM_BASE_URL = 'https://steamcommunity.com/market';
const STEAM_API_URL = 'https://steamcommunity.com/market/search/render';
const RATE_LIMIT_DELAY = 200; // ms between requests
const STEAM_FEE_PERCENTAGE = 0.15; // 15%

let lastRequestTime = 0;

// Rate limiting helper
async function rateLimit() {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < RATE_LIMIT_DELAY) {
    await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY - timeSinceLastRequest));
  }
  lastRequestTime = Date.now();
}

// Get price overview for a specific item
async function getPriceOverview(marketHashName, retries = 3) {
  const cacheKey = `steam:price:${marketHashName}`;
  
  // Check cache first
  const cached = await cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await rateLimit();
      
      const url = `${STEAM_BASE_URL}/priceoverview`;
      const response = await axios.get(url, {
        params: {
          appid: 730, // CS2 app ID
          currency: 1, // USD
          market_hash_name: marketHashName
        },
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      });

      if (response.status === 200 && response.data) {
        const data = response.data;
        
        // Parse price from string like "$12.34"
        const parsePrice = (priceStr) => {
          if (!priceStr) return null;
          const match = priceStr.match(/\$?([\d,]+\.?\d*)/);
          return match ? parseFloat(match[1].replace(/,/g, '')) : null;
        };

        const lowestPrice = parsePrice(data.lowest_price);
        const volume = data.volume ? parseInt(data.volume.replace(/,/g, '')) : 0;
        
        if (lowestPrice) {
          const priceAfterFee = lowestPrice * (1 - STEAM_FEE_PERCENTAGE);
          
          const result = {
            price: lowestPrice,
            priceAfterFee: priceAfterFee,
            volume24h: volume,
            currency: 'USD',
            source: 'steam',
            timestamp: new Date()
          };

          // Cache for 5 minutes
          await cache.set(cacheKey, result, 5 * 60 * 1000);
          return result;
        }
      }
    } catch (error) {
      logger.error(`Steam API error (attempt ${attempt}/${retries}):`, error.message);
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      } else {
        throw error;
      }
    }
  }

  return null;
}

// Search for items (used for discovering skins)
async function searchItems(query, start = 0, count = 10, retries = 3) {
  const cacheKey = `steam:search:${query}:${start}:${count}`;
  
  const cached = await cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await rateLimit();
      
      const response = await axios.get(STEAM_API_URL, {
        params: {
          query: query,
          start: start,
          count: count,
          search_descriptions: 0,
          sort_column: 'price',
          sort_dir: 'asc',
          appid: 730,
          norender: 1
        },
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        },
        timeout: 10000
      });

      if (response.status === 200 && response.data && response.data.results) {
        const results = response.data.results.map(item => ({
          name: item.name,
          marketHashName: item.asset_description.market_hash_name,
          price: parseFloat(item.sell_price_text.replace(/[^0-9.]/g, '')) / 100,
          volume: item.sell_listings || 0
        }));

        const result = {
          items: results,
          total: response.data.total_count || 0
        };

        await cache.set(cacheKey, result, 10 * 60 * 1000);
        return result;
      }
    } catch (error) {
      logger.error(`Steam search error (attempt ${attempt}/${retries}):`, error.message);
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      } else {
        throw error;
      }
    }
  }

  return { items: [], total: 0 };
}

module.exports = {
  getPriceOverview,
  searchItems,
  STEAM_FEE_PERCENTAGE
};

