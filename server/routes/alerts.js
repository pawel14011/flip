const express = require('express');
const router = express.Router();
const alertService = require('../services/alertService');
const logger = require('../utils/logger');

// Test Discord webhook
router.post('/test/discord', async (req, res, next) => {
  try {
    const { webhookUrl } = req.body;
    
    if (!webhookUrl) {
      return res.status(400).json({ error: 'webhookUrl is required' });
    }

    // Create a test opportunity object
    const testOpportunity = {
      id: 999,
      spread_percentage: 12.5,
      profit_potential_usd: 15.50,
      direction: 'buy_steam_sell_csfloat',
      steam_price: 100.00,
      csfloat_price: 115.00,
      steam_volume_24h: 25,
      detected_at: new Date()
    };

    const testSkin = {
      name: 'Test Skin | Test Pattern',
      image_url: null
    };

    await alertService.sendDiscordWebhook(webhookUrl, testOpportunity, testSkin);
    res.json({ message: 'Test webhook sent successfully' });
  } catch (error) {
    logger.error('Error sending test webhook:', error);
    next(error);
  }
});

module.exports = router;

