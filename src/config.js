
/*

// src/config.js - WITH TAKE PROFIT PERCENTAGE
require('dotenv').config();

if (!process.env.API_KEY || !process.env.API_SECRET) {
    console.error('❌ CRITICAL: API keys missing in .env file!');
    process.exit(1);
}

console.log('✅ API_KEY found:', process.env.API_KEY.substring(0, 8) + '...');
console.log('✅ API_SECRET found:', process.env.API_SECRET.substring(0, 8) + '...');

module.exports = {
    EXCHANGE: 'binance',
    API_KEY: process.env.API_KEY,
    API_SECRET: process.env.API_SECRET,
    
    TRADING_INTERVAL: 300000,      // 5 minutes
    POSITION_MONITOR_INTERVAL: 60000,  // 1 minute - checks funding flip
    
    // Balance settings 
    LEVERAGE: 3,
    RESERVED_AMOUNT: 1,
    NUMBER_OF_TOKENS: 2,
    MAX_POSITIONS: 5,
    
    SCAN_TOP_N_TOKENS: 300,
    
    // ✅ CORRECT LOGIC: Based on FUNDING RATE
    // Funding Rate > 0 (positive) → SHORT (Longs pay Shorts)
    // Funding Rate < 0 (negative) → LONG (Shorts pay Longs)
    
   MIN_FUNDING_RATE: 0.003,

HIGH_FUNDING_THRESHOLD: 0.10,
MEDIUM_FUNDING_THRESHOLD: 0.05,
LOW_FUNDING_THRESHOLD: 0.01,
    
    // Timeframes (15m, 1h, 4h)
    TREND_TIMEFRAMES: ['15m', '1h', '4h'],
    TEMA_PERIOD: 200,
    MIN_TREND_MATCH: 3,            // At least 1/3 timeframes
    TREND_STRENGTH_THRESHOLD: 0.3,
    
    // ATR-based exits
    USE_ATR_BASED_EXITS: true,
    ATR_PERIOD: 14,
    ATR_TIMEFRAME: '1h',
    
    ATR_STOP_LOSS_MULTIPLIER: 1.5,
    ATR_TAKE_PROFIT_MULTIPLIER: 2,
    
    FALLBACK_STOP_LOSS_PERCENT: 2,
    FALLBACK_TAKE_PROFIT_PERCENT: 4,
    
    MIN_ATR_STOP_LOSS_PERCENT: 1.0,
    MAX_ATR_STOP_LOSS_PERCENT: 5.0,
    MIN_ATR_TAKE_PROFIT_PERCENT: 2.0,
    MAX_ATR_TAKE_PROFIT_PERCENT: 10.0,
    
    ENABLE_ATR_FILTER: false,
    MIN_ATR_PERCENT: 0.5,
    MAX_ATR_PERCENT: 4.0,
    
    ENABLE_VOLUME_SURGE: false,
    VOLUME_SURGE_MULTIPLIER: 1.5,
    
    ENABLE_SPREAD_FILTER: false,
    MAX_SPREAD_PERCENT: 0.2,
    
    ENABLE_VWAP_FILTER: false,
    ENABLE_OI_FILTER: false,
    
    ENABLE_LIQUIDATION_FILTER: false,
    LIQUIDATION_PROXIMITY_PERCENT: 2,
    
    MIN_SCORE: 1,
    SCORE_WEIGHTS: {
        FUNDING_CONSISTENCY: 1,
        TREND_CONFIRMATION: 1,
        OI_DIRECTION: 1,
        ATR_QUALITY: 1,
        SPREAD_QUALITY: 1,
        VOLUME_SURGE: 1
    },
    
    ENABLE_FUNDING_TIME_PRIORITY: true,
    FUNDING_RATE_WEIGHT: 0.7,
    TIME_URGENCY_WEIGHT: 0.3,
    MAX_FUNDING_TIME_MINUTES: 120,
    
    // No BTC filter
    BTC_SYMBOL: 'BTC/USDT:USDT',
    ENABLE_BTC_SAFETY: false,
    ENABLE_BTC_TREND_FILTER: false,
    BTC_VOLATILITY_THRESHOLD: 3,
    BTC_TEMA_BREAK_CHECK: false,
    
    // Bidirectional trading
    ALLOW_LONG_TRADES: true,
    ALLOW_SHORT_TRADES: true,
    
    // Technical filters
    ENABLE_RSI_FILTER: true,
    RSI_PERIOD: 14,
    RSI_LONG_MIN: 35,
    RSI_LONG_MAX: 65,
    RSI_SHORT_MIN: 35,
    RSI_SHORT_MAX: 65,
    
    ENABLE_EMA_FILTER: true,
    EMA_PERIOD_FAST: 20,
    EMA_PERIOD_SLOW: 50,
    
    ENABLE_MACD_FILTER: true,
    MACD_FAST: 12,
    MACD_SLOW: 26,
    MACD_SIGNAL: 9,
    
    ENABLE_FUNDING_TIME_FILTER: true,
    
    EXIT_CONDITIONS: {
        FUNDING_FLIP: true,      // ✅ Now checks every 1 minute!
        EMA20_BREAK: true,
        RSI_THRESHOLD: true,
        OPPOSITE_CANDLES: false,
        TREND_WEAKEN: false,
        OI_REVERSE: false
    },
    
    ENABLE_REBALANCING: false,
    REBALANCE_ONLY_ON_EXIT: true,
    
    RSI_EXIT_LONG: 60,
    RSI_EXIT_SHORT: 40,
    EMA_PERIOD: 20,
    EMA_TIMEFRAME: '1h',
    
    // ✅ SL/TP Settings
    ENABLE_STOP_LOSS: true,
    ENABLE_TAKE_PROFIT: true,
    ENABLE_POSITION_MONITORING: true,
    
    STOP_LOSS_PERCENT: 1.2,      // -1.2% stop loss
    TAKE_PROFIT_PERCENT: 3.0,    // +3% take profit
    
    USE_EXCHANGE_STOP_LOSS: true,
    USE_EXCHANGE_TAKE_PROFIT: true,
    STOP_LOSS_TYPE: 'STOP_MARKET',
    TAKE_PROFIT_TYPE: 'TAKE_PROFIT_MARKET',
    
    ENABLE_LOGGING: true,
    VERBOSE_LOGGING: false,
    DRY_RUN: false,
    
    MIN_BALANCE: 5,
    MAX_RETRIES: 3
};

console.log('\n⚙️ Configuration (Funding Based + SL/TP):');
console.log(`   💰 Balance: ~$33`);
console.log(`   💵 Reserved: $${module.exports.RESERVED_AMOUNT}`);
console.log(`   📊 Positions: ${module.exports.NUMBER_OF_TOKENS} max`);
console.log(`   📈 Leverage: ${module.exports.LEVERAGE}x`);
console.log(`   📈 Timeframes: ${module.exports.TREND_TIMEFRAMES.join(', ')}`);
console.log(`   📊 Funding Logic (CORRECT):`);
console.log(`      • Funding >0 → SHORT (Longs pay Shorts - You earn)`);
console.log(`      • Funding <0 → LONG (Shorts pay Longs - You earn)`);
console.log(`   🛡️  Stop Loss: -${module.exports.STOP_LOSS_PERCENT}%`);
console.log(`   🎯 Take Profit: +${module.exports.TAKE_PROFIT_PERCENT}%`);
console.log(`   🚨 Funding Flip Exit: ${module.exports.EXIT_CONDITIONS.FUNDING_FLIP ? 'ENABLED (checks every 1min)' : 'DISABLED'}`);
console.log('✅ Ready\n');

*/
























// src/config.js - RELAXED FILTERS FOR MORE TRADES
require('dotenv').config();

if (!process.env.API_KEY || !process.env.API_SECRET) {
    console.error('❌ CRITICAL: API keys missing in .env file!');
    process.exit(1);
}

console.log('✅ API_KEY found:', process.env.API_KEY.substring(0, 8) + '...');
console.log('✅ API_SECRET found:', process.env.API_SECRET.substring(0, 8) + '...');

module.exports = {
    EXCHANGE: 'binance',
    API_KEY: process.env.API_KEY,
    API_SECRET: process.env.API_SECRET,
    
    TRADING_INTERVAL: 300000,      // 5 minutes
    POSITION_MONITOR_INTERVAL: 30000,  // 1 minute
    
    // Balance settings
    LEVERAGE: 3,
    RESERVED_AMOUNT: 1,
    NUMBER_OF_TOKENS: 2,
    MAX_POSITIONS: 5,
    
    SCAN_TOP_N_TOKENS: 300,
    
    // ✅ RELAXED: Lower minimum funding rate
    MIN_FUNDING_RATE:  0.01,  // Was 0.003, now 0.01% (still profitable)

    HIGH_FUNDING_THRESHOLD: 0.10,
    MEDIUM_FUNDING_THRESHOLD: 0.05,
    LOW_FUNDING_THRESHOLD: 0.02,
    
    // ✅ CRITICAL FIX: Increase time window
    // Binance funding happens every 8 hours (0:00, 8:00, 16:00 UTC)
    // So we need to allow up to 8 hours
    TREND_TIMEFRAMES: ['15m', '1h', '4h'],
    TEMA_PERIOD: 200,
    MIN_TREND_MATCH: 3,  
    TREND_STRENGTH_THRESHOLD: 0.3,
    
    // ATR-based exits
    USE_ATR_BASED_EXITS: true,
    ATR_PERIOD: 14,
    ATR_TIMEFRAME: '1h',
    
    ATR_STOP_LOSS_MULTIPLIER: 1.5,
    ATR_TAKE_PROFIT_MULTIPLIER: 3,
    
    FALLBACK_STOP_LOSS_PERCENT: 2,
    FALLBACK_TAKE_PROFIT_PERCENT: 4,
    
    MIN_ATR_STOP_LOSS_PERCENT: 1.0,
    MAX_ATR_STOP_LOSS_PERCENT: 5.0,
    MIN_ATR_TAKE_PROFIT_PERCENT: 2.0,
    MAX_ATR_TAKE_PROFIT_PERCENT: 10.0,
    
    ENABLE_ATR_FILTER: false,
    MIN_ATR_PERCENT: 0.5,
    MAX_ATR_PERCENT: 4.0,
    
    ENABLE_VOLUME_SURGE: false,
    ENABLE_SPREAD_FILTER: false,
    MAX_SPREAD_PERCENT: 0.2,
    
    ENABLE_VWAP_FILTER: false,
    ENABLE_OI_FILTER: false,
    ENABLE_LIQUIDATION_FILTER: false,
    LIQUIDATION_PROXIMITY_PERCENT: 2,
    
    MIN_SCORE: 3,
    SCORE_WEIGHTS: {
        FUNDING_CONSISTENCY: 1,
        TREND_CONFIRMATION: 1,
        OI_DIRECTION: 1,
        ATR_QUALITY: 1,
        SPREAD_QUALITY: 1,
        VOLUME_SURGE: 1
    },
    
    // ✅ CRITICAL FIX: Disable or increase time filter
    ENABLE_FUNDING_TIME_PRIORITY: true,
    FUNDING_RATE_WEIGHT: 0.7,
    TIME_URGENCY_WEIGHT: 0.3,
    MAX_FUNDING_TIME_MINUTES: 480,  // ✅ CHANGED: 120 → 480 (8 hours)
    
    // BTC filter (disabled)
    BTC_SYMBOL: 'BTC/USDT:USDT',
    ENABLE_BTC_SAFETY: false,
    ENABLE_BTC_TREND_FILTER: false,
    BTC_VOLATILITY_THRESHOLD: 3,
    BTC_TEMA_BREAK_CHECK: false,
    
    // Bidirectional trading
    ALLOW_LONG_TRADES: true,
    ALLOW_SHORT_TRADES: true,
    
    // ✅ RELAXED: Technical filters
    ENABLE_RSI_FILTER: true,
    RSI_PERIOD: 14,
    RSI_LONG_MIN: 30,   // ✅ RELAXED: Was 35, now 30
    RSI_LONG_MAX: 70,   // ✅ RELAXED: Was 65, now 70
    RSI_SHORT_MIN: 30,  // ✅ RELAXED: Was 35, now 30
    RSI_SHORT_MAX: 70,  // ✅ RELAXED: Was 65, now 70
    
    ENABLE_EMA_FILTER: true,  // ✅ DISABLED for more opportunities
    EMA_PERIOD_FAST: 20,
    EMA_PERIOD_SLOW: 50,
    
    ENABLE_MACD_FILTER: true,  // ✅ DISABLED for more opportunities
    MACD_FAST: 12,
    MACD_SLOW: 26,
    MACD_SIGNAL: 9,
    
    ENABLE_FUNDING_TIME_FILTER: true,  // ✅ DISABLED: Allow any time
    
    EXIT_CONDITIONS: {
        FUNDING_FLIP: true,      // ✅ Keep this enabled
        EMA20_BREAK: true,
        RSI_THRESHOLD: true,
        OPPOSITE_CANDLES: false,
        TREND_WEAKEN: false,
        OI_REVERSE: false
    },
    
    ENABLE_REBALANCING: false,
    REBALANCE_ONLY_ON_EXIT: true,
    
    RSI_EXIT_LONG: 60,
    RSI_EXIT_SHORT: 40,
    EMA_PERIOD: 20,
    EMA_TIMEFRAME: '1h',
    
    // SL/TP Settings
    ENABLE_STOP_LOSS: true,
    ENABLE_TAKE_PROFIT: true,
    ENABLE_POSITION_MONITORING: true,
    
    STOP_LOSS_PERCENT: 1.2,
    TAKE_PROFIT_PERCENT: 3.0,
    
    USE_EXCHANGE_STOP_LOSS: true,  // ✅ Manual monitoring is more reliable
    USE_EXCHANGE_TAKE_PROFIT: true,
    STOP_LOSS_TYPE: 'STOP_MARKET',
    TAKE_PROFIT_TYPE: 'TAKE_PROFIT_MARKET',
    
    ENABLE_LOGGING: true,
    VERBOSE_LOGGING: false,
    DRY_RUN: false,
    
    MIN_BALANCE: 2,
    MAX_RETRIES: 3
};

console.log('\n⚙️ Configuration (RELAXED FILTERS):');
console.log(`   💰 Balance: ~$33`);
console.log(`   💵 Reserved: $${module.exports.RESERVED_AMOUNT}`);
console.log(`   📊 Positions: ${module.exports.NUMBER_OF_TOKENS} max`);
console.log(`   📈 Leverage: ${module.exports.LEVERAGE}x`);
console.log(`   📈 Timeframes: ${module.exports.TREND_TIMEFRAMES.join(', ')}`);
console.log(`   📊 Funding Logic:`);
console.log(`      • Funding >0 → SHORT (Longs pay Shorts - You earn)`);
console.log(`      • Funding <0 → LONG (Shorts pay Longs - You earn)`);
console.log(`   🛡️  Stop Loss: -${module.exports.STOP_LOSS_PERCENT}%`);
console.log(`   🎯 Take Profit: +${module.exports.TAKE_PROFIT_PERCENT}%`);
console.log(`   🚨 Funding Flip Exit: ${module.exports.EXIT_CONDITIONS.FUNDING_FLIP ? 'ENABLED' : 'DISABLED'}`);
console.log(`   📊 RELAXED FILTERS:`);
console.log(`      • Time Filter: ${module.exports.ENABLE_FUNDING_TIME_FILTER ? 'ENABLED' : 'DISABLED'}`);
console.log(`      • EMA Filter: ${module.exports.ENABLE_EMA_FILTER ? 'ENABLED' : 'DISABLED'}`);
console.log(`      • MACD Filter: ${module.exports.ENABLE_MACD_FILTER ? 'ENABLED' : 'DISABLED'}`);
console.log(`      • RSI Range: ${module.exports.RSI_LONG_MIN}-${module.exports.RSI_LONG_MAX}`);
console.log(`      • Min Trend Match: ${module.exports.MIN_TREND_MATCH}/3`);
console.log('✅ Ready\n');


