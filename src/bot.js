// src/bot.js - ENHANCED MULTI-FACTOR STRATEGY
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
        this.currentTrend = null;
    }

    async initializeComponents() {
        try {
            console.log('🚀 Initializing Enhanced Multi-Factor Bot...\n');
            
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
            console.error('❌ Initialization failed:', error.message);
            throw error;
        }
    }

    async initialize() {
        try {
            console.log('🤖 Starting Enhanced Multi-Factor Funding Bot...\n');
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
            this.isRunning = true;
        }
    }

    async checkTrendReversal(newTrend) {
        if (this.currentTrend === null) {
            this.currentTrend = newTrend;
            console.log(`📊 Initial BTC trend: ${newTrend}`);
            return false;
        }

        if (this.currentTrend !== newTrend) {
            console.log(`\n⚠️  BTC TREND REVERSAL!`);
            console.log(`   ${this.currentTrend} → ${newTrend}`);
            return true;
        }

        console.log(`✅ BTC trend stable: ${newTrend}`);
        return false;
    }

    // ✅ MAIN TRADING CYCLE
    async executeTradingCycle() {
        if (this.isCycleRunning) {
            console.log('⏳ Previous cycle still running...');
            return;
        }

        this.isCycleRunning = true;

        try {
            console.log('\n' + '═'.repeat(70));
            console.log('🔄 TRADING CYCLE STARTED');
            console.log('═'.repeat(70));
            
            // Step 1: Get BTC trend
            console.log('\n📊 Step 1: Analyzing BTC trend...');
            const btcTrend = await this.indicators.getBTCTrend4h();
            
            // Step 2: Check trend reversal
            console.log('\n🔄 Step 2: Checking for trend reversal...');
            const trendReversed = await this.checkTrendReversal(btcTrend);
            
            if (trendReversed) {
                console.log('\n🚨 Closing all positions (trend reversal)...');
                await this.tradeExecutor.closeAllPositions('TREND_REVERSAL');
                this.currentTrend = btcTrend;
                await this.delay(2000);
            }
            
            // Step 3: Execute enhanced strategy
            console.log('\n🎯 Step 3: Executing enhanced strategy...');
            await this.strategy.execute(btcTrend);
            
            // Step 4: Check exit conditions
            console.log('\n🚪 Step 4: Checking exit conditions...');
            await this.strategy.checkExitConditions();
            
            // Step 5: Status update
            console.log('\n📊 Step 5: Status update...');
            await this.monitor.printStatus(this.tradeExecutor);
            
            console.log('\n✅ Trading cycle completed');
            console.log('═'.repeat(70));
            
        } catch (error) {
            console.error('❌ Trading cycle error:', error);
            this.monitor.logError(error, 'Trading Cycle');
        } finally {
            this.isCycleRunning = false;
        }
    }

    // ✅ Position monitoring (SL + Exit Conditions)
    async executeMonitoringCycle() {
        if (!this.config.ENABLE_POSITION_MONITORING || this.isMonitoring) {
            return;
        }

        this.isMonitoring = true;

        try {
            const activePositions = this.tradeExecutor.getActivePositions();
            
            if (activePositions.length > 0) {
                await this.tradeExecutor.monitorPositions();
            }
            
        } catch (error) {
            console.error('❌ Monitoring error:', error);
        } finally {
            this.isMonitoring = false;
        }
    }

    scheduleNextCycle() {
        if (!this.isRunning) return;

        const delay = this.config.TRADING_INTERVAL;
        console.log(`\n⏰ Next cycle in ${delay / 60000} minutes...\n`);

        setTimeout(async () => {
            await this.executeTradingCycle();
            this.scheduleNextCycle();
        }, delay);
    }

    scheduleMonitoring() {
        if (!this.isRunning || !this.config.ENABLE_POSITION_MONITORING) {
            return;
        }

        const delay = this.config.POSITION_MONITOR_INTERVAL;

        setInterval(async () => {
            await this.executeMonitoringCycle();
        }, delay);

        console.log(`✅ Position monitoring enabled (every ${delay / 1000}s)`);
    }

    async start() {
        try {
            await this.initialize();
            
            // First cycle
            await this.executeTradingCycle();

            // Schedule recurring cycles
            this.scheduleNextCycle();
            this.scheduleMonitoring();

            console.log('\n🎯 ENHANCED MULTI-FACTOR BOT RUNNING!');
            console.log('━'.repeat(70));
            console.log(`📊 Strategy: Multi-Timeframe + Scoring System`);
            console.log(`🔍 Scanning: Top ${this.config.SCAN_TOP_N_TOKENS} tokens by volume`);
            console.log(`📈 Timeframes: ${this.config.TREND_TIMEFRAMES.join(', ')}`);
            console.log(`🏆 Min Score: ${this.config.MIN_SCORE}/6`);
            console.log(`⏰ Funding Priority: ${this.config.ENABLE_FUNDING_TIME_PRIORITY ? 'ENABLED' : 'DISABLED'}`);
            console.log(`🛡️  BTC Safety Filter: ${this.config.ENABLE_BTC_SAFETY ? 'ENABLED' : 'DISABLED'}`);
            console.log(`🚪 Exit Conditions: ${Object.keys(this.config.EXIT_CONDITIONS).filter(k => this.config.EXIT_CONDITIONS[k]).join(', ')}`);
            console.log('━'.repeat(70));
            console.log('\n📋 Key Features:');
            console.log('   ✅ Multi-timeframe trend confirmation (1H, 4H, 1D)');
            console.log('   ✅ 6-factor scoring system');
            console.log('   ✅ OI direction analysis');
            console.log('   ✅ ATR, spread, volume surge filters');
            console.log('   ✅ VWAP alignment check');
            console.log('   ✅ Liquidation zone avoidance');
            console.log('   ✅ Funding time prioritization');
            console.log('   ✅ BTC safety filter');
            console.log('   ✅ Dynamic exit conditions');
            console.log('\n⚠️  Press Ctrl+C to safely stop\n');
            
        } catch (error) {
            console.error('❌ Bot failed to start:', error);
            process.exit(1);
        }
    }

    stop() {
        this.isRunning = false;
        console.log('\n🛑 Bot stopped');
    }

    async emergencyStop() {
        console.log('\n🚨 EMERGENCY STOP!');
        this.isRunning = false;
        
        try {
            if (this.tradeExecutor) {
                await this.tradeExecutor.closeAllPositions('EMERGENCY');
                console.log('✅ All positions closed');
            }
        } catch (error) {
            console.error('❌ Emergency stop error:', error);
        }
        
        process.exit(0);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutdown signal received...');
    const bot = global.botInstance;
    
    if (bot) {
        console.log('📊 Generating summary...');
        bot.monitor.printPerformanceSummary();
        
        if (bot.tradeExecutor) {
            console.log('🔒 Closing all positions...');
            try {
                await bot.tradeExecutor.closeAllPositions('USER_STOP');
                console.log('✅ Positions closed');
            } catch (e) {
                console.log('⚠️ Error:', e.message);
            }
        }
    }
    
    console.log('👋 Bot stopped. Goodbye!');
    process.exit(0);
});

process.on('uncaughtException', (error) => {
    console.error('💥 UNCAUGHT EXCEPTION:', error);
    const bot = global.botInstance;
    if (bot) {
        bot.emergencyStop().catch(() => process.exit(1));
    } else {
        process.exit(1);
    }
});

process.on('unhandledRejection', (reason) => {
    console.error('💥 UNHANDLED REJECTION:', reason);
});

// Start bot
if (require.main === module) {
    const bot = new FundingBot();
    global.botInstance = bot;
    
    console.log('🚀 Starting Enhanced Multi-Factor Funding Bot...');
    console.log('━'.repeat(70));
    console.log('📊 Features:');
    console.log('   • Multi-timeframe trend analysis (1H, 4H, 1D)');
    console.log('   • 6-factor scoring system');
    console.log('   • Funding time prioritization');
    console.log('   • BTC safety filter');
    console.log('   • Dynamic exit conditions');
    console.log('━'.repeat(70) + '\n');
    
    bot.start().catch(err => {
        console.error('❌ Bot crashed:', err);
        process.exit(1);
    });
}

module.exports = FundingBot;