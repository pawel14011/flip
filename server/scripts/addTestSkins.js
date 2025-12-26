/**
 * Script to add popular CS2 skins with high volume for testing
 * Run with: node server/scripts/addTestSkins.js
 */

require('dotenv').config();
const { sequelize } = require('../config/database');
const { Skin } = require('../models');

async function addTestSkins() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established.');

    // Popular skins with high trading volume
    const testSkins = [
      // AK-47 skins
      { name: 'AK-47 | Redline (Field-Tested)', weapon: 'AK-47', rarity: 'Classified', steam_market_hash_name: 'AK-47 | Redline (Field-Tested)' },
      { name: 'AK-47 | Redline (Well-Worn)', weapon: 'AK-47', rarity: 'Classified', steam_market_hash_name: 'AK-47 | Redline (Well-Worn)' },
      { name: 'AK-47 | Vulcan (Field-Tested)', weapon: 'AK-47', rarity: 'Covert', steam_market_hash_name: 'AK-47 | Vulcan (Field-Tested)' },
      { name: 'AK-47 | Jaguar (Field-Tested)', weapon: 'AK-47', rarity: 'Classified', steam_market_hash_name: 'AK-47 | Jaguar (Field-Tested)' },
      
      // AWP skins
      { name: 'AWP | Asiimov (Field-Tested)', weapon: 'AWP', rarity: 'Covert', steam_market_hash_name: 'AWP | Asiimov (Field-Tested)' },
      { name: 'AWP | Redline (Field-Tested)', weapon: 'AWP', rarity: 'Classified', steam_market_hash_name: 'AWP | Redline (Field-Tested)' },
      { name: 'AWP | Graphite (Factory New)', weapon: 'AWP', rarity: 'Classified', steam_market_hash_name: 'AWP | Graphite (Factory New)' },
      
      // M4A4 skins
      { name: 'M4A4 | X-Ray (Field-Tested)', weapon: 'M4A4', rarity: 'Restricted', steam_market_hash_name: 'M4A4 | X-Ray (Field-Tested)' },
      { name: 'M4A4 | Dragon King (Field-Tested)', weapon: 'M4A4', rarity: 'Classified', steam_market_hash_name: 'M4A4 | Dragon King (Field-Tested)' },
      
      // Glock skins
      { name: 'Glock-18 | Water Elemental (Field-Tested)', weapon: 'Glock-18', rarity: 'Classified', steam_market_hash_name: 'Glock-18 | Water Elemental (Field-Tested)' },
      { name: 'Glock-18 | Fade (Factory New)', weapon: 'Glock-18', rarity: 'Covert', steam_market_hash_name: 'Glock-18 | Fade (Factory New)' },
      
      // USP-S skins
      { name: 'USP-S | Orion (Factory New)', weapon: 'USP-S', rarity: 'Classified', steam_market_hash_name: 'USP-S | Orion (Factory New)' },
      { name: 'USP-S | Kill Confirmed (Field-Tested)', weapon: 'USP-S', rarity: 'Covert', steam_market_hash_name: 'USP-S | Kill Confirmed (Field-Tested)' },
      
      // Knives (popular but expensive)
      { name: 'Karambit | Fade (Factory New)', weapon: 'Karambit', rarity: 'Covert', steam_market_hash_name: 'Karambit | Fade (Factory New)' },
      { name: 'Huntsman Knife | Fade (Factory New)', weapon: 'Huntsman Knife', rarity: 'Covert', steam_market_hash_name: 'Huntsman Knife | Fade (Factory New)' },
    ];

    console.log(`\n📦 Adding ${testSkins.length} test skins...\n`);

    let created = 0;
    let existing = 0;

    for (const skinData of testSkins) {
      const [skin, wasCreated] = await Skin.findOrCreate({
        where: { name: skinData.name },
        defaults: {
          ...skinData,
          active: true
        }
      });

      if (wasCreated) {
        console.log(`✅ Created: ${skin.name}`);
        created++;
      } else {
        console.log(`ℹ️  Exists: ${skin.name}`);
        existing++;
        
        // Update to ensure it's active
        if (!skin.active) {
          await skin.update({ active: true });
          console.log(`   → Activated`);
        }
      }
    }

    console.log(`\n📊 Summary:`);
    console.log(`   Created: ${created}`);
    console.log(`   Already existed: ${existing}`);
    console.log(`   Total: ${testSkins.length}`);
    
    const totalActive = await Skin.count({ where: { active: true } });
    console.log(`\n✅ Total active skins in database: ${totalActive}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

addTestSkins();

