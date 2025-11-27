// src/config.js - ENHANCED MULTI-TIMEFRAME VERSION
require('dotenv').config();

if (!process.env.API_KEY || !process.env.API_SECRET) {
    console.error('❌ CRITICAL: API keys missing in .env file!');
    process.exit(1);
}

console.log('✅ API_KEY found:', process.env.API_KEY.substring(0, 8) + '...');
console.log('✅ API_SECRET found:', process.env.API_SECRET.substring(0, 8) + '...');

module.exports = {
    // ========================================
    // 🔑 EXCHANGE SETTINGS
    // ========================================
    EXCHANGE: 'binance',
    API_KEY: process.env.API_KEY,
    API_SECRET: process.env.API_SECRET,
    
    // ========================================
    // ⏱️ TIMING SETTINGS
    // ========================================
    TRADING_INTERVAL: 300000,        // 5 minutes
    POSITION_MONITOR_INTERVAL: 60000, // 1 minute
    
    // ========================================
    // 💰 POSITION SIZING
    // ========================================
    LEVERAGE: 3,
    RESERVED_AMOUNT: 10,
    NUMBER_OF_TOKENS: 5,
    MAX_POSITIONS: 5,
    
    // ========================================
    // 📊 ENHANCED SCANNING SETTINGS
    // ========================================
    SCAN_TOP_N_TOKENS: 50,           // Scan top 50 by volume
    MIN_FUNDING_RATE: 0.005,         // 0.005% minimum
    
    // ========================================
    // 🎯 MULTI-TIMEFRAME TREND SETTINGS
    // ========================================
    TREND_TIMEFRAMES: ['1h', '4h', '1d'],
    TEMA_PERIOD: 200,
    MIN_TREND_MATCH: 2,              // At least 2/3 TFs must match
    TREND_STRENGTH_THRESHOLD: 0.5,
    
    // ========================================
    // 📈 ADVANCED FILTERS
    // ========================================
    // ATR Filter
    ENABLE_ATR_FILTER: true,
    MIN_ATR_PERCENT: 0.8,
    MAX_ATR_PERCENT: 2.5,
    
    // Volume Surge Filter
    ENABLE_VOLUME_SURGE: true,
    VOLUME_SURGE_MULTIPLIER: 1.5,    // 15m volume > 1.5x average
    
    // Spread Filter
    ENABLE_SPREAD_FILTER: true,
    MAX_SPREAD_PERCENT: 0.1,
    
    // VWAP Filter
    ENABLE_VWAP_FILTER: true,
    
    // OI (Open Interest) Filter
    ENABLE_OI_FILTER: true,
    
    // Liquidation Zone Filter
    ENABLE_LIQUIDATION_FILTER: true,
    LIQUIDATION_PROXIMITY_PERCENT: 2, // Avoid if price within 2% of large liq zones
    
    // ========================================
    // 🏆 SCORING SYSTEM
    // ========================================
    MIN_SCORE: 4,                    // Minimum score to trade (out of 6)
    SCORE_WEIGHTS: {
        FUNDING_CONSISTENCY: 1,      // Multi-TF funding consistency
        TREND_CONFIRMATION: 1,       // Multi-TF trend match
        OI_DIRECTION: 1,             // OI alignment
        ATR_QUALITY: 1,              // ATR in range
        SPREAD_QUALITY: 1,           // Low spread
        VOLUME_SURGE: 1              // Volume spike
    },
    
    // ========================================
    // ⏰ FUNDING TIME PRIORITY
    // ========================================
    ENABLE_FUNDING_TIME_PRIORITY: true,
    FUNDING_TIME_BONUS_MINUTES: 60,  // Boost score if funding within 60 min
    FUNDING_TIME_BONUS_POINTS: 0.5,  // Extra 0.5 points for near funding
    
    // ========================================
    // 🛡️ BTC SAFETY FILTER
    // ========================================
    BTC_SYMBOL: 'BTC/USDT:USDT',
    ENABLE_BTC_SAFETY: true,
    BTC_VOLATILITY_THRESHOLD: 3,     // Skip entries if BTC moves >3% in 1H
    BTC_TEMA_BREAK_CHECK: true,      // Skip if BTC breaks 1H TEMA
    
    // ========================================
    // 🚪 EXIT CONDITIONS
    // ========================================
    EXIT_CONDITIONS: {
        FUNDING_FLIP: true,          // Exit if funding flips direction
        TREND_WEAKEN: true,          // Exit if 2/3 TF trends flip
        OI_REVERSE: true,            // Exit if OI reverses
        OPPOSITE_CANDLES: 2          // Exit after 2 consecutive opposite candles
    },
    
    // ========================================
    // 🛡️ RISK MANAGEMENT
    // ========================================
    STOP_LOSS_PERCENT: 5,
    TAKE_PROFIT_PERCENT: null,       // Trend following - no TP
    ENABLE_STOP_LOSS: true,
    ENABLE_TAKE_PROFIT: false,
    ENABLE_POSITION_MONITORING: true,
    
    // ========================================
    // 📊 MONITORING
    // ========================================
    ENABLE_LOGGING: true,
    VERBOSE_LOGGING: true,
    DRY_RUN: false,
    
    // ========================================
    // 🚨 SAFETY LIMITS
    // ========================================
    MIN_BALANCE: 50,
    MAX_RETRIES: 3,
};

console.log('\n⚙️ Enhanced Multi-Timeframe Configuration:');
console.log(`   Scan Top: ${module.exports.SCAN_TOP_N_TOKENS} tokens`);
console.log(`   Timeframes: ${module.exports.TREND_TIMEFRAMES.join(', ')}`);
console.log(`   Min TF Match: ${module.exports.MIN_TREND_MATCH}/3`);
console.log(`   Min Score: ${module.exports.MIN_SCORE}/6`);
console.log(`   Funding Time Priority: ${module.exports.ENABLE_FUNDING_TIME_PRIORITY ? '✅' : '❌'}`);
console.log(`   BTC Safety Filter: ${module.exports.ENABLE_BTC_SAFETY ? '✅' : '❌'}`);
console.log('✅ Configuration loaded\n');