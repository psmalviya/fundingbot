// src/strategy.js
const config = require('./config');

class Strategy {
    constructor() {
        this.fundingScanner = null;
        this.tradeExecutor = null;
        this.indicators = null;
        this.lastBTCTrend = null;
        this.lastExecutionTime = 0;
    }

    setFundingScanner(fundingScanner) {
        this.fundingScanner = fundingScanner;
        console.log('Funding scanner set in strategy');
    }

    setTradeExecutor(tradeExecutor) {
        this.tradeExecutor = tradeExecutor;
        console.log('Trade executor set in strategy');
    }

    setIndicators(indicators) {
        this.indicators = indicators;
        console.log('Indicators set in strategy');
    }

    // Main execution function
    async execute(btcTrend) {
        // Component validation
        if (!this.tradeExecutor || !this.fundingScanner || !this.indicators) {
            console.error('Components not initialized');
            return;
        }

        try {
            console.log('\n' + '='.repeat(60));
            console.log(`EXECUTING ${btcTrend} STRATEGY`);
            console.log('='.repeat(60));

            // Step 1: Get funding data
            const fundingData = await this.fundingScanner.getFundingLeaderboard();
            if (fundingData.length === 0) {
                console.log('No funding data available');
                return;
            }

            // Step 2: Filter coins based on BTC trend
            const filteredCoins = await this.fundingScanner.filterCoinsByTrend(fundingData, btcTrend);
            if (filteredCoins.length === 0) {
                console.log(`No suitable coins found for ${btcTrend} trend`);
                await this.tradeExecutor.closeAllPositions();
                return;
            }

            // Step 3: Position management
            await this.managePositions(filteredCoins, btcTrend);

            // Step 4: Print status
            this.tradeExecutor.printActivePositions();

            this.lastExecutionTime = Date.now();

        } catch (error) {
            console.error('Strategy execution error:', error);
        }
    }

    // Position management logic
    async managePositions(filteredCoins, btcTrend) {
        try {
            const activePositions = this.tradeExecutor.getActivePositions();
            const activeSymbols = activePositions.map(([symbol]) => symbol);
            const targetSymbols = filteredCoins.map(c => c.symbol);

            console.log(`\nPosition Management:`);
            console.log(`   Current: ${activePositions.length} positions`);
            console.log(`   Target: ${filteredCoins.length} positions`);

            // Close positions not in target list
            let closedCount = 0;
            for (let [symbol, position] of activePositions) {
                if (!targetSymbols.includes(symbol)) {
                    console.log(`Closing ${symbol} - Not in target list`);
                    await this.tradeExecutor.closePosition(symbol);
                    closedCount++;
                    await this.delay(500);
                }
            }

            // Open new positions
            let openedCount = 0;
            for (let coinData of filteredCoins) {
                if (!activeSymbols.includes(coinData.symbol)) {
                    const direction = btcTrend === 'LONG' ? 'BUY' : 'SELL';
                    console.log(`\nOpening ${direction} position: ${coinData.symbol}`);
                    console.log(`   Funding Rate: ${coinData.fundingRate.toFixed(4)}%`);

                    await this.tradeExecutor.executeTrade(
                        coinData.symbol,
                        direction,
                        coinData.fundingRate
                    );
                    openedCount++;

                    await this.delay(1000); // Rate limit protection
                }
            }

            console.log(`\nPosition Management Complete:`);
            console.log(`   Opened: ${openedCount}`);
            console.log(`   Closed: ${closedCount}`);
            console.log(`   Active: ${this.tradeExecutor.getActivePositions().length}`);

        } catch (error) {
            console.error('Position management error:', error);
        }
    }

    // Handle BTC trend change
    async onTrendChange(newTrend) {
        if (!this.tradeExecutor) {
            console.error('Trade executor not available');
            return;
        }

        // Trend reversal detection
        if (this.lastBTCTrend && this.lastBTCTrend !== newTrend) {
            console.log('\n' + 'TREND REVERSAL DETECTED'.repeat(3));
            console.log(`TREND REVERSAL: ${this.lastBTCTrend} → ${newTrend}`);
            console.log('TREND REVERSAL DETECTED'.repeat(3));
            console.log('Closing ALL positions due to trend change...\n');

            await this.tradeExecutor.closeAllPositions();

            console.log('Waiting 10 seconds before opening new positions...');
            await this.delay(10000);
        }

        this.lastBTCTrend = newTrend;
    }

    // Utility delay function
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = Strategy;



