const redis = require('redis');
const logger = require('../utils/logger');

let redisClient = null;

if (process.env.REDIS_URL) {
  redisClient = redis.createClient({
    url: process.env.REDIS_URL
  });
  
  redisClient.on('error', (err) => {
    logger.error('Redis Client Error:', err);
  });
  
  redisClient.on('connect', () => {
    logger.info('Redis Client Connected');
  });
  
  redisClient.connect().catch(console.error);
} else {
  logger.warn('Redis URL not provided, using in-memory cache');
}

// In-memory cache fallback
const memoryCache = new Map();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

class Cache {
  async get(key) {
    if (redisClient && redisClient.isReady) {
      try {
        const value = await redisClient.get(key);
        return value ? JSON.parse(value) : null;
      } catch (error) {
        logger.error('Redis get error:', error);
        return this.getFromMemory(key);
      }
    }
    return this.getFromMemory(key);
  }

  async set(key, value, ttl = CACHE_TTL) {
    if (redisClient && redisClient.isReady) {
      try {
        await redisClient.setEx(key, Math.floor(ttl / 1000), JSON.stringify(value));
        return;
      } catch (error) {
        logger.error('Redis set error:', error);
      }
    }
    this.setInMemory(key, value, ttl);
  }

  async del(key) {
    if (redisClient && redisClient.isReady) {
      try {
        await redisClient.del(key);
        return;
      } catch (error) {
        logger.error('Redis del error:', error);
      }
    }
    memoryCache.delete(key);
  }

  getFromMemory(key) {
    const item = memoryCache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiry) {
      memoryCache.delete(key);
      return null;
    }
    return item.value;
  }

  setInMemory(key, value, ttl) {
    memoryCache.set(key, {
      value,
      expiry: Date.now() + ttl
    });
  }
}

module.exports = new Cache();

