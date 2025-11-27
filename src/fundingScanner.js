// src/fundingScanner.js - COMPLETE FIX
const config = require('./config');

class FundingScanner {
    constructor() {
        this.exchange = new (require('./exchanges'))();
        this.indicators = new (require('./indicators'))();
    }

    // ✅ FIXED: Return symbols properly
    async getAllTradingSymbols() {
        try {
            console.log('🔍 Fetching perpetual futures symbols...');
            const markets = await this.exchange.fetchMarkets();
            
            // ✅ FIX: Extract symbols correctly
            const symbols = markets.map(market => market.symbol);
            
            console.log(`✅ Found ${symbols.length} perpetual futures\n`);
            
            // Display first 10 for verification
            if (symbols.length > 0) {
                console.log('📊 First 10 symbols:');
                symbols.slice(0, 10).forEach(s => console.log(`   - ${s}`));
                console.log();
            }
            
            return symbols;
            
        } catch (error) {
            console.error('❌ Error fetching symbols:', error.message);
            return [];
        }
    }

    // ✅ OPTIMIZED: Fast scanning with parallel batches
    async getFundingLeaderboard() {
        try {
            console.log('🔍 Starting funding rate scan...\n');
            
            const allSymbols = await this.getAllTradingSymbols();
            
            if (allSymbols.length === 0) {
                console.log('❌ No symbols available');
                return [];
            }
            
            console.log(`📊 Scanning ${allSymbols.length} perpetual futures...`);
            console.log('⏳ This will take 1-3 minutes...\n');
            
            const fundingData = [];
            let scannedCount = 0;
            let passedCount = 0;
            
            // Process in batches of 20 for speed
            const batchSize = 20;
            
            for (let i = 0; i < allSymbols.length; i += batchSize) {
                const batch = allSymbols.slice(i, i + batchSize);
                
                // Scan batch in parallel
                const batchPromises = batch.map(symbol => this.scanSingleCoin(symbol));
                const batchResults = await Promise.allSettled(batchPromises);
                
                // Collect successful results
                for (const result of batchResults) {
                    scannedCount++;
                    
                    if (result.status === 'fulfilled' && result.value) {
                        fundingData.push(result.value);
                        passedCount++;
                        
                        const coin = result.value;
                        const side = coin.fundingRate > 0 ? '📈' : '📉';
                        console.log(`   ✅ ${coin.symbol.padEnd(20)} ${coin.fundingRate.toFixed(4)}% ${side}`);
                    }
                }
                
                // Progress updates
                if (scannedCount % 100 === 0 || scannedCount === allSymbols.length) {
                    console.log(`\n   📊 Progress: ${scannedCount}/${allSymbols.length} (${passedCount} with funding ≥ ${config.MIN_FUNDING_RATE}%)\n`);
                }
                
                // Delay between batches to avoid rate limits
                await this.delay(100);
            }

            console.log('\n' + '═'.repeat(70));
            console.log(`✅ SCAN COMPLETE`);
            console.log(`   Total Scanned: ${scannedCount}`);
            console.log(`   With Significant Funding: ${passedCount}`);
            console.log('═'.repeat(70));

            if (fundingData.length === 0) {
                console.log('\n⚠️  No coins found with significant funding rates');
                console.log('💡 This can happen when:');
                console.log('   - Market is calm (low volatility)');
                console.log('   - Just after funding interval');
                console.log('   - Weekend/low trading activity');
                console.log('\n   Try lowering MIN_FUNDING_RATE in config.js\n');
                return [];
            }

            // Sort by absolute funding rate (highest first)
            const sortedData = fundingData.sort((a, b) => 
                Math.abs(b.fundingRate) - Math.abs(a.fundingRate)
            );

            // Display top 25
            console.log('\n🏆 TOP 25 FUNDING RATES:');
            console.log('═'.repeat(70));
            sortedData.slice(0, 25).forEach((item, index) => {
                const side = item.fundingRate > 0 ? '📈 LONG' : '📉 SHORT';
                const rate = item.fundingRate.toFixed(4);
                const num = String(index + 1).padStart(2);
                console.log(`   ${num}. ${item.symbol.padEnd(20)} ${rate.padStart(8)}% ${side}`);
            });
            console.log('═'.repeat(70) + '\n');

            return sortedData;
            
        } catch (error) {
            console.error('❌ Funding scan error:', error.message);
            return [];
        }
    }

    // ✅ Scan single coin
    async scanSingleCoin(symbol) {
        try {
            // Get funding rate
            const fundingRate = await this.exchange.getFundingRate(symbol);
            
            // Filter: minimum funding rate
            if (Math.abs(fundingRate) < config.MIN_FUNDING_RATE) {
                return null;
            }
            
            // Passed filter
            return {
                symbol: symbol,
                fundingRate: fundingRate,
                timestamp: Date.now()
            };
            
        } catch (error) {
            // Skip on error
            return null;
        }
    }

    // ✅ Filter by BTC trend
    async filterCoinsByTrend(fundingData, btcTrend) {
        console.log(`\n🎯 FILTERING COINS FOR ${btcTrend} TREND`);
        console.log('═'.repeat(70));
        
        let filteredCoins = [];
        
        if (btcTrend === 'LONG') {
            // LONG trend → Choose coins with POSITIVE funding
            // (Shorts paying longs = profitable for long positions)
            filteredCoins = fundingData
                .filter(coin => coin.fundingRate > config.MIN_FUNDING_RATE)
                .sort((a, b) => b.fundingRate - a.fundingRate);
                
            console.log(`📈 Found ${filteredCoins.length} coins with POSITIVE funding`);
            console.log('   (Shorts paying Longs - Good for LONG positions)');
                
        } else if (btcTrend === 'SHORT') {
            // SHORT trend → Choose coins with NEGATIVE funding
            // (Longs paying shorts = profitable for short positions)
            filteredCoins = fundingData
                .filter(coin => coin.fundingRate < -config.MIN_FUNDING_RATE)
                .sort((a, b) => a.fundingRate - b.fundingRate);
                
            console.log(`📉 Found ${filteredCoins.length} coins with NEGATIVE funding`);
            console.log('   (Longs paying Shorts - Good for SHORT positions)');
            
        } else {
            console.log('⚠️  Neutral/Unknown trend - No positions will be opened');
            return [];
        }

        if (filteredCoins.length === 0) {
            console.log(`\n❌ No suitable coins found for ${btcTrend} trend`);
            console.log('💡 Try adjusting MIN_FUNDING_RATE in config.js\n');
            return [];
        }

        // Apply correlation filter if enabled
        let diversifiedCoins = filteredCoins;
        if (config.ENABLE_CORRELATION_FILTER && filteredCoins.length > config.NUMBER_OF_TOKENS) {
            console.log(`\n🔍 Applying diversification filter...`);
            diversifiedCoins = await this.removeSimilarCoins(filteredCoins);
        }
        
        // Select top N coins
        const topCoins = diversifiedCoins.slice(0, config.NUMBER_OF_TOKENS);
        
        console.log(`\n✅ SELECTED ${topCoins.length} COINS FOR ${btcTrend}:`);
        console.log('═'.repeat(70));
        topCoins.forEach((coin, index) => {
            const arrow = coin.fundingRate > 0 ? '📈' : '📉';
            const rate = coin.fundingRate.toFixed(4);
            const num = String(index + 1).padStart(2);
            console.log(`   ${num}. ${coin.symbol.padEnd(20)} ${rate.padStart(8)}% ${arrow}`);
        });
        console.log('═'.repeat(70) + '\n');
        
        return topCoins;
    }

    // ✅ Simple diversification (avoid similar coins)
    async removeSimilarCoins(coins) {
        if (coins.length <= config.NUMBER_OF_TOKENS) {
            return coins;
        }
        
        console.log('   Diversifying portfolio...');
        
        const selected = [];
        const majorCoins = ['BTC', 'ETH', 'BNB'];
        
        // Always prefer major coins first
        for (const coin of coins) {
            const base = coin.symbol.split('/')[0];
            
            if (majorCoins.includes(base)) {
                selected.push(coin);
                console.log(`   ✅ ${coin.symbol} - Major coin (priority)`);
                
                if (selected.length >= config.NUMBER_OF_TOKENS) {
                    break;
                }
            }
        }
        
        // Fill remaining slots with other coins
        for (const coin of coins) {
            if (selected.length >= config.NUMBER_OF_TOKENS) {
                break;
            }
            
            if (!selected.includes(coin)) {
                selected.push(coin);
                console.log(`   ✅ ${coin.symbol} - Added`);
            }
        }
        
        return selected;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = FundingScanner;