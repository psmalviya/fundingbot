// src/bot.js - TREND FOLLOWING VERSION
require('dotenv').config();

class FundingBot {
    constructor() {
        this.config = require('./config');
        this.Exchange = require('./exchanges');
        this.Indicators = require('./indicators');
        this.FundingScanner = require('./fundingScanner');
        this.Strategy = require('./strategy');
        this.TradeExecutor = require('./tradeExecutor');
        this.Monitor = require('./monitor');
        
        this.isRunning = false;
        this.isCycleRunning = false;
        this.isMonitoring = false;
        this.currentTrend = null;  // ✅ Track current trend
    }

    async initializeComponents() {
        try {
            console.log('🚀 Initializing Trend Following Bot...\n');
            
            this.exchange = new this.Exchange();
            await this.exchange.loadMarkets();
            
            this.tradeExecutor = new this.TradeExecutor();
            this.fundingScanner = new this.FundingScanner();
            this.indicators = new this.Indicators();
            
            this.strategy = new this.Strategy();
            this.strategy.setTradeExecutor(this.tradeExecutor);
            this.strategy.setFundingScanner(this.fundingScanner);
            this.strategy.setIndicators(this.indicators);
            
            this.monitor = new this.Monitor();
            
            console.log('✅ All components initialized\n');
            
        } catch (error) {
            console.error('❌ Component initialization failed:', error.message);
            throw error;
        }
    }

    async initialize() {
        try {
            console.log('🤖 Starting Trend Following Funding Bot...\n');
            await this.initializeComponents();

            const connected = await this.exchange.isConnected();
            if (!connected) {
                console.log('⚠️ Exchange connection issues - continuing anyway...');
            } else {
                console.log('✅ Exchange connected');
            }

            const balance = await this.tradeExecutor.getFutureBalance();
            this.monitor.printStartupMessage(balance);
            
            this.isRunning = true;
            console.log('✅ Bot initialized successfully\n');
            
        } catch (error) {
            console.error('❌ Init failed:', error.message);
            console.log('🔄 Starting in fallback mode...');
            this.isRunning = true;
        }
    }

    // ✅ NEW: Check for trend reversal
    async checkTrendReversal(newTrend) {
        // First time - no previous trend
        if (this.currentTrend === null) {
            this.currentTrend = newTrend;
            console.log(`📊 Initial trend set to: ${newTrend}`);
            return false;
        }

        // Trend changed
        if (this.currentTrend !== newTrend) {
            console.log(`\n⚠️  TREND REVERSAL DETECTED!`);
            console.log(`   Previous: ${this.currentTrend}`);
            console.log(`   New: ${newTrend}`);
            return true;
        }

        // Trend unchanged
        console.log(`✅ Trend unchanged: ${newTrend}`);
        return false;
    }

    // ✅ Main trading cycle - TREND FOLLOWING
    async executeTradingCycle() {
        if (this.isCycleRunning) {
            console.log('⏳ Previous cycle still running... skipping');
            return;
        }

        this.isCycleRunning = true;

        try {
            console.log('\n' + '='.repeat(70));
            console.log('🔄 TRADING CYCLE STARTED');
            console.log('='.repeat(70));
            
            // ✅ Step 1: Get BTC trend from TEMA200 (4H)
            console.log('\n📊 Step 1: Analyzing BTC trend (TEMA200 4H)...');
            const btcTrend = await this.indicators.getBTCTrend4h();
            
            // ✅ Step 2: Check for trend reversal
            console.log('\n🔄 Step 2: Checking for trend reversal...');
            const trendReversed = await this.checkTrendReversal(btcTrend);
            
            if (trendReversed) {
                // ✅ Close ALL positions on trend reversal
                console.log('\n🚨 Closing all positions due to trend reversal...');
                await this.tradeExecutor.closeAllPositions('TREND_REVERSAL');
                
                // Update current trend
                this.currentTrend = btcTrend;
                
                // Small delay before opening new positions
                await this.delay(2000);
            }
            
            // ✅ Step 3: Execute strategy based on current trend
            console.log('\n🎯 Step 3: Executing strategy...');
            await this.strategy.execute(btcTrend);
            
            // ✅ Step 4: Print status
            console.log('\n📊 Step 4: Status update...');
            await this.monitor.printStatus(this.tradeExecutor);
            
            console.log('\n✅ Trading cycle completed successfully');
            console.log('='.repeat(70));
            
        } catch (error) {
            console.error('❌ Trading cycle error:', error);
            this.monitor.logError(error, 'Trading Cycle');
        } finally {
            this.isCycleRunning = false;
        }
    }

    // ✅ Position monitoring - ONLY for Stop Loss (No TP)
    async executeMonitoringCycle() {
        if (!this.config.ENABLE_POSITION_MONITORING) {
            return;
        }

        if (this.isMonitoring) {
            return;
        }

        this.isMonitoring = true;

        try {
            const activePositions = this.tradeExecutor.getActivePositions();
            
            if (activePositions.length > 0) {
                console.log('\n👀 Monitoring positions for Stop Loss...');
                await this.tradeExecutor.monitorPositions();
            }
            
        } catch (error) {
            console.error('❌ Monitoring cycle error:', error);
        } finally {
            this.isMonitoring = false;
        }
    }

    // ✅ Schedule trading cycles (runs forever until Ctrl+C)
    scheduleNextCycle() {
        if (!this.isRunning) return;

        const delay = this.config.TRADING_INTERVAL;
        console.log(`\n⏰ Next trend check & trading cycle in ${delay / 60000} minutes...`);

        setTimeout(async () => {
            await this.executeTradingCycle();
            this.scheduleNextCycle();  // ✅ Loop forever
        }, delay);
    }

    // ✅ Schedule monitoring cycles (for SL only)
    scheduleMonitoring() {
        if (!this.isRunning || !this.config.ENABLE_POSITION_MONITORING) {
            return;
        }

        const delay = this.config.POSITION_MONITOR_INTERVAL;

        setInterval(async () => {
            await this.executeMonitoringCycle();
        }, delay);

        console.log(`✅ Position monitoring enabled (SL check every ${delay / 1000}s)`);
    }

    // ✅ Start bot (runs forever)
    async start() {
        try {
            await this.initialize();
            
            // First immediate cycle
            await this.executeTradingCycle();

            // Schedule recurring cycles (FOREVER until Ctrl+C)
            this.scheduleNextCycle();

            // Start position monitoring (SL only)
            this.scheduleMonitoring();

            console.log('\n🎯 Trend Following Bot is now RUNNING!');
            console.log('━'.repeat(70));
            console.log(`📊 Strategy: BTC TEMA200 (4H) Trend Following`);
            console.log(`🔄 Trend Check: Every ${this.config.TRADING_INTERVAL / 60000} minutes`);
            console.log(`👀 Stop Loss Monitor: Every ${this.config.POSITION_MONITOR_INTERVAL / 1000} seconds`);
            console.log(`🛡️  Stop Loss: ${this.config.STOP_LOSS_PERCENT}%`);
            console.log(`🎯 Take Profit: DISABLED (Close on trend reversal only)`);
            console.log('━'.repeat(70));
            console.log('\n📋 Bot Behavior:');
            console.log('   ✅ Opens positions based on BTC trend');
            console.log('   ✅ Holds positions as long as trend continues');
            console.log('   ✅ Closes ALL positions when trend reverses');
            console.log('   ✅ Reopens positions in new trend direction');
            console.log('   ✅ Only exits on: Trend Reversal OR Stop Loss (5%)');
            console.log('\n⚠️  Bot will run forever until you press Ctrl+C');
            console.log('ℹ️  Press Ctrl+C to safely stop and close all positions\n');
            
        } catch (error) {
            console.error('❌ Bot failed to start:', error);
            process.exit(1);
        }
    }

    stop() {
        this.isRunning = false;
        console.log('\n🛑 Bot stopped by user');
    }

    async emergencyStop() {
        console.log('\n🚨 EMERGENCY STOP INITIATED!');
        this.isRunning = false;
        
        try {
            if (this.tradeExecutor) {
                await this.tradeExecutor.closeAllPositions('EMERGENCY');
                console.log('✅ All positions closed');
            }
        } catch (error) {
            console.error('❌ Error during emergency stop:', error);
        }
        
        process.exit(0);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// ✅ Graceful shutdown on Ctrl+C
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutdown signal received (Ctrl+C)...');
    const bot = global.botInstance;
    
    if (bot) {
        console.log('📊 Generating performance summary...');
        bot.monitor.printPerformanceSummary();
        
        if (bot.tradeExecutor) {
            console.log('🔒 Closing all positions safely...');
            try {
                await bot.tradeExecutor.closeAllPositions('USER_STOP');
                console.log('✅ All positions closed safely');
            } catch (e) {
                console.log('⚠️ Error closing positions:', e.message);
            }
        }
    }
    
    console.log('👋 Bot stopped. Goodbye!');
    process.exit(0);
});

// Error handlers
process.on('uncaughtException', (error) => {
    console.error('💥 UNCAUGHT EXCEPTION:', error);
    const bot = global.botInstance;
    if (bot) {
        bot.emergencyStop().catch(() => process.exit(1));
    } else {
        process.exit(1);
    }
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('💥 UNHANDLED REJECTION:', reason);
});

// ✅ Start bot (runs forever)
if (require.main === module) {
    const bot = new FundingBot();
    global.botInstance = bot;
    
    console.log('🚀 Starting Trend Following Funding Bot...');
    console.log('⚠️  This bot will run continuously until you stop it with Ctrl+C\n');
    
    bot.start().catch(err => {
        console.error('❌ Bot crashed:', err);
        process.exit(1);
    });
}

module.exports = FundingBot;