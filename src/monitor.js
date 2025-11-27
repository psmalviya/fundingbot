// src/monitor.js
const config = require('./config');

class Monitor {
    constructor() {
        this.startTime = Date.now();
        this.tradeCount = 0;
        this.totalFundingCollected = 0;
        this.totalPnl = 0;
    }

    printStartupMessage(balance) {
        console.log(`
🤖 ===== FUNDING BOT STARTED =====
💰 Initial Balance: $${balance.toFixed(2)}
🎯 Configuration:
   - Number of Tokens: ${config.NUMBER_OF_TOKENS}
   - Leverage: ${config.LEVERAGE}x
   - Reserved Amount: $${config.RESERVED_AMOUNT}
   - Min Funding Rate: ${config.MIN_FUNDING_RATE}%
   - Trading Interval: 5 minutes
   - Auto Scan All Coins: ✅ ENABLED
⏰ Started at: ${new Date().toLocaleString()}
================================
        `);
    }

    async printStatus(tradeExecutor) {
        try {
            if (!tradeExecutor || typeof tradeExecutor.getActivePositions !== 'function') {
                console.log('❌ Trade executor not available for status');
                return;
            }

            const activePositions = tradeExecutor.getActivePositions();
            const currentBalance = await tradeExecutor.getFutureBalance();
            
            console.log(`
📊 === LIVE BOT STATUS ===
⏰ Uptime: ${this.formatUptime()}
💰 Current Balance: $${currentBalance.toFixed(2)}
📈 Active Positions: ${activePositions.length}
🔄 Total Trades: ${this.tradeCount}
💵 Total Funding Collected: $${this.totalFundingCollected.toFixed(4)}
📊 PnL: $${this.totalPnl.toFixed(2)}
            `);

            // Display active positions if any
            if (activePositions.length > 0) {
                console.log('📋 Active Positions:');
                activePositions.forEach(([symbol, position], index) => {
                    console.log(`   ${index + 1}. ${symbol}: ${position.direction} ${position.quantity.toFixed(4)} coins`);
                    console.log(`      📊 Entry: $${position.entryPrice.toFixed(4)} | Funding: ${position.fundingRate.toFixed(4)}%`);
                });
            } else {
                console.log('📋 Active Positions: No active positions');
            }
            
            console.log('=====================');
            
        } catch (error) {
            console.log('❌ Error generating status:', error.message);
        }
    }

    logTrade(coin, direction, fundingRate, quantity, price) {
        this.tradeCount++;
        const tradeValue = quantity * price;
        console.log(`📝 Trade #${this.tradeCount}: ${direction} ${quantity.toFixed(4)} ${coin} | Value: $${tradeValue.toFixed(2)} | Funding: ${fundingRate.toFixed(4)}%`);
    }

    logFundingCollection(coin, fundingRate, amount) {
        this.totalFundingCollected += amount;
        console.log(`💰 Funding Collected: ${coin} - ${fundingRate.toFixed(4)}% = $${amount.toFixed(4)} | Total: $${this.totalFundingCollected.toFixed(4)}`);
    }

    logPositionUpdate(coin, oldPnl, newPnl) {
        const pnlChange = newPnl - oldPnl;
        this.totalPnl += pnlChange;
        
        const status = pnlChange >= 0 ? '📈' : '📉';
        console.log(`${status} PnL Update: ${coin} - ${pnlChange >= 0 ? '+' : ''}$${pnlChange.toFixed(2)} | Total PnL: $${this.totalPnl.toFixed(2)}`);
    }

    logTrendChange(oldTrend, newTrend) {
        console.log(`🔄 TREND CHANGE: ${oldTrend} → ${newTrend} | ${new Date().toLocaleTimeString()}`);
    }

    logMarketScan(coinsScanned, coinsFound) {
        console.log(`🔍 Market Scan: ${coinsScanned} coins scanned | ${coinsFound} with significant funding`);
    }

    logError(error, context) {
        console.log(`❌ ERROR [${context}]: ${error.message}`);
    }

    formatUptime() {
        const uptime = Date.now() - this.startTime;
        const hours = Math.floor(uptime / (1000 * 60 * 60));
        const minutes = Math.floor((uptime % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((uptime % (1000 * 60)) / 1000);
        return `${hours}h ${minutes}m ${seconds}s`;
    }

    // Performance summary
    printPerformanceSummary() {
        const uptime = this.formatUptime();
        const uptimeHours = Math.max(1, (Date.now() - this.startTime) / (1000 * 60 * 60));
        const hourlyFunding = this.totalFundingCollected / uptimeHours;
        
        console.log(`
🎯 === PERFORMANCE SUMMARY ===
⏰ Total Uptime: ${uptime}
💰 Total Funding: $${this.totalFundingCollected.toFixed(4)}
📈 Total PnL: $${this.totalPnl.toFixed(2)}
📊 Hourly Funding Rate: $${hourlyFunding.toFixed(4)}
🔄 Total Trades: ${this.tradeCount}
📈 Success Rate: ${this.tradeCount > 0 ? 'Calculating...' : 'N/A'}
=======================
        `);
    }
}

module.exports = Monitor;