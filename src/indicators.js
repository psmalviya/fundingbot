// src/indicators.js - ENHANCED WITH SUPERTREND (OPTIONAL)
const config = require('./config');

class Indicators {
    constructor() {
        this.exchange = new (require('./exchanges'))();
    }

    // ✅ PRIMARY: BTC Trend using TEMA200 (4H)
    async getBTCTrend4h() {
        try {
            console.log('📊 Analyzing BTC trend...');
            const candles = await this.exchange.getCandles(config.BTC_SYMBOL, '4h', 250);
            
            if (candles.length < 200) {
                console.log('⚠️ Not enough candles for TEMA200');
                return 'NEUTRAL';
            }
            
            // Calculate proper TEMA200
            const tema200 = this.calculateTEMA(candles, 200);
            const currentPrice = candles[candles.length - 1].close;
            
            // Calculate trend strength
            const trendStrength = ((currentPrice - tema200) / tema200) * 100;
            
            // Determine trend with strength threshold
            let trend = 'NEUTRAL';
            if (trendStrength > config.TREND_STRENGTH_THRESHOLD) {
                trend = 'LONG';
            } else if (trendStrength < -config.TREND_STRENGTH_THRESHOLD) {
                trend = 'SHORT';
            }
            
            console.log(`📊 BTC Trend Analysis (TEMA200):
    Current Price: $${currentPrice.toFixed(2)}
    TEMA200: $${tema200.toFixed(2)}
    Trend Strength: ${trendStrength.toFixed(2)}%
    Trend: ${trend}`);
            
            return trend;
            
        } catch (error) {
            console.error('❌ BTC trend error:', error.message);
            return 'NEUTRAL';
        }
    }

    // ✅ OPTIONAL: SuperTrend as confirmation (if you want to use it)
    async getBTCTrendWithSuperTrend() {
        try {
            console.log('📊 Analyzing BTC trend with TEMA200 + SuperTrend...');
            const candles = await this.exchange.getCandles(config.BTC_SYMBOL, '4h', 250);
            
            if (candles.length < 200) {
                console.log('⚠️ Not enough candles');
                return 'NEUTRAL';
            }
            
            // Get TEMA trend
            const tema200 = this.calculateTEMA(candles, 200);
            const currentPrice = candles[candles.length - 1].close;
            const trendStrength = ((currentPrice - tema200) / tema200) * 100;
            
            let temaTrend = 'NEUTRAL';
            if (trendStrength > config.TREND_STRENGTH_THRESHOLD) {
                temaTrend = 'LONG';
            } else if (trendStrength < -config.TREND_STRENGTH_THRESHOLD) {
                temaTrend = 'SHORT';
            }
            
            // Get SuperTrend
            const supertrend = this.calculateSuperTrend(candles, 10, 3);
            const supertrendDirection = supertrend.trend;
            
            console.log(`📊 Combined Analysis:
    TEMA200: ${temaTrend}
    SuperTrend: ${supertrendDirection}
    Current Price: $${currentPrice.toFixed(2)}`);
            
            // If both agree, stronger signal
            if (temaTrend === supertrendDirection && temaTrend !== 'NEUTRAL') {
                console.log(`✅ STRONG ${temaTrend} SIGNAL (TEMA + SuperTrend agree)`);
                return temaTrend;
            }
            
            // Otherwise use TEMA as primary
            console.log(`⚠️ Signals differ - using TEMA as primary: ${temaTrend}`);
            return temaTrend;
            
        } catch (error) {
            console.error('❌ Combined trend error:', error.message);
            return 'NEUTRAL';
        }
    }

    // ✅ Calculate TEMA (Triple EMA)
    calculateTEMA(candles, period) {
        const closes = candles.map(c => c.close);
        
        if (closes.length < period) {
            throw new Error('Not enough data for TEMA');
        }
        
        // Calculate EMA1
        const ema1Values = this.calculateEMA(closes, period);
        
        // Calculate EMA2 (EMA of EMA1)
        const ema2Values = this.calculateEMA(ema1Values, period);
        
        // Calculate EMA3 (EMA of EMA2)
        const ema3Values = this.calculateEMA(ema2Values, period);
        
        // TEMA = 3*EMA1 - 3*EMA2 + EMA3
        const ema1 = ema1Values[ema1Values.length - 1];
        const ema2 = ema2Values[ema2Values.length - 1];
        const ema3 = ema3Values[ema3Values.length - 1];
        
        const tema = (3 * ema1) - (3 * ema2) + ema3;
        
        return tema;
    }

    // ✅ Calculate EMA
    calculateEMA(data, period) {
        const k = 2 / (period + 1);
        const emaArray = [];
        
        // First EMA = SMA
        let ema = data.slice(0, period).reduce((a, b) => a + b) / period;
        emaArray.push(ema);
        
        // Rest EMAs
        for (let i = period; i < data.length; i++) {
            ema = (data[i] * k) + (ema * (1 - k));
            emaArray.push(ema);
        }
        
        return emaArray;
    }

    // ✅ NEW: Calculate SuperTrend (Optional confirmation)
    calculateSuperTrend(candles, period = 10, multiplier = 3) {
        try {
            if (candles.length < period) {
                return { trend: 'NEUTRAL', line: 0 };
            }

            // Calculate ATR
            const atr = this.calculateATRForSuperTrend(candles, period);
            
            // Get current candle
            const current = candles[candles.length - 1];
            const hl2 = (current.high + current.low) / 2;
            
            // Calculate basic upper and lower bands
            const basicUpper = hl2 + (multiplier * atr);
            const basicLower = hl2 - (multiplier * atr);
            
            // Simple trend determination
            let trend = 'NEUTRAL';
            if (current.close > basicUpper) {
                trend = 'LONG';
            } else if (current.close < basicLower) {
                trend = 'SHORT';
            } else {
                // Use previous trend or default to current position vs HL2
                trend = current.close > hl2 ? 'LONG' : 'SHORT';
            }
            
            return {
                trend: trend,
                line: trend === 'LONG' ? basicLower : basicUpper,
                atr: atr
            };
            
        } catch (error) {
            console.error('SuperTrend calculation error:', error.message);
            return { trend: 'NEUTRAL', line: 0 };
        }
    }

    // ✅ Helper: Calculate ATR for SuperTrend
    calculateATRForSuperTrend(candles, period) {
        const trueRanges = [];
        
        for (let i = 1; i < candles.length; i++) {
            const high = candles[i].high;
            const low = candles[i].low;
            const prevClose = candles[i - 1].close;
            
            const tr = Math.max(
                high - low,
                Math.abs(high - prevClose),
                Math.abs(low - prevClose)
            );
            
            trueRanges.push(tr);
        }
        
        // Average of last 'period' TRs
        const recentTRs = trueRanges.slice(-period);
        const atr = recentTRs.reduce((a, b) => a + b) / recentTRs.length;
        
        return atr;
    }

    // ✅ Volume Filter (optional - already in code)
    async checkVolume(symbol) {
        try {
            const ticker = await this.exchange.exchange.fetchTicker(symbol);
            const volume24h = ticker.quoteVolume || 0;
            
            const isHighVolume = volume24h >= config.MIN_24H_VOLUME;
            
            if (config.VERBOSE_LOGGING) {
                console.log(`📊 ${symbol} Volume: $${(volume24h / 1000000).toFixed(2)}M - ${isHighVolume ? '✅' : '❌'}`);
            }
            
            return isHighVolume;
            
        } catch (error) {
            return false;
        }
    }

    // ✅ Volatility Filter (optional - already in code)
    async checkVolatility(symbol) {
        try {
            const candles = await this.exchange.getCandles(symbol, '1h', 24);
            
            if (candles.length < 14) {
                return true;
            }
            
            const atr = this.calculateATRForSuperTrend(candles, 14);
            const currentPrice = candles[candles.length - 1].close;
            const volatility = (atr / currentPrice) * 100;
            
            const isAcceptable = volatility >= config.MIN_VOLATILITY && volatility <= config.MAX_VOLATILITY;
            
            if (config.VERBOSE_LOGGING) {
                console.log(`📊 ${symbol} Volatility: ${volatility.toFixed(2)}% - ${isAcceptable ? '✅' : '❌'}`);
            }
            
            return isAcceptable;
            
        } catch (error) {
            return true;
        }
    }

    // ✅ Correlation Check (optional - already in code)
    async checkCorrelation(symbol1, symbol2) {
        try {
            const candles1 = await this.exchange.getCandles(symbol1, '1h', 50);
            const candles2 = await this.exchange.getCandles(symbol2, '1h', 50);
            
            if (candles1.length < 30 || candles2.length < 30) {
                return 0;
            }
            
            const returns1 = this.calculateReturns(candles1);
            const returns2 = this.calculateReturns(candles2);
            
            const correlation = this.pearsonCorrelation(returns1, returns2);
            
            return correlation;
            
        } catch (error) {
            return 0;
        }
    }

    // ✅ Helper: Calculate returns
    calculateReturns(candles) {
        const returns = [];
        for (let i = 1; i < candles.length; i++) {
            const ret = (candles[i].close - candles[i - 1].close) / candles[i - 1].close;
            returns.push(ret);
        }
        return returns;
    }

    // ✅ Helper: Pearson correlation
    pearsonCorrelation(x, y) {
        const n = Math.min(x.length, y.length);
        
        let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
        
        for (let i = 0; i < n; i++) {
            sumX += x[i];
            sumY += y[i];
            sumXY += x[i] * y[i];
            sumX2 += x[i] * x[i];
            sumY2 += y[i] * y[i];
        }
        
        const numerator = (n * sumXY) - (sumX * sumY);
        const denominator = Math.sqrt(((n * sumX2) - (sumX * sumX)) * ((n * sumY2) - (sumY * sumY)));
        
        if (denominator === 0) return 0;
        
        return numerator / denominator;
    }
}

module.exports = Indicators;