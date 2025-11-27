// src/config.js - TREND FOLLOWING VERSION
require('dotenv').config();

// Validate API Keys
if (!process.env.API_KEY || !process.env.API_SECRET) {
    console.error('❌ CRITICAL: API keys missing in .env file!');
    console.error('Please create .env file with:');
    console.error('API_KEY=your_binance_api_key');
    console.error('API_SECRET=your_binance_api_secret');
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
    TRADING_INTERVAL: 300000,        // 5 minutes - Check trend & positions
    POSITION_MONITOR_INTERVAL: 60000, // 1 minute - Only for SL checks
    
    // ========================================
    // 💰 POSITION SIZING
    // ========================================
    LEVERAGE: 3,                     // 3x leverage (safe)
    RESERVED_AMOUNT: 10,             // $10 reserve
    NUMBER_OF_TOKENS: 5,             // 5 simultaneous positions
    MAX_POSITIONS: 5,
    
    // ========================================
    // 📊 FUNDING RATE SETTINGS
    // ========================================
    MIN_FUNDING_RATE: 0.005,         // 0.005% minimum (0.0001 = 0.01%)
    
    // ========================================
    // 🎯 BTC TREND SETTINGS (MAIN STRATEGY)
    // ========================================
    BTC_SYMBOL: 'BTC/USDT:USDT',     // Perpetual symbol
    BTC_TIMEFRAME: '4h',              // 4-hour timeframe
    TEMA_PERIOD: 200,                 // TEMA 200 for trend
    TREND_STRENGTH_THRESHOLD: 0.5,    // Minimum 0.5% difference
    
    // ========================================
    // 🛡️ RISK MANAGEMENT - TREND FOLLOWING
    // ========================================
    STOP_LOSS_PERCENT: 5,            // ✅ 5% stop loss ONLY
    TAKE_PROFIT_PERCENT: null,       // ❌ NO TAKE PROFIT (trend following)
    
    // ========================================
    // 📈 MARKET FILTERS (OPTIMIZED)
    // ========================================
    QUICK_SCAN: true,                // ✅ Fast scanning
    ENABLE_VOLUME_FILTER: false,     // ❌ Disabled for speed
    ENABLE_VOLATILITY_FILTER: false, // ❌ Disabled for speed
    ENABLE_CORRELATION_FILTER: true, // ✅ Basic diversification
    MAX_CORRELATION: 0.7,
    
    // ========================================
    // 🎯 POSITION MANAGEMENT - TREND BASED
    // ========================================
    ENABLE_STOP_LOSS: true,          // ✅ Only SL enabled
    ENABLE_TAKE_PROFIT: false,       // ❌ NO TP - Close on trend change
    CLOSE_ON_TREND_REVERSAL: true,   // ✅ NEW: Close all on trend change
    ENABLE_POSITION_MONITORING: true, // ✅ Monitor for SL only
    
    // ========================================
    // 📊 MONITORING
    // ========================================
    ENABLE_LOGGING: true,
    ENABLE_TELEGRAM: false,
    DRY_RUN: false,
    VERBOSE_LOGGING: false,
    
    // ========================================
    // 🚨 SAFETY LIMITS
    // ========================================
    MIN_BALANCE: 50,
    MAX_RETRIES: 3,
    
    // ========================================
    // 📈 PERFORMANCE TRACKING
    // ========================================
    TRACK_FUNDING_EARNED: true,
    TRACK_PRICE_PNL: true,
};

// Validation
console.log('\n⚙️ Trend Following Configuration:');
console.log(`   Trading Interval: ${module.exports.TRADING_INTERVAL / 1000}s`);
console.log(`   Position Monitor: ${module.exports.POSITION_MONITOR_INTERVAL / 1000}s`);
console.log(`   Leverage: ${module.exports.LEVERAGE}x`);
console.log(`   Tokens: ${module.exports.NUMBER_OF_TOKENS}`);
console.log(`   Min Funding: ${module.exports.MIN_FUNDING_RATE}%`);
console.log(`   Stop Loss: ${module.exports.STOP_LOSS_PERCENT}%`);
console.log(`   Take Profit: DISABLED (Trend Following)`);
console.log(`\n🎯 Strategy Mode: TREND FOLLOWING`);
console.log(`   BTC Timeframe: ${module.exports.BTC_TIMEFRAME}`);
console.log(`   TEMA Period: ${module.exports.TEMA_PERIOD}`);
console.log(`   Close on Trend Reversal: ${module.exports.CLOSE_ON_TREND_REVERSAL ? '✅ ON' : '❌ OFF'}`);
console.log('✅ Configuration loaded\n');