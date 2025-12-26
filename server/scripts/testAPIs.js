/**
 * Script to test Steam and CSFloat API integrations
 * Run with: node server/scripts/testAPIs.js
 */

require('dotenv').config();
const steamService = require('../services/steamService');
const csfloatService = require('../services/csfloatService');

async function testAPIs() {
  console.log('🧪 Testing API Integrations...\n');

  // Test skin (popular, should have listings)
  const testSkinName = 'AK-47 | Redline (Field-Tested)';
  
  console.log(`Testing with: ${testSkinName}\n`);
  console.log('─'.repeat(50));

  // Test Steam API
  console.log('\n📦 Testing Steam API...');
  try {
    const steamData = await steamService.getPriceOverview(testSkinName);
    if (steamData) {
      console.log('✅ Steam API Success!');
      console.log(`   Price: $${steamData.price}`);
      console.log(`   Price after fee (15%): $${steamData.priceAfterFee.toFixed(2)}`);
      console.log(`   Volume 24h: ${steamData.volume24h}`);
      console.log(`   Timestamp: ${steamData.timestamp}`);
    } else {
      console.log('⚠️  Steam API returned null (no data or error)');
    }
  } catch (error) {
    console.log('❌ Steam API Error:');
    console.log(`   ${error.message}`);
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Data: ${JSON.stringify(error.response.data).substring(0, 100)}`);
    }
  }

  console.log('\n─'.repeat(50));

  // Test CSFloat API
  console.log('\n📦 Testing CSFloat API...');
  try {
    const csfloatData = await csfloatService.getListings(testSkinName);
    if (csfloatData) {
      console.log('✅ CSFloat API Success!');
      console.log(`   Price: $${csfloatData.price}`);
      console.log(`   Price after fee (2%): $${csfloatData.priceAfterFee.toFixed(2)}`);
      console.log(`   Listings count: ${csfloatData.listingsCount}`);
      if (csfloatData.lowestListing) {
        console.log(`   Lowest listing float: ${csfloatData.lowestListing.float}`);
        console.log(`   Lowest listing wear: ${csfloatData.lowestListing.wear}`);
      }
      console.log(`   Timestamp: ${csfloatData.timestamp}`);
    } else {
      console.log('⚠️  CSFloat API returned null (no listings found)');
    }
  } catch (error) {
    console.log('❌ CSFloat API Error:');
    console.log(`   ${error.message}`);
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Data: ${JSON.stringify(error.response.data).substring(0, 100)}`);
    }
  }

  console.log('\n─'.repeat(50));

  // Test opportunity calculation
  console.log('\n🧮 Testing Opportunity Calculation...');
  try {
    const steamData = await steamService.getPriceOverview(testSkinName);
    const csfloatData = await csfloatService.getListings(testSkinName);

    if (steamData && csfloatData) {
      const steamAfterFee = steamData.priceAfterFee;
      const csfloatAfterFee = csfloatData.priceAfterFee;
      
      const higher = Math.max(steamAfterFee, csfloatAfterFee);
      const lower = Math.min(steamAfterFee, csfloatAfterFee);
      const spread = ((higher - lower) / lower) * 100;

      console.log(`   Steam (after fee): $${steamAfterFee.toFixed(2)}`);
      console.log(`   CSFloat (after fee): $${csfloatAfterFee.toFixed(2)}`);
      console.log(`   Spread: ${spread.toFixed(2)}%`);
      console.log(`   Meets 8% threshold: ${spread >= 8 ? '✅ YES' : '❌ NO'}`);
      console.log(`   Steam volume OK (≥5): ${steamData.volume24h >= 5 ? '✅ YES' : '❌ NO'} (${steamData.volume24h})`);

      if (spread >= 8 && steamData.volume24h >= 5) {
        const direction = steamAfterFee < csfloatAfterFee 
          ? 'Buy Steam → Sell CSFloat' 
          : 'Buy CSFloat → Sell Steam';
        const profit = Math.abs(csfloatAfterFee - steamAfterFee);
        console.log(`\n   🎯 OPPORTUNITY DETECTED!`);
        console.log(`   Direction: ${direction}`);
        console.log(`   Profit: $${profit.toFixed(2)}`);
      } else {
        console.log(`\n   ⚠️  No opportunity (spread too low or insufficient volume)`);
      }
    } else {
      console.log('   ⚠️  Cannot calculate - missing price data');
    }
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }

  console.log('\n─'.repeat(50));
  console.log('\n✅ Testing completed!\n');
  
  process.exit(0);
}

testAPIs();

