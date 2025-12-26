const axios = require('axios');
const logger = require('../utils/logger');
const cache = require('../config/redis');

const CSFLOAT_API_URL = 'https://csfloat.com/api/v1';
const CSFLOAT_FEE_PERCENTAGE = 0.02; // 2%
const RATE_LIMIT_DELAY = 100; // ms between requests

let lastRequestTime = 0;
let apiKey = process.env.CSFLOAT_API_KEY || null;

// Rate limiting helper
async function rateLimit() {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  if (timeSinceLastRequest < RATE_LIMIT_DELAY) {
    await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_DELAY - timeSinceLastRequest));
  }
  lastRequestTime = Date.now();
}

// Get headers with optional API key
function getHeaders() {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Accept': 'application/json'
  };
  
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }
  
  return headers;
}

// Get listings for a specific item
async function getListings(marketHashName, wear = null, retries = 3) {
  const cacheKey = `csfloat:listings:${marketHashName}:${wear || 'all'}`;
  
  // Check cache first
  const cached = await cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await rateLimit();
      
      const params = {
        market_hash_name: marketHashName,
        limit: 50,
        sort_by: 'price',
        order: 'asc'
      };
      
      if (wear) {
        params.wear = wear;
      }

      const response = await axios.get(`${CSFLOAT_API_URL}/listings`, {
        params: params,
        headers: getHeaders(),
        timeout: 10000
      });

      if (response.status === 200 && response.data) {
        const listings = response.data.results || [];
        
        if (listings.length > 0) {
          // Get lowest price listing
          const lowestListing = listings[0];
          const price = parseFloat(lowestListing.price);
          const priceAfterFee = price * (1 + CSFLOAT_FEE_PERCENTAGE);
          
          const result = {
            price: price,
            priceAfterFee: priceAfterFee,
            listingsCount: listings.length,
            lowestListing: {
              id: lowestListing.id,
              float: lowestListing.float_value,
              wear: lowestListing.wear,
              price: price
            },
            currency: 'USD',
            source: 'csfloat',
            timestamp: new Date()
          };

          // Cache for 5 minutes
          await cache.set(cacheKey, result, 5 * 60 * 1000);
          return result;
        }
      }
    } catch (error) {
      logger.error(`CSFloat API error (attempt ${attempt}/${retries}):`, error.message);
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      } else {
        throw error;
      }
    }
  }

  return null;
}

// Get item info by market hash name
async function getItemInfo(marketHashName, retries = 3) {
  const cacheKey = `csfloat:item:${marketHashName}`;
  
  const cached = await cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await rateLimit();
      
      const response = await axios.get(`${CSFLOAT_API_URL}/items`, {
        params: {
          market_hash_name: marketHashName,
          limit: 1
        },
        headers: getHeaders(),
        timeout: 10000
      });

      if (response.status === 200 && response.data && response.data.results) {
        const item = response.data.results[0];
        const result = {
          id: item.id,
          marketHashName: item.market_hash_name,
          name: item.name,
          weapon: item.weapon,
          rarity: item.rarity,
          imageUrl: item.image_url
        };

        await cache.set(cacheKey, result, 30 * 60 * 1000); // Cache for 30 minutes
        return result;
      }
    } catch (error) {
      logger.error(`CSFloat item info error (attempt ${attempt}/${retries}):`, error.message);
      if (attempt < retries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      } else {
        throw error;
      }
    }
  }

  return null;
}

// Search items
async function searchItems(query, limit = 50, retries = 3) {
  const cacheKey = `csfloat:search:${query}:${limit}`;
  
  const cached = await cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await rateLimit();
      
      const response = await axios.get(`${CSFLOAT_API_URL}/items`, {
        params: {
          market_hash_name: query,
          limit: limit
        },
        headers: getHeaders(),
        timeout: 10000
      });

      if (response.status === 200 && response.data) {
        const result = {
          items: response.data.results || [],
          total: response.data.count || 0
        };

        await cache.set(cacheKey, result, 10 * 60 * 1000);
        return result;
      }
    } catch (error) {
      logger.error(`CSFloat search error (attempt ${attempt}/${retries}):`, error.message);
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
  getListings,
  getItemInfo,
  searchItems,
  CSFLOAT_FEE_PERCENTAGE
};

