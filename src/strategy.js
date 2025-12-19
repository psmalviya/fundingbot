/*

// src/strategy.js - FIXED: NO REBALANCING
const config = require('./config');

class Strategy {
    constructor() {
        this.fundingScanner = null;
        this.tradeExecutor = null;
        this.indicators = null;
        this.lastBTCTrend = null;
    }

    setFundingScanner(fundingScanner) {
        this.fundingScanner = fundingScanner;
    }

    setTradeExecutor(tradeExecutor) {
        this.tradeExecutor = tradeExecutor;
    }

    setIndicators(indicators) {
        this.indicators = indicators;
    }

    async execute(btcTrend) {
        if (!this.tradeExecutor || !this.fundingScanner || !this.indicators) {
            console.error('❌ Components not initialized');
            return;
        }

        try {
            console.log('\n' + '═'.repeat(70));
            console.log(`🎯 EXECUTING ENHANCED STRATEGY - BTC TREND: ${btcTrend}`);
            console.log('═'.repeat(70));

            // Step 1: BTC Safety Filter
            if (config.ENABLE_BTC_SAFETY) {
                const btcSafe = await this.checkBTCSafety();
                if (!btcSafe) {
                    console.log('⚠️  BTC safety filter triggered - Skipping new entries');
                    console.log('   Monitoring existing positions only...\n');
                    return;
                }
            }

            // Step 2: Get enhanced leaderboard
            const scoredTokens = await this.fundingScanner.getEnhancedLeaderboard();
            
            if (scoredTokens.length === 0) {
                console.log('❌ No tokens passed filters');
                return;
            }

            // Step 3: Filter by BTC trend
            const filteredTokens = await this.fundingScanner.filterByBTCTrend(scoredTokens, btcTrend);
            
            if (filteredTokens.length === 0) {
                console.log(`❌ No tokens match ${btcTrend} trend`);
                return;
            }

            // Step 4: Manage positions (NO REBALANCING)
            await this.managePositionsWithoutRebalancing(filteredTokens, btcTrend);

            // Step 5: Print status
            this.tradeExecutor.printActivePositions();

        } catch (error) {
            console.error('❌ Strategy execution error:', error);
        }
    }

    async checkBTCSafety() {
        try {
            console.log('\n🛡️  BTC SAFETY CHECK:');
            
            const volatilitySpike = await this.indicators.checkBTCVolatilitySpike();
            
            if (volatilitySpike) {
                console.log('   ⚠️  BTC volatility spike detected (>3% in 1H)');
                return false;
            }
            
            console.log('   ✅ BTC volatility normal');
            
            if (config.BTC_TEMA_BREAK_CHECK) {
                const temaBreak = await this.indicators.checkBTCTEMABreak();
                
                if (temaBreak) {
                    console.log('   ⚠️  BTC 1H TEMA break detected');
                    return false;
                }
                
                console.log('   ✅ BTC TEMA stable');
            }
            
            console.log('   ✅ BTC safety checks passed\n');
            return true;
            
        } catch (error) {
            console.error('❌ BTC safety check error:', error.message);
            return true;
        }
    }

    // ✅ NEW: Position management WITHOUT rebalancing
    async managePositionsWithoutRebalancing(filteredTokens, btcTrend) {
        try {
            // ✅ FIRST: Sync positions with exchange (detect manual closes)
            await this.tradeExecutor.syncPositionsWithExchange();
            
            const activePositions = this.tradeExecutor.getActivePositions();
            const activeSymbols = activePositions.map(([symbol]) => symbol);
            const targetSymbols = filteredTokens.map(t => t.symbol);

            console.log(`\n📊 POSITION MANAGEMENT (NO REBALANCING):`);
            console.log(`   Current: ${activePositions.length}`);
            console.log(`   Available Slots: ${config.MAX_POSITIONS - activePositions.length}`);

            // ✅ ONLY open NEW positions in empty slots
            // DO NOT close existing positions unless exit conditions are met
            
            let openedCount = 0;
            const emptySlots = config.MAX_POSITIONS - activePositions.length;

            if (emptySlots > 0) {
                console.log(`\n🟢 Opening ${emptySlots} new positions...`);
                
                for (let tokenData of filteredTokens) {
                    // Skip if already have position
                    if (activeSymbols.includes(tokenData.symbol)) {
                        console.log(`   ⏭️  Skipping ${tokenData.symbol} - Already have position`);
                        continue;
                    }

                    // Skip if no empty slots
                    if (openedCount >= emptySlots) {
                        console.log(`   ⏸️  No more empty slots available`);
                        break;
                    }

                    const direction = btcTrend === 'LONG' ? 'BUY' : 'SELL';
                    
                    console.log(`\n🟢 Opening ${direction}: ${tokenData.symbol}`);
                    console.log(`   Score: ${tokenData.totalScore.toFixed(2)}/6`);
                    console.log(`   Funding: ${tokenData.fundingRate.toFixed(4)}%`);
                    
                    if (tokenData.nextFundingMinutes) {
                        console.log(`   ⏰ Next funding: ${tokenData.nextFundingMinutes} minutes`);
                    }

                    const success = await this.tradeExecutor.executeTrade(
                        tokenData.symbol,
                        direction,
                        tokenData.fundingRate,
                        tokenData
                    );
                    
                    if (success) openedCount++;

                    await this.delay(1000);
                }
            } else {
                console.log(`\n✅ All ${config.MAX_POSITIONS} slots filled - No new positions needed`);
            }

            console.log(`\n✅ Position Management Complete:`);
            console.log(`   Opened: ${openedCount}`);
            console.log(`   Closed: 0 (Exit conditions only)`);
            console.log(`   Active: ${this.tradeExecutor.getActivePositions().length}\n`);

        } catch (error) {
            console.error('❌ Position management error:', error);
        }
    }

    async checkExitConditions() {
        try {
            const activePositions = this.tradeExecutor.getActivePositions();
            
            if (activePositions.length === 0) {
                return;
            }

            console.log('\n🔍 Checking exit conditions for all positions...');

            for (let [symbol, position] of activePositions) {
                const exitReasons = await this.indicators.checkExitConditions(position, symbol);
                
                if (exitReasons.length > 0) {
                    console.log(`\n🚪 EXIT SIGNAL for ${symbol}:`);
                    exitReasons.forEach(reason => {
                        console.log(`   - ${reason}`);
                    });
                    
                    await this.tradeExecutor.closePosition(symbol, exitReasons.join(', '));
                    await this.delay(500);
                }
            }

        } catch (error) {
            console.error('❌ Exit conditions check error:', error);
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = Strategy;


*/




/*
// src/strategy.js - COMPLETE WORKING VERSION
const config = require('./config');

class Strategy {
    constructor() {
        this.fundingScanner = null;
        this.tradeExecutor = null;
        this.indicators = null;
        console.log('✅ Strategy constructor called');
    }

    setFundingScanner(fundingScanner) {
        this.fundingScanner = fundingScanner;
        console.log('✅ FundingScanner set in strategy');
    }

    setTradeExecutor(tradeExecutor) {
        this.tradeExecutor = tradeExecutor;
        console.log('✅ TradeExecutor set in strategy');
    }

    setIndicators(indicators) {
        this.indicators = indicators;
        console.log('✅ Indicators set in strategy');
    }

    async execute() {
        if (!this.tradeExecutor || !this.fundingScanner || !this.indicators) {
            console.error('❌ Components not initialized in strategy');
            console.error(`   TradeExecutor: ${this.tradeExecutor ? 'OK' : 'MISSING'}`);
            console.error(`   FundingScanner: ${this.fundingScanner ? 'OK' : 'MISSING'}`);
            console.error(`   Indicators: ${this.indicators ? 'OK' : 'MISSING'}`);
            return;
        }

        try {
            console.log('\n' + '═'.repeat(70));
            console.log(`🎯 EXECUTING BIDIRECTIONAL STRATEGY`);
            console.log('═'.repeat(70));
            console.log(`   Logic: Funding +ve → SHORT | Funding -ve → LONG`);
            console.log('═'.repeat(70));

            // Step 1: Get enhanced leaderboard
            const scoredTokens = await this.fundingScanner.getEnhancedLeaderboard();
            
            if (scoredTokens.length === 0) {
                console.log('⚠️  No tokens passed filters\n');
                return;
            }

            // Step 2: Filter and select
            const selectedTokens = await this.fundingScanner.filterByBTCTrend(scoredTokens);

            if (selectedTokens.length === 0) {
                console.log('❌ No tokens selected\n');
                return;
            }

            // Step 3: Manage positions
            await this.managePositions(selectedTokens);

            // Step 4: Print status
            this.tradeExecutor.printActivePositions();

        } catch (error) {
            console.error('❌ Strategy execution error:', error);
        }
    }

    async managePositions(selectedTokens) {
        try {
            // Sync first
            await this.tradeExecutor.syncPositionsWithExchange();
            
            const activePositions = this.tradeExecutor.getActivePositions();
            const activeSymbols = activePositions.map(([symbol]) => symbol);

            const activeLongs = activePositions.filter(([_, pos]) => pos.direction === 'BUY').length;
            const activeShorts = activePositions.filter(([_, pos]) => pos.direction === 'SELL').length;

            console.log(`\n📊 POSITION MANAGEMENT:`);
            console.log(`   Current: LONG=${activeLongs} | SHORT=${activeShorts} | Total=${activePositions.length}`);
            console.log(`   Available Slots: ${config.MAX_POSITIONS - activePositions.length}`);

            let openedCount = 0;
            const emptySlots = config.MAX_POSITIONS - activePositions.length;

            if (emptySlots > 0) {
                console.log(`\n🟢 Opening ${emptySlots} new positions...\n`);
                
                for (let tokenData of selectedTokens) {
                    // Skip if already active
                    if (activeSymbols.includes(tokenData.symbol)) {
                        console.log(`   ⏭️  ${tokenData.symbol} - Already active`);
                        continue;
                    }

                    // Skip if no slots
                    if (openedCount >= emptySlots) {
                        console.log(`\n   ⏸️  All slots filled`);
                        break;
                    }

                    // Determine direction
                    const direction = tokenData.fundingDirection === 'LONG' ? 'BUY' : 'SELL';
                    
                    // Check if allowed
                    if (direction === 'BUY' && !config.ALLOW_LONG_TRADES) {
                        console.log(`   ⏭️  ${tokenData.symbol} - LONG disabled`);
                        continue;
                    }
                    
                    if (direction === 'SELL' && !config.ALLOW_SHORT_TRADES) {
                        console.log(`   ⏭️  ${tokenData.symbol} - SHORT disabled`);
                        continue;
                    }

                    const arrow = direction === 'BUY' ? '📈' : '📉';
                    console.log(`\n   🟢 Opening ${direction} ${arrow}: ${tokenData.symbol}`);
                    console.log(`      Funding: ${tokenData.fundingRateDisplay}`);
                    console.log(`      Score: ${tokenData.totalScore.toFixed(1)} | Time: ⏰${tokenData.nextFundingMinutes || '?'}m`);

                    const success = await this.tradeExecutor.executeTrade(
                        tokenData.symbol,
                        direction,
                        tokenData.fundingRate,
                        tokenData
                    );
                    
                    if (success) {
                        openedCount++;
                        console.log(`      ✅ Opened`);
                    } else {
                        console.log(`      ❌ Failed`);
                    }

                    await this.delay(1500);
                }
            } else {
                console.log(`\n✅ All ${config.MAX_POSITIONS} slots filled`);
            }

            console.log(`\n✅ Position Management Complete:`);
            console.log(`   Opened: ${openedCount}`);
            
            const updatedPositions = this.tradeExecutor.getActivePositions();
            const updatedLongs = updatedPositions.filter(([_, pos]) => pos.direction === 'BUY').length;
            const updatedShorts = updatedPositions.filter(([_, pos]) => pos.direction === 'SELL').length;
            console.log(`   Active: LONG=${updatedLongs} | SHORT=${updatedShorts} | Total=${updatedPositions.length}\n`);

        } catch (error) {
            console.error('❌ Position management error:', error);
        }
    }

    async checkExitConditions() {
        try {
            const activePositions = this.tradeExecutor.getActivePositions();
            
            if (activePositions.length === 0) {
                return;
            }

            console.log('\n🔍 EXIT CONDITIONS CHECK:');
            console.log('─'.repeat(70));

            for (let [symbol, position] of activePositions) {
                const exitReasons = await this.indicators.checkExitConditions(position, symbol);
                
                if (exitReasons.length > 0) {
                    console.log(`\n   🚪 EXIT: ${symbol}`);
                    exitReasons.forEach(reason => {
                        console.log(`      - ${reason}`);
                    });
                    
                    await this.tradeExecutor.closePosition(symbol, exitReasons.join(', '));
                    await this.delay(1000);
                }
            }
            
            console.log('─'.repeat(70) + '\n');

        } catch (error) {
            console.error('❌ Exit check error:', error);
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = Strategy;

*/















// src/strategy.js - COMPLETE WORKING VERSION
const config = require('./config');

class Strategy {
    constructor() {
        this.tradeExecutor = null;
        this.fundingScanner = null;
        this.indicators = null;
        this.lastScanTime = 0;
    }

    // ✅ Dependency injection methods
    setTradeExecutor(executor) {
        this.tradeExecutor = executor;
    }

    setFundingScanner(scanner) {
        this.fundingScanner = scanner;
    }

    setIndicators(indicators) {
        this.indicators = indicators;
    }

    // ✅ Main execution method
    async execute() {
        try {
            // Verify dependencies exist
            if (!this.tradeExecutor) {
                console.log('❌ TradeExecutor not set');
                return;
            }

            // Check if we can open more positions
            const currentPositions = this.tradeExecutor.getActivePositions();
            const openSlots = config.MAX_POSITIONS - currentPositions.length;

            if (openSlots <= 0) {
                console.log(`⚠️  Max positions reached (${config.MAX_POSITIONS}). Skipping scan.`);
                return;
            }

            console.log(`📊 Scanning for opportunities... (${openSlots} slots available)`);

            // Step 1: Get enhanced leaderboard
            const scoredTokens = await this.fundingScanner.getEnhancedLeaderboard();

            if (!scoredTokens || scoredTokens.length === 0) {
                console.log('❌ No suitable opportunities found');
                return;
            }

            // Step 2: Filter and select top tokens
            const opportunities = await this.fundingScanner.filterByBTCTrend(scoredTokens);

            if (!opportunities || opportunities.length === 0) {
                console.log('❌ No tokens passed final filters');
                return;
            }

            console.log(`✅ Found ${opportunities.length} opportunities`);

            // Take top N based on available slots
            const tokensToTrade = opportunities.slice(0, Math.min(openSlots, config.NUMBER_OF_TOKENS));

            console.log(`\n🎯 Opening ${tokensToTrade.length} new positions:`);

            // Execute trades
            for (const token of tokensToTrade) {
                await this.openPosition(token);
                await this.delay(1000);
            }

            this.lastScanTime = Date.now();

        } catch (error) {
            console.error('❌ Strategy execution error:', error.message);
            console.error('   Stack:', error.stack);
        }
    }

    // ✅ Open position based on funding rate
    async openPosition(token) {
        try {
            const symbol = token.symbol;
            const fundingRate = token.fundingRate;
            const direction = token.fundingDirection; // 'LONG' or 'SHORT'

            console.log(`\n📈 Processing: ${symbol}`);
            console.log(`   Funding: ${fundingRate.toFixed(4)}%`);
            console.log(`   Direction: ${direction}`);

            // Verify tradeExecutor exists
            if (!this.tradeExecutor) {
                console.log('   ❌ TradeExecutor not available');
                return false;
            }

            // Verify executeTrade method exists
            if (typeof this.tradeExecutor.executeTrade !== 'function') {
                console.log('   ❌ executeTrade method not found');
                console.log('   Available methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(this.tradeExecutor)));
                return false;
            }

            // Verify we don't already have a position
            const existingPosition = this.tradeExecutor.activePositions.get(symbol);
            if (existingPosition) {
                console.log(`   ⚠️  Already have position in ${symbol}`);
                return false;
            }

            // ✅ Execute trade - Pass direction as 'LONG' or 'SHORT'
            const success = await this.tradeExecutor.executeTrade(
                symbol,
                direction,
                fundingRate,
                token
            );

            if (success) {
                console.log(`   ✅ Position opened: ${symbol}`);
            } else {
                console.log(`   ❌ Failed to open: ${symbol}`);
            }

            return success;

        } catch (error) {
            console.error(`❌ Error opening position for ${token.symbol}:`, error.message);
            console.error('   Stack:', error.stack);
            return false;
        }
    }

    // ✅ Check exit conditions for all positions
    async checkExitConditions() {
        try {
            if (!this.tradeExecutor) {
                console.log('   ❌ TradeExecutor not available');
                return;
            }

            const positions = this.tradeExecutor.getActivePositions();

            if (positions.length === 0) {
                console.log('   No positions to check');
                return;
            }

            console.log(`   Checking ${positions.length} positions for exit signals...`);

            for (const [symbol, position] of positions) {
                if (!this.indicators) {
                    console.log(`   ⚠️  Indicators not available for ${symbol}`);
                    continue;
                }

                const exitReasons = await this.indicators.checkExitConditions(position, symbol);

                if (exitReasons.length > 0) {
                    console.log(`   🚪 ${symbol}: ${exitReasons.join(', ')}`);
                    await this.tradeExecutor.closePosition(symbol, exitReasons.join(', '));
                    await this.delay(500);
                } else {
                    console.log(`   ✅ ${symbol}: No exit signals`);
                }
            }

        } catch (error) {
            console.error('❌ Exit check error:', error.message);
            console.error('   Stack:', error.stack);
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = Strategy;