// src/strategy.js - ENHANCED WITH EXIT CONDITIONS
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

    // ✅ Main execution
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

            // Step 2: Get enhanced leaderboard with scoring
            const scoredTokens = await this.fundingScanner.getEnhancedLeaderboard();
            
            if (scoredTokens.length === 0) {
                console.log('❌ No tokens passed filters');
                return;
            }

            // Step 3: Filter by BTC trend
            const filteredTokens = await this.fundingScanner.filterByBTCTrend(scoredTokens, btcTrend);
            
            if (filteredTokens.length === 0) {
                console.log(`❌ No tokens match ${btcTrend} trend`);
                await this.tradeExecutor.closeAllPositions('NO_MATCH');
                return;
            }

            // Step 4: Manage positions
            await this.managePositions(filteredTokens, btcTrend);

            // Step 5: Print status
            this.tradeExecutor.printActivePositions();

        } catch (error) {
            console.error('❌ Strategy execution error:', error);
        }
    }

    // ✅ BTC Safety Check
    async checkBTCSafety() {
        try {
            console.log('\n🛡️  BTC SAFETY CHECK:');
            
            // Check 1: Volatility spike
            const volatilitySpike = await this.indicators.checkBTCVolatilitySpike();
            
            if (volatilitySpike) {
                console.log('   ⚠️  BTC volatility spike detected (>3% in 1H)');
                return false;
            }
            
            console.log('   ✅ BTC volatility normal');
            
            // Check 2: TEMA break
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
            return true; // Allow trading on error
        }
    }

    // ✅ Position management
    async managePositions(filteredTokens, btcTrend) {
        try {
            const activePositions = this.tradeExecutor.getActivePositions();
            const activeSymbols = activePositions.map(([symbol]) => symbol);
            const targetSymbols = filteredTokens.map(t => t.symbol);

            console.log(`\n📊 POSITION MANAGEMENT:`);
            console.log(`   Current: ${activePositions.length}`);
            console.log(`   Target: ${filteredTokens.length}`);

            // Close positions not in target
            let closedCount = 0;
            for (let [symbol, position] of activePositions) {
                if (!targetSymbols.includes(symbol)) {
                    console.log(`\n🔴 Closing ${symbol} - Not in target list`);
                    await this.tradeExecutor.closePosition(symbol, 'REBALANCE');
                    closedCount++;
                    await this.delay(500);
                }
            }

            // Open new positions
            let openedCount = 0;
            for (let tokenData of filteredTokens) {
                if (!activeSymbols.includes(tokenData.symbol)) {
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
                        tokenData // Pass full token data for storage
                    );
                    
                    if (success) openedCount++;

                    await this.delay(1000);
                }
            }

            console.log(`\n✅ Position Management Complete:`);
            console.log(`   Opened: ${openedCount}`);
            console.log(`   Closed: ${closedCount}`);
            console.log(`   Active: ${this.tradeExecutor.getActivePositions().length}\n`);

        } catch (error) {
            console.error('❌ Position management error:', error);
        }
    }

    // ✅ Check exit conditions for all positions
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