
// /*
// // src/bot.js - FIXED: POSITION PERSISTENCE + EXCHANGE STOP LOSS
// require('dotenv').config();

// class FundingBot {
//     constructor() {
//         this.config = require('./config');
//         this.Exchange = require('./exchanges');
//         this.Indicators = require('./indicators');
//         this.FundingScanner = require('./fundingScanner');
//         this.Strategy = require('./strategy');
//         this.TradeExecutor = require('./tradeExecutor');
//         this.Monitor = require('./monitor');
        
//         this.isRunning = false;
//         this.isCycleRunning = false;
//         this.isMonitoring = false;
//         this.currentTrend = null;
//     }

//     async initializeComponents() {
//         try {
//             console.log('🚀 Initializing Bot...\n');
            
//             this.exchange = new this.Exchange();
//             await this.exchange.loadMarkets();
            
//             this.tradeExecutor = new this.TradeExecutor();
//             this.fundingScanner = new this.FundingScanner();
//             this.indicators = new this.Indicators();
            
//             this.strategy = new this.Strategy();
//             this.strategy.setTradeExecutor(this.tradeExecutor);
//             this.strategy.setFundingScanner(this.fundingScanner);
//             this.strategy.setIndicators(this.indicators);
            
//             this.monitor = new this.Monitor();
            
//             console.log('✅ Components initialized\n');
            
//         } catch (error) {
//             console.error('❌ Init failed:', error.message);
//             throw error;
//         }
//     }

//     async initialize() {
//         try {
//             console.log('🤖 Starting Funding Bot...\n');
//             await this.initializeComponents();

//             const connected = await this.exchange.isConnected();
//             if (!connected) {
//                 console.log('⚠️ Exchange connection issues - continuing...');
//             } else {
//                 console.log('✅ Exchange connected');
//             }

//             // ✅ CRITICAL: Sync positions from exchange on startup
//             await this.tradeExecutor.syncPositionsWithExchange();
            
//             // Display current positions
//             this.tradeExecutor.printActivePositions();

//             const balance = await this.tradeExecutor.getFutureBalance();
//             this.monitor.printStartupMessage(balance);
            
//             this.isRunning = true;
//             console.log('✅ Bot initialized\n');
            
//         } catch (error) {
//             console.error('❌ Init error:', error.message);
//             this.isRunning = true; // Continue anyway
//         }
//     }

//     async checkTrendReversal(newTrend) {
//         if (this.currentTrend === null) {
//             this.currentTrend = newTrend;
//             console.log(`📊 Initial BTC trend: ${newTrend}`);
//             return false;
//         }

//         if (this.currentTrend !== newTrend) {
//             console.log(`\n⚠️  BTC TREND REVERSAL!`);
//             console.log(`   ${this.currentTrend} → ${newTrend}`);
//             return true;
//         }

//         console.log(`✅ BTC trend stable: ${newTrend}`);
//         return false;
//     }

//     async executeTradingCycle() {
//         if (this.isCycleRunning) {
//             console.log('⏳ Previous cycle running...');
//             return;
//         }

//         this.isCycleRunning = true;

//         try {
//             console.log('\n' + '═'.repeat(70));
//             console.log('🔄 TRADING CYCLE');
//             console.log('═'.repeat(70));
            
//             // Step 1: Get BTC trend
//             console.log('\n📊 Step 1: BTC trend analysis...');
//             const btcTrend = await this.indicators.getBTCTrend4h();
            
//             // Step 2: Check reversal
//             console.log('\n🔄 Step 2: Trend reversal check...');
//             const trendReversed = await this.checkTrendReversal(btcTrend);
            
//             if (trendReversed) {
//                 console.log('\n🚨 Closing all (trend reversal)...');
//                 await this.tradeExecutor.closeAllPositions('TREND_REVERSAL');
//                 this.currentTrend = btcTrend;
//                 await this.delay(2000);
//             }
            
//             // Step 3: Execute strategy
//             console.log('\n🎯 Step 3: Strategy execution...');
//             await this.strategy.execute(btcTrend);
            
//             // Step 4: Exit conditions
//             console.log('\n🚪 Step 4: Exit checks...');
//             await this.strategy.checkExitConditions();
            
//             // Step 5: Status
//             console.log('\n📊 Step 5: Status...');
//             await this.monitor.printStatus(this.tradeExecutor);
            
//             console.log('\n✅ Cycle complete');
//             console.log('═'.repeat(70));
            
//         } catch (error) {
//             console.error('❌ Cycle error:', error);
//             this.monitor.logError(error, 'Trading Cycle');
//         } finally {
//             this.isCycleRunning = false;
//         }
//     }

//     async executeMonitoringCycle() {
//         if (!this.config.ENABLE_POSITION_MONITORING || this.isMonitoring) {
//             return;
//         }

//         this.isMonitoring = true;

//         try {
//             const activePositions = this.tradeExecutor.getActivePositions();
            
//             if (activePositions.length > 0) {
//                 await this.tradeExecutor.monitorPositions();
//             }
            
//         } catch (error) {
//             console.error('❌ Monitoring error:', error);
//         } finally {
//             this.isMonitoring = false;
//         }
//     }

//     scheduleNextCycle() {
//         if (!this.isRunning) return;

//         const delay = this.config.TRADING_INTERVAL;
//         console.log(`\n⏰ Next cycle: ${delay / 60000}min\n`);

//         setTimeout(async () => {
//             await this.executeTradingCycle();
//             this.scheduleNextCycle();
//         }, delay);
//     }

//     scheduleMonitoring() {
//         if (!this.isRunning || !this.config.ENABLE_POSITION_MONITORING) {
//             return;
//         }

//         const delay = this.config.POSITION_MONITOR_INTERVAL;

//         setInterval(async () => {
//             await this.executeMonitoringCycle();
//         }, delay);

//         console.log(`✅ Monitoring enabled (${delay / 1000}s)`);
//     }

//     async start() {
//         try {
//             await this.initialize();
            
//             // First cycle
//             await this.executeTradingCycle();

//             // Schedule cycles
//             this.scheduleNextCycle();
//             this.scheduleMonitoring();

//             console.log('\n🎯 BOT RUNNING!');
//             console.log('━'.repeat(70));
//             console.log(`📊 Strategy: Multi-Timeframe + Funding Priority`);
//             console.log(`🔍 Scanning: ${this.config.SCAN_TOP_N_TOKENS} tokens`);
//             console.log(`📈 Timeframes: ${this.config.TREND_TIMEFRAMES.join(', ')}`);
//             console.log(`💰 Leverage: ${this.config.LEVERAGE}x`);
//             console.log(`🛡️  Stop Loss: ${this.config.STOP_LOSS_PERCENT}% (Exchange-based)`);
//             console.log(`🎯 Min Funding: ${this.config.MIN_FUNDING_RATE}%`);
//             console.log(`⏰ Funding Priority: ${this.config.ENABLE_FUNDING_TIME_PRIORITY ? 'ON' : 'OFF'}`);
//             console.log(`🛡️  BTC Safety: ${this.config.ENABLE_BTC_SAFETY ? 'ON' : 'OFF'}`);
//             console.log('━'.repeat(70));
//             console.log('\n📋 Features:');
//             console.log('   ✅ Multi-timeframe trend (1H, 4H, 1D)');
//             console.log('   ✅ Funding rate priority (0.05%+)');
//             console.log('   ✅ Exchange stop loss (persists on restart)');
//             console.log('   ✅ Position sync on startup');
//             console.log('   ✅ Exit condition monitoring');
//             console.log('\n⚠️  Press Ctrl+C to stop\n');
            
//         } catch (error) {
//             console.error('❌ Start failed:', error);
//             process.exit(1);
//         }
//     }

//     stop() {
//         this.isRunning = false;
//         console.log('\n🛑 Bot stopped');
//         console.log('⚠️  Open positions remain with exchange stop losses');
//         console.log('💡 Restart to resume monitoring\n');
//     }

//     async emergencyStop() {
//         console.log('\n🚨 EMERGENCY STOP!');
//         this.isRunning = false;
        
//         try {
//             if (this.tradeExecutor) {
//                 await this.tradeExecutor.closeAllPositions('EMERGENCY');
//                 console.log('✅ All closed');
//             }
//         } catch (error) {
//             console.error('❌ Emergency error:', error);
//         }
        
//         process.exit(0);
//     }

//     delay(ms) {
//         return new Promise(resolve => setTimeout(resolve, ms));
//     }
// }

// // Graceful shutdown
// process.on('SIGINT', async () => {
//     console.log('\n🛑 Shutdown signal...');
//     const bot = global.botInstance;
    
//     if (bot) {
//         console.log('📊 Summary...');
//         bot.monitor.printPerformanceSummary();
        
//         console.log('\n⚠️  IMPORTANT: Positions remain open with exchange stop losses');
//         console.log('💡 Restart bot to resume monitoring');
//         console.log('💡 Or manually close on exchange\n');
//     }
    
//     console.log('👋 Goodbye!');
//     process.exit(0);
// });

// process.on('uncaughtException', (error) => {
//     console.error('💥 UNCAUGHT:', error);
//     const bot = global.botInstance;
//     if (bot) {
//         bot.emergencyStop().catch(() => process.exit(1));
//     } else {
//         process.exit(1);
//     }
// });

// process.on('unhandledRejection', (reason) => {
//     console.error('💥 UNHANDLED:', reason);
// });

// // Start
// if (require.main === module) {
//     const bot = new FundingBot();
//     global.botInstance = bot;
    
//     console.log('🚀 Starting Funding Bot...');
//     console.log('━'.repeat(70));
//     console.log('📊 Key Features:');
//     console.log('   • Funding rate priority (0.05%+)');
//     console.log('   • Exchange stop loss (1.2%)');
//     console.log('   • Position persistence');
//     console.log('   • Multi-timeframe trend');
//     console.log('━'.repeat(70) + '\n');
    
//     bot.start().catch(err => {
//         console.error('❌ Crashed:', err);
//         process.exit(1);
//     });
// }

// module.exports = FundingBot;

// */










// // src/bot.js - FIXED CONSTRUCTOR ISSUE
// require('dotenv').config();

// class FundingBot {
//     constructor() {
//         // ✅ FIX: Use require directly, not this.require
//         this.config = require('./config');
        
//         // ✅ FIX: Load classes correctly
//         const Exchange = require('./exchanges');
//         const Indicators = require('./indicators');
//         const FundingScanner = require('./fundingScanner');
//         const Strategy = require('./strategy');
//         const TradeExecutor = require('./tradeExecutor');
//         const Monitor = require('./monitor');
        
//         // Store the classes
//         this.Exchange = Exchange;
//         this.Indicators = Indicators;
//         this.FundingScanner = FundingScanner;
//         this.Strategy = Strategy;
//         this.TradeExecutor = TradeExecutor;
//         this.Monitor = Monitor;
        
//         this.isRunning = false;
//         this.isCycleRunning = false;
//         this.isMonitoring = false;
//     }

//     async initializeComponents() {
//         try {
//             console.log('🚀 Initializing Bot Components...\n');
            
//             // ✅ Initialize exchange
//             this.exchange = new this.Exchange();
//             try {
//                 await this.exchange.loadMarkets();
//             } catch (e) {
//                 console.log('⚠️ Market loading failed, continuing...');
//             }
            
//             // ✅ Initialize all components
//             this.tradeExecutor = new this.TradeExecutor();
//             this.fundingScanner = new this.FundingScanner();
//             this.indicators = new this.Indicators();
            
//             // ✅ Initialize strategy with dependencies
//             this.strategy = new this.Strategy();
//             this.strategy.setTradeExecutor(this.tradeExecutor);
//             this.strategy.setFundingScanner(this.fundingScanner);
//             this.strategy.setIndicators(this.indicators);
            
//             // ✅ Initialize monitor
//             this.monitor = new this.Monitor();
            
//             console.log('✅ All components initialized\n');
            
//         } catch (error) {
//             console.error('❌ Component init failed:', error.message);
//             console.error('   Stack:', error.stack);
//             throw error; // Don't continue if init fails
//         }
//     }

//     async initialize() {
//         try {
//             console.log('🤖 Starting Bidirectional Funding Bot...\n');
//             await this.initializeComponents();

//             const connected = await this.exchange.isConnected();
//             if (!connected) {
//                 console.log('⚠️ Connection issues - continuing anyway...');
//             } else {
//                 console.log('✅ Exchange connected');
//             }

//             const balance = await this.tradeExecutor.getFutureBalance();
//             this.monitor.printStartupMessage(balance);
            
//             // ✅ CRITICAL: Sync existing positions from exchange on startup
//             if (!this.config.DRY_RUN) {
//                 await this.tradeExecutor.syncPositionsWithExchange();
//             }
            
//             this.isRunning = true;
//             console.log('✅ Bot initialized\n');
            
//         } catch (error) {
//             console.error('❌ Init error:', error.message);
//             console.error('   Stack:', error.stack);
//             throw error; // Exit if initialization fails
//         }
//     }

//     async executeTradingCycle() {
//         if (this.isCycleRunning) {
//             console.log('⏳ Cycle running... skipping');
//             return;
//         }

//         this.isCycleRunning = true;

//         try {
//             console.log('\n' + '='.repeat(70));
//             console.log('🔄 TRADING CYCLE');
//             console.log('='.repeat(70));
            
//             // Check if strategy exists
//             if (!this.strategy) {
//                 console.log('❌ Strategy not initialized');
//                 return;
//             }
            
//             // Step 1: Execute strategy (scan + open positions)
//             console.log('\n📊 Step 1: Strategy execution...');
//             await this.strategy.execute();
            
//             // Step 2: Check exit conditions
//             console.log('\n🚪 Step 2: Exit checks...');
//             await this.strategy.checkExitConditions();
            
//             // Step 3: Status
//             console.log('\n📊 Step 3: Status...');
//             await this.monitor.printStatus(this.tradeExecutor);
            
//             console.log('\n✅ Cycle complete');
//             console.log('='.repeat(70));
            
//         } catch (error) {
//             console.error('❌ Cycle error:', error.message);
//             console.error('   Stack:', error.stack);
//         } finally {
//             this.isCycleRunning = false;
//         }
//     }

//     async executeMonitoringCycle() {
//         if (!this.config.ENABLE_POSITION_MONITORING) {
//             return;
//         }

//         if (this.isMonitoring) {
//             return;
//         }

//         this.isMonitoring = true;

//         try {
//             if (this.tradeExecutor && this.tradeExecutor.monitorPositions) {
//                 await this.tradeExecutor.monitorPositions();
//             }
//         } catch (error) {
//             console.error('❌ Monitor error:', error.message);
//         } finally {
//             this.isMonitoring = false;
//         }
//     }

//     scheduleNextCycle() {
//         if (!this.isRunning) return;

//         const delay = this.config.TRADING_INTERVAL;
//         console.log(`\n⏰ Next cycle in ${delay / 60000} minutes...`);

//         setTimeout(async () => {
//             await this.executeTradingCycle();
//             this.scheduleNextCycle();
//         }, delay);
//     }

//     scheduleMonitoring() {
//         if (!this.isRunning || !this.config.ENABLE_POSITION_MONITORING) {
//             return;
//         }

//         const delay = this.config.POSITION_MONITOR_INTERVAL;

//         setInterval(async () => {
//             await this.executeMonitoringCycle();
//         }, delay);

//         console.log(`✅ Position monitoring: Every ${delay / 1000}s (includes funding flip check)`);
//     }
// scheduleMarketRefresh() {
//     if (!this.isRunning) {
//         return;
//     }

//     const refreshInterval = 3600000; // 1 hour

//     setInterval(async () => {
//         try {
//             if (this.exchange && this.exchange.refreshMarkets) {
//                 await this.exchange.refreshMarkets();
//             }
//         } catch (error) {
//             console.error('❌ Market refresh error:', error.message);
//         }
//     }, refreshInterval);

//     console.log(`✅ Market refresh: Every ${refreshInterval / 60000} minutes (updates token list)`);
// }
//     async start() {
//         try {
//             await this.initialize();
            
//             // First cycle
//             await this.executeTradingCycle();

//             // Schedule
//             this.scheduleNextCycle();
//             this.scheduleMonitoring();
//             this.schedulePositionSync();
//              this.scheduleMarketRefresh(); 

//             console.log('\n🎯 Bot Running!');
//             console.log('━'.repeat(70));
//             console.log(`📊 Strategy: Bidirectional Funding Arbitrage`);
//             console.log(`   • Funding +ve → SHORT (collect from longs)`);
//             console.log(`   • Funding -ve → LONG (collect from shorts)`);
//             console.log(`🔄 Cycle: Every ${this.config.TRADING_INTERVAL / 60000} min`);
//             console.log(`👀 Monitor: Every ${this.config.POSITION_MONITOR_INTERVAL / 1000}s`);
//             console.log(`🛡️  SL: -${this.config.STOP_LOSS_PERCENT}%`);
//             console.log(`🎯 TP: +${this.config.TAKE_PROFIT_PERCENT}%`);
//             console.log(`🚨 Funding Flip: Checked every ${this.config.POSITION_MONITOR_INTERVAL / 1000}s`);
//             console.log(`📈 Timeframes: ${this.config.TREND_TIMEFRAMES.join(', ')}`);
//             console.log(`📊 Filters: RSI(35-65), EMA, MACD`);
//             console.log('━'.repeat(70));
//             console.log('\n⚠️  Bot will run forever until Ctrl+C');
//             console.log('ℹ️  Press Ctrl+C to stop safely\n');
            
//         } catch (error) {
//             console.error('❌ Start failed:', error.message);
//             console.error('   Stack:', error.stack);
//             process.exit(1);
//         }
//     }

//     stop() {
//         this.isRunning = false;
//         console.log('\n🛑 Stopped');
//     }

//     async emergencyStop() {
//         console.log('\n🚨 EMERGENCY STOP!');
//         this.isRunning = false;
        
//         try {
//             if (this.tradeExecutor) {
//                 await this.tradeExecutor.closeAllPositions('EMERGENCY');
//                 console.log('✅ All closed');
//             }
//         } catch (error) {
//             console.error('❌ Error:', error);
//         }
        
//         process.exit(0);
//     }
// }

// // Graceful shutdown - Do NOT close positions
// process.on('SIGINT', async () => {
//     console.log('\n🛑 Shutdown signal (Ctrl+C)...');
//     const bot = global.botInstance;
    
//     if (bot) {
//         console.log('📊 Generating summary...');
//         if (bot.monitor && bot.monitor.printPerformanceSummary) {
//             bot.monitor.printPerformanceSummary();
//         }
        
//         // ✅ Do NOT close positions on normal shutdown
//         console.log('\n⚠️  IMPORTANT: Positions remain open!');
//         console.log('💡 Exchange SL/TP orders are still active');
//         console.log('💡 Restart bot to resume monitoring');
//         console.log('💡 Or manually close on exchange if needed\n');
//     }
    
//     console.log('👋 Bot stopped. Positions remain open with exchange orders.');
//     process.exit(0);
// });

// process.on('uncaughtException', (error) => {
//     console.error('💥 EXCEPTION:', error);
//     const bot = global.botInstance;
//     if (bot) {
//         bot.emergencyStop().catch(() => process.exit(1));
//     } else {
//         process.exit(1);
//     }
// });

// process.on('unhandledRejection', (reason) => {
//     console.error('💥 REJECTION:', reason);
// });

// // Start
// if (require.main === module) {
//     const bot = new FundingBot();
//     global.botInstance = bot;
    
//     console.log('🚀 Starting Bidirectional Funding Bot...\n');
    
//     bot.start().catch(err => {
//         console.error('❌ Crashed:', err);
//         console.error('   Stack:', err.stack);
//         process.exit(1);
//     });
// }

// module.exports = FundingBot;


require('dotenv').config();

class FundingBot {
    constructor() {
        // ✅ FIX: Use require directly, not this.require
        this.config = require('./config');
        
        // ✅ FIX: Load classes correctly
        const Exchange = require('./exchanges');
        const Indicators = require('./indicators');
        const FundingScanner = require('./fundingScanner');
        const Strategy = require('./strategy');
        const TradeExecutor = require('./tradeExecutor');
        const Monitor = require('./monitor');
        
        // Store the classes
        this.Exchange = Exchange;
        this.Indicators = Indicators;
        this.FundingScanner = FundingScanner;
        this.Strategy = Strategy;
        this.TradeExecutor = TradeExecutor;
        this.Monitor = Monitor;
        
        this.isRunning = false;
        this.isCycleRunning = false;
        this.isMonitoring = false;
    }

    async initializeComponents() {
        try {
            console.log('🚀 Initializing Bot Components...\n');
            
            // ✅ Initialize exchange
            this.exchange = new this.Exchange();
            try {
                await this.exchange.loadMarkets();
            } catch (e) {
                console.log('⚠️ Market loading failed, continuing...');
            }
            
            // ✅ Initialize all components
            this.tradeExecutor = new this.TradeExecutor();
            this.fundingScanner = new this.FundingScanner();
            this.indicators = new this.Indicators();
            
            // ✅ Initialize strategy with dependencies
            this.strategy = new this.Strategy();
            this.strategy.setTradeExecutor(this.tradeExecutor);
            this.strategy.setFundingScanner(this.fundingScanner);
            this.strategy.setIndicators(this.indicators);
            
            // ✅ Initialize monitor
            this.monitor = new this.Monitor();
            
            console.log('✅ All components initialized\n');
            
        } catch (error) {
            console.error('❌ Component init failed:', error.message);
            console.error('   Stack:', error.stack);
            throw error; // Don't continue if init fails
        }
    }

    async initialize() {
        try {
            console.log('🤖 Starting Bidirectional Funding Bot...\n');
            await this.initializeComponents();

            const connected = await this.exchange.isConnected();
            if (!connected) {
                console.log('⚠️ Connection issues - continuing anyway...');
            } else {
                console.log('✅ Exchange connected');
            }

            const balance = await this.tradeExecutor.getFutureBalance();
            this.monitor.printStartupMessage(balance);
            
            // ✅ CRITICAL: Sync existing positions from exchange on startup
            if (!this.config.DRY_RUN) {
                await this.tradeExecutor.syncPositionsWithExchange();
            }
            
            this.isRunning = true;
            console.log('✅ Bot initialized\n');
            
        } catch (error) {
            console.error('❌ Init error:', error.message);
            console.error('   Stack:', error.stack);
            throw error; // Exit if initialization fails
        }
    }

    async executeTradingCycle() {
        if (this.isCycleRunning) {
            console.log('⏳ Cycle running... skipping');
            return;
        }

        this.isCycleRunning = true;

        try {
            console.log('\n' + '='.repeat(70));
            console.log('🔄 TRADING CYCLE');
            console.log('='.repeat(70));
            
            // Check if strategy exists
            if (!this.strategy) {
                console.log('❌ Strategy not initialized');
                return;
            }
            
            // Step 1: Execute strategy (scan + open positions)
            console.log('\n📊 Step 1: Strategy execution...');
            await this.strategy.execute();
            
            // Step 2: Check exit conditions
            console.log('\n🚪 Step 2: Exit checks...');
            await this.strategy.checkExitConditions();
            
            // Step 3: Status
            console.log('\n📊 Step 3: Status...');
            await this.monitor.printStatus(this.tradeExecutor);
            
            console.log('\n✅ Cycle complete');
            console.log('='.repeat(70));
            
        } catch (error) {
            console.error('❌ Cycle error:', error.message);
            console.error('   Stack:', error.stack);
        } finally {
            this.isCycleRunning = false;
        }
    }

    async executeMonitoringCycle() {
        if (!this.config.ENABLE_POSITION_MONITORING) {
            return;
        }

        if (this.isMonitoring) {
            return;
        }

        this.isMonitoring = true;

        try {
            if (this.tradeExecutor && this.tradeExecutor.monitorPositions) {
                await this.tradeExecutor.monitorPositions();
            }
        } catch (error) {
            console.error('❌ Monitor error:', error.message);
        } finally {
            this.isMonitoring = false;
        }
    }

    scheduleNextCycle() {
        if (!this.isRunning) return;

        const delay = this.config.TRADING_INTERVAL;
        console.log(`\n⏰ Next cycle in ${delay / 60000} minutes...`);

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

        console.log(`✅ Position monitoring: Every ${delay / 1000}s (includes funding flip check)`);
    }

    // ✅ ADDED: Schedule position sync with exchange
    schedulePositionSync() {
        if (!this.isRunning) {
            return;
        }

        const syncInterval = 120000; // 2 minutes

        setInterval(async () => {
            try {
                if (this.tradeExecutor && this.tradeExecutor.syncPositionsWithExchange) {
                    await this.tradeExecutor.syncPositionsWithExchange();
                }
            } catch (error) {
                console.error('❌ Position sync error:', error.message);
            }
        }, syncInterval);

        console.log(`✅ Position sync: Every ${syncInterval / 1000}s (keeps memory updated)`);
    }

    // ✅ ADDED: Schedule market data refresh
    scheduleMarketRefresh() {
        if (!this.isRunning) {
            return;
        }

        const refreshInterval = 3600000; // 1 hour

        setInterval(async () => {
            try {
                if (this.exchange && this.exchange.refreshMarkets) {
                    await this.exchange.refreshMarkets();
                }
            } catch (error) {
                console.error('❌ Market refresh error:', error.message);
            }
        }, refreshInterval);

        console.log(`✅ Market refresh: Every ${refreshInterval / 60000} minutes (updates token list)`);
    }

    async start() {
        try {
            await this.initialize();
            
            // First cycle
            await this.executeTradingCycle();

            // Schedule all tasks
            this.scheduleNextCycle();
            this.scheduleMonitoring();
            this.schedulePositionSync();      // ✅ Now this method exists
            this.scheduleMarketRefresh();     // ✅ Now this method exists

            console.log('\n🎯 Bot Running!');
            console.log('━'.repeat(70));
            console.log(`📊 Strategy: Bidirectional Funding Arbitrage`);
            console.log(`   • Funding +ve → SHORT (collect from longs)`);
            console.log(`   • Funding -ve → LONG (collect from shorts)`);
            console.log(`🔄 Cycle: Every ${this.config.TRADING_INTERVAL / 60000} min`);
            console.log(`👀 Monitor: Every ${this.config.POSITION_MONITOR_INTERVAL / 1000}s`);
            console.log(`🛡️  SL: -${this.config.STOP_LOSS_PERCENT}%`);
            console.log(`🎯 TP: +${this.config.TAKE_PROFIT_PERCENT}%`);
            console.log(`🚨 Funding Flip: Checked every ${this.config.POSITION_MONITOR_INTERVAL / 1000}s`);
            console.log(`📈 Timeframes: ${this.config.TREND_TIMEFRAMES.join(', ')}`);
            console.log(`📊 Filters: RSI(35-65), EMA, MACD`);
            console.log('━'.repeat(70));
            console.log('\n⚠️  Bot will run forever until Ctrl+C');
            console.log('ℹ️  Press Ctrl+C to stop safely\n');
            
        } catch (error) {
            console.error('❌ Start failed:', error.message);
            console.error('   Stack:', error.stack);
            process.exit(1);
        }
    }

    stop() {
        this.isRunning = false;
        console.log('\n🛑 Stopped');
    }

    async emergencyStop() {
        console.log('\n🚨 EMERGENCY STOP!');
        this.isRunning = false;
        
        try {
            if (this.tradeExecutor) {
                await this.tradeExecutor.closeAllPositions('EMERGENCY');
                console.log('✅ All closed');
            }
        } catch (error) {
            console.error('❌ Error:', error);
        }
        
        process.exit(0);
    }
}

// Graceful shutdown - Do NOT close positions
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutdown signal (Ctrl+C)...');
    const bot = global.botInstance;
    
    if (bot) {
        console.log('📊 Generating summary...');
        if (bot.monitor && bot.monitor.printPerformanceSummary) {
            bot.monitor.printPerformanceSummary();
        }
        
        // ✅ Do NOT close positions on normal shutdown
        console.log('\n⚠️  IMPORTANT: Positions remain open!');
        console.log('💡 Exchange SL/TP orders are still active');
        console.log('💡 Restart bot to resume monitoring');
        console.log('💡 Or manually close on exchange if needed\n');
    }
    
    console.log('👋 Bot stopped. Positions remain open with exchange orders.');
    process.exit(0);
});

process.on('uncaughtException', (error) => {
    console.error('💥 EXCEPTION:', error);
    const bot = global.botInstance;
    if (bot) {
        bot.emergencyStop().catch(() => process.exit(1));
    } else {
        process.exit(1);
    }
});

process.on('unhandledRejection', (reason) => {
    console.error('💥 REJECTION:', reason);
});

// Start
if (require.main === module) {
    const bot = new FundingBot();
    global.botInstance = bot;
    
    console.log('🚀 Starting Bidirectional Funding Bot...\n');
    
    bot.start().catch(err => {
        console.error('❌ Crashed:', err);
        console.error('   Stack:', err.stack);
        process.exit(1);
    });
}

module.exports = FundingBot;