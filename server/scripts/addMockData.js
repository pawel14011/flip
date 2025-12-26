/**
 * Script to add mock data for testing UI without external API calls
 * Run with: node server/scripts/addMockData.js
 */

require('dotenv').config();
const { sequelize } = require('../config/database');
const { Skin, Price, Opportunity } = require('../models');

async function addMockData() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established.');

    // Create or get test skins
    const testSkins = [
      { name: 'AK-47 | Redline (Field-Tested)', weapon: 'AK-47', rarity: 'Classified' },
      { name: 'AWP | Asiimov (Field-Tested)', weapon: 'AWP', rarity: 'Covert' },
      { name: 'M4A4 | X-Ray (Field-Tested)', weapon: 'M4A4', rarity: 'Restricted' },
      { name: 'Glock-18 | Water Elemental (Field-Tested)', weapon: 'Glock-18', rarity: 'Classified' },
    ];

    console.log('\n📦 Creating test skins and mock data...\n');

    const createdSkins = [];
    for (const skinData of testSkins) {
      const [skin] = await Skin.findOrCreate({
        where: { name: skinData.name },
        defaults: {
          ...skinData,
          steam_market_hash_name: skinData.name,
          active: true
        }
      });
      createdSkins.push(skin);
      console.log(`✅ Skin: ${skin.name}`);
    }

    // Add mock prices
    console.log('\n💰 Adding mock prices...\n');
    const now = new Date();
    
    for (const skin of createdSkins) {
      // Steam prices (last 7 days)
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        
        const steamPrice = 10 + Math.random() * 5; // $10-15
        const csfloatPrice = 11 + Math.random() * 4; // $11-15
        
        await Price.create({
          skin_id: skin.id,
          source: 'steam',
          price_usd: steamPrice,
          price_after_fee_usd: steamPrice * 0.85, // 15% fee
          volume_24h: Math.floor(20 + Math.random() * 30),
          created_at: date
        });

        await Price.create({
          skin_id: skin.id,
          source: 'csfloat',
          price_usd: csfloatPrice,
          price_after_fee_usd: csfloatPrice * 1.02, // 2% fee
          listings_count: Math.floor(5 + Math.random() * 10),
          created_at: date
        });
      }
      console.log(`   → Added prices for ${skin.name}`);
    }

    // Create mock opportunities (with good spreads)
    console.log('\n🎯 Creating mock opportunities...\n');
    
    for (let i = 0; i < createdSkins.length; i++) {
      const skin = createdSkins[i];
      
      // Create opportunities with varying spreads
      const spreads = [8.5, 12.3, 15.7, 9.2]; // Different spreads for each skin
      const spread = spreads[i] || 10 + Math.random() * 5;
      
      const steamPrice = 12 + Math.random() * 3;
      const csfloatPrice = steamPrice * (1 + spread / 100);
      
      const direction = Math.random() > 0.5 ? 'buy_steam_sell_csfloat' : 'buy_csfloat_sell_steam';
      const profit = Math.abs(csfloatPrice * 1.02 - steamPrice * 0.85);

      const opportunity = await Opportunity.create({
        skin_id: skin.id,
        steam_price: steamPrice,
        steam_price_after_fee: steamPrice * 0.85,
        csfloat_price: csfloatPrice,
        csfloat_price_after_fee: csfloatPrice * 1.02,
        spread_percentage: spread,
        profit_potential_usd: profit,
        direction: direction,
        steam_volume_24h: Math.floor(20 + Math.random() * 30),
        status: 'active',
        detected_at: new Date(now.getTime() - Math.random() * 3600000) // Last hour
      });

      console.log(`✅ Opportunity: ${skin.name} - ${spread.toFixed(2)}% spread - $${profit.toFixed(2)} profit`);
    }

    console.log('\n📊 Summary:');
    const skinCount = await Skin.count();
    const priceCount = await Price.count();
    const oppCount = await Opportunity.count({ where: { status: 'active' } });
    
    console.log(`   Skins: ${skinCount}`);
    console.log(`   Prices: ${priceCount}`);
    console.log(`   Active Opportunities: ${oppCount}`);
    console.log('\n✅ Mock data created successfully!');
    console.log('   Open http://localhost:3000 to see the data.\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

addMockData();

