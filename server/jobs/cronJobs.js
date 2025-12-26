const cron = require('node-cron');
const opportunityService = require('../services/opportunityService');
const skinDiscoveryService = require('../services/skinDiscoveryService');
const alertService = require('../services/alertService');
const logger = require('../utils/logger');

let jobs = [];

// Auto-discover new skins and scan for opportunities every 15 minutes
const scanJob = cron.schedule('*/15 * * * *', async () => {
  try {
    logger.info('Starting scheduled auto-discovery and scan...');
    
    // Auto-discover new skins and scan for opportunities
    const result = await skinDiscoveryService.autoDiscoverAndScan();
    
    // Send alerts for new opportunities
    if (result.opportunitiesList && result.opportunitiesList.length > 0) {
      for (const opp of result.opportunitiesList) {
        await alertService.checkAndSendAlerts(opp);
      }
    }
    
    logger.info(`Scheduled scan completed. New skins: ${result.newSkins}, Opportunities: ${result.opportunities}`);
  } catch (error) {
    logger.error('Error in scheduled auto-discovery and scan:', error);
  }
}, {
  scheduled: false,
  timezone: 'UTC'
});

// Discover new skins daily at 3 AM (less frequent, more thorough)
const discoveryJob = cron.schedule('0 3 * * *', async () => {
  try {
    logger.info('Starting daily skin discovery...');
    const steamSkins = await skinDiscoveryService.discoverSkinsFromSteam(200);
    const csfloatSkins = await skinDiscoveryService.discoverSkinsFromCSFloat(200);
    logger.info(`Daily discovery completed. New skins: ${steamSkins.length + csfloatSkins.length}`);
  } catch (error) {
    logger.error('Error in daily skin discovery:', error);
  }
}, {
  scheduled: false,
  timezone: 'UTC'
});

// Cleanup old data daily at 2 AM
const cleanupJob = cron.schedule('0 2 * * *', async () => {
  try {
    logger.info('Starting scheduled cleanup...');
    const { Price, Opportunity } = require('../models');
    const { Op } = require('sequelize');
    
    // Delete prices older than 7 days
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    await Price.destroy({
      where: {
        created_at: {
          [Op.lt]: sevenDaysAgo
        }
      }
    });
    
    // Mark opportunities older than 24 hours as expired
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await Opportunity.update(
      { status: 'expired' },
      {
        where: {
          status: 'active',
          detected_at: {
            [Op.lt]: oneDayAgo
          }
        }
      }
    );
    
    logger.info('Scheduled cleanup completed');
  } catch (error) {
    logger.error('Error in scheduled cleanup:', error);
  }
}, {
  scheduled: false,
  timezone: 'UTC'
});

function start() {
  scanJob.start();
  discoveryJob.start();
  cleanupJob.start();
  jobs = [scanJob, discoveryJob, cleanupJob];
  logger.info('Cron jobs initialized');
}

function stop() {
  jobs.forEach(job => job.stop());
  logger.info('Cron jobs stopped');
}

module.exports = {
  start,
  stop
};

