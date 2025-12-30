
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











/*



// src/config.js - BTC FOR TREND FILTERING ONLY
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
    POSITION_MONITOR_INTERVAL: 60000,  // 1 minute
    
    // Balance settings
    LEVERAGE: 3,
    RESERVED_AMOUNT: 10,
    NUMBER_OF_TOKENS: 2,  // Focus on 1 best trade
    MAX_POSITIONS: 3,
    
    SCAN_TOP_N_TOKENS: 300,
    
    // ✅ FUNDING: Only for individual coins (NOT BTC)
    MIN_FUNDING_RATE: 0.002,  // 0.002% minimum

    HIGH_FUNDING_THRESHOLD: 0.10,
    MEDIUM_FUNDING_THRESHOLD: 0.05,
    LOW_FUNDING_THRESHOLD: 0.02,
    
    // ✅ TREND: Use multi-timeframe for quality
    TREND_TIMEFRAMES: ['15m', '1h', '4h'],
    TEMA_PERIOD: 200,
    MIN_TREND_MATCH: 3,  // All 3 must align
    TREND_STRENGTH_THRESHOLD: 0.5,
    
    // Wider SL/TP
    USE_ATR_BASED_EXITS: true,
    ATR_PERIOD: 14,
    ATR_TIMEFRAME: '1h',
    
    ATR_STOP_LOSS_MULTIPLIER: 2,
    ATR_TAKE_PROFIT_MULTIPLIER: 4,
    
    FALLBACK_STOP_LOSS_PERCENT: 2.5,
    FALLBACK_TAKE_PROFIT_PERCENT: 5,
    
    MIN_ATR_STOP_LOSS_PERCENT: 2.0,
    MAX_ATR_STOP_LOSS_PERCENT: 5.0,
    MIN_ATR_TAKE_PROFIT_PERCENT: 4.0,
    MAX_ATR_TAKE_PROFIT_PERCENT: 12.0,
    
    // Quality filters
    ENABLE_ATR_FILTER: true,
    MIN_ATR_PERCENT: 0.5,
    MAX_ATR_PERCENT: 5.0,
    
    ENABLE_VOLUME_SURGE: true,
    VOLUME_SURGE_MULTIPLIER: 1.5,
    
    ENABLE_SPREAD_FILTER: true,
    MAX_SPREAD_PERCENT: 0.2,
    
    ENABLE_VWAP_FILTER: true,
    ENABLE_OI_FILTER: false,
    ENABLE_LIQUIDATION_FILTER: false,
    LIQUIDATION_PROXIMITY_PERCENT: 2,
    
    MIN_SCORE: 4,
    SCORE_WEIGHTS: {
        FUNDING_CONSISTENCY: 2,
        TREND_CONFIRMATION: 2,
        OI_DIRECTION: 1,
        ATR_QUALITY: 2,
        SPREAD_QUALITY: 1,
        VOLUME_SURGE: 1
    },
    
    ENABLE_FUNDING_TIME_PRIORITY: true,
    FUNDING_RATE_WEIGHT: 0.8,
    TIME_URGENCY_WEIGHT: 0.2,
    MAX_FUNDING_TIME_MINUTES: 480,
    
    // ✅ CRITICAL: BTC USED FOR TREND/SAFETY ONLY (NOT FUNDING)
    BTC_SYMBOL: 'BTC/USDT:USDT',
    
    // ✅ BTC Safety: Avoid trading during BTC high volatility
    ENABLE_BTC_SAFETY: true,  // Don't trade if BTC moves >2% in 1h
    BTC_VOLATILITY_THRESHOLD: 2,  // 2% threshold
    
    // ✅ BTC Trend Filter: Optional - align with BTC direction
    ENABLE_BTC_TREND_FILTER: false,  // ❌ DISABLED: Let individual coins decide
    
    // ✅ BTC TEMA Break: Don't trade during BTC major moves
    BTC_TEMA_BREAK_CHECK: true,  // Pause if BTC crosses TEMA200
    
    // ✅ NOTE: BTC funding is IGNORED - only individual coin funding matters!
    
    // Bidirectional trading - BOTH enabled
    ALLOW_LONG_TRADES: true,   // ✅ Will trade if coin has negative funding
    ALLOW_SHORT_TRADES: true,  // ✅ Will trade if coin has positive funding
    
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
    
    ENABLE_FUNDING_TIME_FILTER: false,
    
    EXIT_CONDITIONS: {
        FUNDING_FLIP: true,
        EMA20_BREAK: true,
        RSI_THRESHOLD: true,
        OPPOSITE_CANDLES: true,
        TREND_WEAKEN: true,
        OI_REVERSE: false
    },
 // ✅ NEW: Minimum hold time
    MIN_HOLD_TIME_MINUTES: 15,  // Don't exit before 5 minutes    
    ENABLE_REBALANCING: false,
    REBALANCE_ONLY_ON_EXIT: true,
    
    RSI_EXIT_LONG: 70,
    RSI_EXIT_SHORT: 30,
    EMA_PERIOD: 20,
    EMA_TIMEFRAME: '1h',
    
    // SL/TP
    ENABLE_STOP_LOSS: true,
    ENABLE_TAKE_PROFIT: true,
    ENABLE_POSITION_MONITORING: true,
    
    STOP_LOSS_PERCENT: 2.5,
    TAKE_PROFIT_PERCENT: 5.0,
    
    USE_EXCHANGE_STOP_LOSS: true,
    USE_EXCHANGE_TAKE_PROFIT: true,
    STOP_LOSS_TYPE: 'STOP_MARKET',
    TAKE_PROFIT_TYPE: 'TAKE_PROFIT_MARKET',
       // Supertrend + SMC settings (if using that strategy)
    STRATEGY: 'SUPERTREND_SMC',
    SUPERTREND_PERIOD: 10,
    SUPERTREND_MULTIPLIER: 3,
    MIN_SIGNAL_CONFIDENCE: 0.6,
    REQUIRE_BOTH_SIGNALS: true,
    
    ENABLE_LOGGING: true,
    VERBOSE_LOGGING: false,
    DRY_RUN: false,
    
    MIN_BALANCE: 3,
    MAX_RETRIES: 3
};

console.log('\n⚙️ Configuration (BTC = TREND ONLY):');
console.log(`   💰 Balance: ~$33`);
console.log(`   💵 Reserved: $${module.exports.RESERVED_AMOUNT}`);
console.log(`   📊 Positions: ${module.exports.NUMBER_OF_TOKENS} at a time`);
console.log(`   📈 Leverage: ${module.exports.LEVERAGE}x`);
console.log(`   🛡️  Stop Loss: -${module.exports.STOP_LOSS_PERCENT}%`);
console.log(`   🎯 Take Profit: +${module.exports.TAKE_PROFIT_PERCENT}%`);
console.log(`\n   ✅ TRADING LOGIC:`);
console.log(`      📊 Individual Coin Funding → Trade Direction`);
console.log(`         • Coin Funding +ve → SHORT (Longs pay Shorts)`);
console.log(`         • Coin Funding -ve → LONG (Shorts pay Longs)`);
console.log(`\n      📈 BTC → Risk Management Only`);
console.log(`         • BTC Safety: ${module.exports.ENABLE_BTC_SAFETY ? 'ENABLED (pause on volatility)' : 'DISABLED'}`);
console.log(`         • BTC Trend Filter: ${module.exports.ENABLE_BTC_TREND_FILTER ? 'ENABLED' : 'DISABLED (coins decide)'}`);
console.log(`         • BTC TEMA Break: ${module.exports.BTC_TEMA_BREAK_CHECK ? 'ENABLED (pause on break)' : 'DISABLED'}`);
console.log(`\n   🎯 RESULT:`);
console.log(`      • Bot will take BOTH LONG and SHORT trades`);
console.log(`      • Direction based on INDIVIDUAL coin funding`);
console.log(`      • BTC used only for safety/volatility check`);
console.log('✅ Ready\n');

*/




// src/config.js - UPDATED WITH BETTER EXIT LOGIC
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
    POSITION_MONITOR_INTERVAL: 60000,  // 1 minute (increased from 30s)
    
    // Balance settings
    LEVERAGE: 3,
    RESERVED_BALANCE: 1,  // Changed from RESERVED_AMOUNT
    NUMBER_OF_TOKENS: 2,
    MAX_POSITIONS: 2,
    
    SCAN_TOP_N_TOKENS: 300,
    
    // Funding settings
    MIN_FUNDING_RATE: 0.001,  // 0.001% = 0.00001

    HIGH_FUNDING_THRESHOLD: 0.10,
    MEDIUM_FUNDING_THRESHOLD: 0.05,
    LOW_FUNDING_THRESHOLD: 0.02,
    
    // Trend settings
    TREND_TIMEFRAMES: ['15m', '1h', '4h'],
    TEMA_PERIOD: 200,
    MIN_TREND_MATCH: 3,  // At least 2 out of 3 timeframes
    TREND_STRENGTH_THRESHOLD: 0.5,
    
    // ATR settings
    USE_ATR_BASED_EXITS: true,
    ATR_PERIOD: 14,
    ATR_TIMEFRAME: '1h',
    
    ATR_STOP_LOSS_MULTIPLIER: 3,
    ATR_TAKE_PROFIT_MULTIPLIER: 5,
    
    FALLBACK_STOP_LOSS_PERCENT: 2.5,
    FALLBACK_TAKE_PROFIT_PERCENT: 5,
    
    MIN_ATR_STOP_LOSS_PERCENT: 2.0,
    MAX_ATR_STOP_LOSS_PERCENT: 5.0,
    MIN_ATR_TAKE_PROFIT_PERCENT: 4.0,
    MAX_ATR_TAKE_PROFIT_PERCENT: 12.0,
    
    // Quality filters
    ENABLE_ATR_FILTER: true,
    MIN_ATR_PERCENT: 0.5,
    MAX_ATR_PERCENT: 5.0,
    
    ENABLE_VOLUME_SURGE: true,
    VOLUME_SURGE_MULTIPLIER: 1.5,
    
    ENABLE_SPREAD_FILTER: true,
    MAX_SPREAD_PERCENT: 0.2,
    
    ENABLE_VWAP_FILTER: true,
    ENABLE_OI_FILTER: false,
    ENABLE_LIQUIDATION_FILTER: false,
    LIQUIDATION_PROXIMITY_PERCENT: 2,
    
    MIN_SCORE: 5,
    SCORE_WEIGHTS: {
        FUNDING_CONSISTENCY: 2,
        TREND_CONFIRMATION: 2,
        OI_DIRECTION: 1,
        ATR_QUALITY: 2,
        SPREAD_QUALITY: 1,
        VOLUME_SURGE: 1
    },
    
    ENABLE_FUNDING_TIME_PRIORITY: true,
    USE_FUNDING_PRIORITY: true,
    FUNDING_RATE_WEIGHT: 0.7,
    TIME_URGENCY_WEIGHT: 0.3,
    MAX_FUNDING_TIME_MINUTES: 4800,
    
    // BTC filter
    BTC_SYMBOL: 'BTC/USDT:USDT',
    ENABLE_BTC_SAFETY: false,  // Disabled for now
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
    
    ENABLE_FUNDING_TIME_FILTER: false,
    
    // ✅ UPDATED: More conservative exit conditions
    EXIT_CONDITIONS: {
        FUNDING_FLIP: true,          // ✅ Keep - important
        EMA20_BREAK: false,          // ❌ Disabled - too sensitive
        RSI_THRESHOLD: false,        // ❌ Disabled - too sensitive
        OPPOSITE_CANDLES: false,     // ❌ Disabled - causing premature exits
        TREND_WEAKEN: false,         // ❌ Disabled - too early
        OI_REVERSE: false
    },
    
    // ✅ NEW: Minimum hold time
    MIN_HOLD_TIME_MINUTES: 5,  // Don't exit before 5 minutes
    
    ENABLE_REBALANCING: false,
    REBALANCE_ONLY_ON_EXIT: true,
    
    RSI_EXIT_LONG: 70,
    RSI_EXIT_SHORT: 30,
    EMA_PERIOD: 20,
    EMA_TIMEFRAME: '1h',
    
    // Stop Loss / Take Profit
    ENABLE_STOP_LOSS: true,
    ENABLE_TAKE_PROFIT: true,
    ENABLE_POSITION_MONITORING: true,
    
    STOP_LOSS_PERCENT: 2.5,
    TAKE_PROFIT_PERCENT: 5.0,
    
    USE_EXCHANGE_STOP_LOSS: true,
    USE_EXCHANGE_TAKE_PROFIT: true,
    STOP_LOSS_TYPE: 'STOP_MARKET',
    TAKE_PROFIT_TYPE: 'TAKE_PROFIT_MARKET',
    
    // Supertrend + SMC settings (if using that strategy)
    STRATEGY: 'SUPERTREND_SMC',
    SUPERTREND_PERIOD: 10,
    SUPERTREND_MULTIPLIER: 3,
    MIN_SIGNAL_CONFIDENCE: 0.6,
    REQUIRE_BOTH_SIGNALS: true,
    
    ENABLE_LOGGING: true,
    VERBOSE_LOGGING: false,
    DRY_RUN: false,
    
    MIN_BALANCE: 3,
    MAX_RETRIES: 3
};

console.log('\n⚙️ Configuration (Supertrend + SMC Strategy):');
console.log(`   💰 Balance: ~$33`);
console.log(`   💵 Reserved: $${module.exports.RESERVED_BALANCE}`);
console.log(`   📊 Positions: ${module.exports.MAX_POSITIONS} max`);
console.log(`   📈 Leverage: ${module.exports.LEVERAGE}x`);
console.log(`   🎯 Strategy: ${module.exports.STRATEGY}`);
console.log(`   📈 Supertrend: Period ${module.exports.SUPERTREND_PERIOD}, Multiplier ${module.exports.SUPERTREND_MULTIPLIER}`);
console.log(`   💎 SMC: Order Blocks, FVG, Break of Structure`);
console.log(`   🎚️  Min Confidence: ${module.exports.MIN_SIGNAL_CONFIDENCE * 100}%`);
console.log(`   📊 Trading Logic:`);
console.log(`      • Supertrend UP + SMC Bullish → LONG`);
console.log(`      • Supertrend DOWN + SMC Bearish → SHORT`);
console.log(`      • Signals must agree (confidence ≥ ${module.exports.MIN_SIGNAL_CONFIDENCE * 100}%)`);
console.log(`   💰 Funding: Used for prioritization`);
console.log(`   🛡️  Stop Loss: ATR × ${module.exports.ATR_STOP_LOSS_MULTIPLIER}`);
console.log(`   🎯 Take Profit: ATR × ${module.exports.ATR_TAKE_PROFIT_MULTIPLIER}`);
console.log('✅ Ready\n');