/**
 * Script to initialize database with sample skins
 * Run with: node server/scripts/initDatabase.js
 */

require('dotenv').config();
const { sequelize } = require('../config/database');
const { Skin } = require('../models');

async function initDatabase() {
  try {
    await sequelize.authenticate();
    console.log('Database connection established.');

    // Sync database
    await sequelize.sync({ force: false });
    console.log('Database synced.');

    // Sample skins to track (popular CS2 skins)
    const sampleSkins = [
      {
        name: 'AK-47 | Redline (Field-Tested)',
        weapon: 'AK-47',
        rarity: 'Classified',
        steam_market_hash_name: 'AK-47 | Redline (Field-Tested)',
        active: true
      },
      {
        name: 'AWP | Asiimov (Field-Tested)',
        weapon: 'AWP',
        rarity: 'Covert',
        steam_market_hash_name: 'AWP | Asiimov (Field-Tested)',
        active: true
      },
      {
        name: 'M4A4 | Howl (Field-Tested)',
        weapon: 'M4A4',
        rarity: 'Contraband',
        steam_market_hash_name: 'M4A4 | Howl (Field-Tested)',
        active: true
      },
      {
        name: 'Glock-18 | Fade (Factory New)',
        weapon: 'Glock-18',
        rarity: 'Covert',
        steam_market_hash_name: 'Glock-18 | Fade (Factory New)',
        active: true
      },
      {
        name: 'Karambit | Fade (Factory New)',
        weapon: 'Karambit',
        rarity: 'Covert',
        steam_market_hash_name: 'Karambit | Fade (Factory New)',
        active: true
      }
    ];

    for (const skinData of sampleSkins) {
      const [skin, created] = await Skin.findOrCreate({
        where: { name: skinData.name },
        defaults: skinData
      });
      console.log(`${created ? 'Created' : 'Exists'}: ${skin.name}`);
    }

    console.log('Database initialization completed.');
    process.exit(0);
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
}

initDatabase();

