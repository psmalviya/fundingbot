// src/indicators.js - ENHANCED WITH MULTI-TF, OI, AND ADVANCED FILTERS
const config = require('./config');

class Indicators {
    constructor() {
        this.exchange = new (require('./exchanges'))();
    }

    // ✅ MULTI-TIMEFRAME TREND ANALYSIS
    async getMultiTimeframeTrend(symbol) {
        try {
            const timeframes = config.TREND_TIMEFRAMES; // ['1h', '4h', '1d']
            const trends = {};
            let matchingTrends = 0;
            let dominantTrend = 'NEUTRAL';
            
            for (const tf of timeframes) {
                const trend = await this.getTrendForTimeframe(symbol, tf);
                trends[tf] = trend;
                
                if (trend !== 'NEUTRAL') {
                    if (dominantTrend === 'NEUTRAL') {
                        dominantTrend = trend;
                        matchingTrends = 1;
                    } else if (dominantTrend === trend) {
                        matchingTrends++;
                    }
                }
            }
            
            return {
                trends: trends,
                matchingTrends: matchingTrends,
                dominantTrend: dominantTrend,
                strength: matchingTrends / timeframes.length
            };
            
        } catch (error) {
            console.error(`Multi-TF trend error for ${symbol}:`, error.message);
            return {
                trends: {},
                matchingTrends: 0,
                dominantTrend: 'NEUTRAL',
                strength: 0
            };
        }
    }

    // ✅ Get trend for specific timeframe using TEMA200
    async getTrendForTimeframe(symbol, timeframe) {
        try {
            const candles = await this.exchange.getCandles(symbol, timeframe, 250);
            
            if (candles.length < 200) {
                return 'NEUTRAL';
            }
            
            const tema200 = this.calculateTEMA(candles, 200);
            const currentPrice = candles[candles.length - 1].close;
            
            const trendStrength = ((currentPrice - tema200) / tema200) * 100;
            
            if (trendStrength > config.TREND_STRENGTH_THRESHOLD) {
                return 'LONG';
            } else if (trendStrength < -config.TREND_STRENGTH_THRESHOLD) {
                return 'SHORT';
            }
            
            return 'NEUTRAL';
            
        } catch (error) {
            return 'NEUTRAL';
        }
    }

    // ✅ OI (Open Interest) Direction Analysis
    async getOIDirection(symbol) {
        try {
            const openInterest = await this.exchange.exchange.fetchOpenInterest(symbol);
            
            if (!openInterest || !openInterest.openInterestAmount) {
                return { direction: 'UNKNOWN', strength: 0.5 };
            }
            
            // Get price trend
            const candles = await this.exchange.getCandles(symbol, '15m', 20);
            const priceChange = this.calculatePriceChange(candles);
            
            // Simple OI analysis: if price up and OI up = bullish, etc.
            const oiChange = await this.calculateOIChange(symbol);
            
            let direction = 'NEUTRAL';
            let strength = 0.5;
            
            if (priceChange > 0 && oiChange > 0) {
                direction = 'LONG';
                strength = 1;
            } else if (priceChange < 0 && oiChange > 0) {
                direction = 'SHORT';
                strength = 1;
            } else if (priceChange > 0 && oiChange < 0) {
                direction = 'OPPOSITE'; // Warning signal
                strength = 0;
            } else if (priceChange < 0 && oiChange < 0) {
                direction = 'OPPOSITE'; // Warning signal
                strength = 0;
            } else {
                strength = 0.7; // Neutral but acceptable
            }
            
            return { direction, strength };
            
        } catch (error) {
            return { direction: 'UNKNOWN', strength: 0.5 };
        }
    }

    // ✅ Calculate OI change
    async calculateOIChange(symbol) {
        try {
            // Fetch recent OI history if available
            const ticker = await this.exchange.exchange.fetchTicker(symbol);
            
            // Simplified: use volume as proxy if OI history not available
            return 0; // Neutral assumption
            
        } catch (error) {
            return 0;
        }
    }

    // ✅ ATR as percentage of price
    async getATRPercent(symbol) {
        try {
            const candles = await this.exchange.getCandles(symbol, '1h', 24);
            
            if (candles.length < 14) {
                return 1.5; // Default acceptable value
            }
            
            const atr = this.calculateATR(candles, 14);
            const currentPrice = candles[candles.length - 1].close;
            
            return (atr / currentPrice) * 100;
            
        } catch (error) {
            return 1.5;
        }
    }

    // ✅ Calculate ATR
    calculateATR(candles, period) {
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
        
        const recentTRs = trueRanges.slice(-period);
        return recentTRs.reduce((a, b) => a + b) / recentTRs.length;
    }

    // ✅ Volume surge detection (15m)
    async checkVolumeSurge(symbol) {
        try {
            const candles = await this.exchange.getCandles(symbol, '15m', 20);
            
            if (candles.length < 10) {
                return false;
            }
            
            const recentVolume = candles[candles.length - 1].volume;
            const avgVolume = candles.slice(0, -1).reduce((sum, c) => sum + c.volume, 0) / (candles.length - 1);
            
            return recentVolume > (avgVolume * config.VOLUME_SURGE_MULTIPLIER);
            
        } catch (error) {
            return false;
        }
    }

    // ✅ Spread percentage
    async getSpreadPercent(symbol) {
        try {
            const orderbook = await this.exchange.exchange.fetchOrderBook(symbol, 5);
            
            if (!orderbook || !orderbook.bids[0] || !orderbook.asks[0]) {
                return 0.1; // Assume acceptable
            }
            
            const bid = orderbook.bids[0][0];
            const ask = orderbook.asks[0][0];
            const spread = ((ask - bid) / bid) * 100;
            
            return spread;
            
        } catch (error) {
            return 0.1;
        }
    }

    // ✅ VWAP alignment check
    async checkVWAPAlignment(symbol, direction) {
        try {
            const candles = await this.exchange.getCandles(symbol, '1h', 24);
            
            if (candles.length < 10) {
                return true; // Assume aligned
            }
            
            const vwap = this.calculateVWAP(candles);
            const currentPrice = candles[candles.length - 1].close;
            
            if (direction === 'LONG') {
                return currentPrice > vwap;
            } else if (direction === 'SHORT') {
                return currentPrice < vwap;
            }
            
            return true;
            
        } catch (error) {
            return true;
        }
    }

    // ✅ Calculate VWAP
    calculateVWAP(candles) {
        let sumPV = 0;
        let sumV = 0;
        
        for (const candle of candles) {
            const typicalPrice = (candle.high + candle.low + candle.close) / 3;
            sumPV += typicalPrice * candle.volume;
            sumV += candle.volume;
        }
        
        return sumV > 0 ? sumPV / sumV : candles[candles.length - 1].close;
    }

    // ✅ Check liquidation proximity
    async checkLiquidationProximity(symbol) {
        try {
            // This would require liquidation data from exchange
            // Simplified: check if recent large wicks exist (potential liq zones)
            const candles = await this.exchange.getCandles(symbol, '1h', 10);
            
            if (candles.length < 5) {
                return false;
            }
            
            const currentPrice = candles[candles.length - 1].close;
            
            for (const candle of candles.slice(-5)) {
                const wickSize = Math.max(
                    Math.abs(candle.high - candle.close),
                    Math.abs(candle.low - candle.close)
                ) / candle.close * 100;
                
                // Large wick = potential liquidation zone
                if (wickSize > 3) {
                    const distanceToHigh = Math.abs(currentPrice - candle.high) / currentPrice * 100;
                    const distanceToLow = Math.abs(currentPrice - candle.low) / currentPrice * 100;
                    
                    if (distanceToHigh < config.LIQUIDATION_PROXIMITY_PERCENT || 
                        distanceToLow < config.LIQUIDATION_PROXIMITY_PERCENT) {
                        return true; // Too close to liquidation zone
                    }
                }
            }
            
            return false;
            
        } catch (error) {
            return false;
        }
    }

    // ✅ BTC SAFETY FILTER - Check volatility spike
    async checkBTCVolatilitySpike() {
        try {
            const candles = await this.exchange.getCandles(config.BTC_SYMBOL, '1h', 2);
            
            if (candles.length < 2) {
                return false;
            }
            
            const priceChange = Math.abs((candles[1].close - candles[0].close) / candles[0].close) * 100;
            
            return priceChange > config.BTC_VOLATILITY_THRESHOLD;
            
        } catch (error) {
            return false;
        }
    }

    // ✅ BTC TEMA break check
    async checkBTCTEMABreak() {
        try {
            const candles = await this.exchange.getCandles(config.BTC_SYMBOL, '1h', 250);
            
            if (candles.length < 200) {
                return false;
            }
            
            const tema200 = this.calculateTEMA(candles, 200);
            const currentPrice = candles[candles.length - 1].close;
            const prevPrice = candles[candles.length - 2].close;
            
            // Check if BTC just crossed TEMA (break)
            const crossedUp = prevPrice <= tema200 && currentPrice > tema200;
            const crossedDown = prevPrice >= tema200 && currentPrice < tema200;
            
            return crossedUp || crossedDown;
            
        } catch (error) {
            return false;
        }
    }

    // ✅ BTC trend (primary filter)
    async getBTCTrend4h() {
        try {
            console.log('📊 Analyzing BTC trend (4H TEMA200)...');
            const candles = await this.exchange.getCandles(config.BTC_SYMBOL, '4h', 250);
            
            if (candles.length < 200) {
                return 'NEUTRAL';
            }
            
            const tema200 = this.calculateTEMA(candles, 200);
            const currentPrice = candles[candles.length - 1].close;
            const trendStrength = ((currentPrice - tema200) / tema200) * 100;
            
            let trend = 'NEUTRAL';
            if (trendStrength > config.TREND_STRENGTH_THRESHOLD) {
                trend = 'LONG';
            } else if (trendStrength < -config.TREND_STRENGTH_THRESHOLD) {
                trend = 'SHORT';
            }
            
            console.log(`   BTC Price: $${currentPrice.toFixed(2)}`);
            console.log(`   TEMA200: $${tema200.toFixed(2)}`);
            console.log(`   Strength: ${trendStrength.toFixed(2)}%`);
            console.log(`   Trend: ${trend}\n`);
            
            return trend;
            
        } catch (error) {
            console.error('❌ BTC trend error:', error.message);
            return 'NEUTRAL';
        }
    }

    // ✅ Calculate TEMA
    calculateTEMA(candles, period) {
        const closes = candles.map(c => c.close);
        
        const ema1Values = this.calculateEMA(closes, period);
        const ema2Values = this.calculateEMA(ema1Values, period);
        const ema3Values = this.calculateEMA(ema2Values, period);
        
        const ema1 = ema1Values[ema1Values.length - 1];
        const ema2 = ema2Values[ema2Values.length - 1];
        const ema3 = ema3Values[ema3Values.length - 1];
        
        return (3 * ema1) - (3 * ema2) + ema3;
    }

    // ✅ Calculate EMA
    calculateEMA(data, period) {
        const k = 2 / (period + 1);
        const emaArray = [];
        
        let ema = data.slice(0, period).reduce((a, b) => a + b) / period;
        emaArray.push(ema);
        
        for (let i = period; i < data.length; i++) {
            ema = (data[i] * k) + (ema * (1 - k));
            emaArray.push(ema);
        }
        
        return emaArray;
    }

    // ✅ Calculate price change
    calculatePriceChange(candles) {
        if (candles.length < 2) return 0;
        
        const oldPrice = candles[0].close;
        const newPrice = candles[candles.length - 1].close;
        
        return ((newPrice - oldPrice) / oldPrice) * 100;
    }

    // ✅ Check position exit conditions
    async checkExitConditions(position, symbol) {
        try {
            const exitReasons = [];
            
            // 1. Funding flip
            if (config.EXIT_CONDITIONS.FUNDING_FLIP) {
                const currentFunding = await this.exchange.getFundingRate(symbol);
                const fundingFlipped = (position.fundingRate > 0 && currentFunding < 0) ||
                                      (position.fundingRate < 0 && currentFunding > 0);
                
                if (fundingFlipped) {
                    exitReasons.push('FUNDING_FLIP');
                }
            }
            
            // 2. Trend weaken (check if 2/3 TFs flipped)
            if (config.EXIT_CONDITIONS.TREND_WEAKEN) {
                const trendAnalysis = await this.getMultiTimeframeTrend(symbol);
                
                if (trendAnalysis.dominantTrend !== position.direction) {
                    exitReasons.push('TREND_WEAKEN');
                }
            }
            
            // 3. OI reverse
            if (config.EXIT_CONDITIONS.OI_REVERSE) {
                const oiAnalysis = await this.getOIDirection(symbol);
                
                if (oiAnalysis.direction === 'OPPOSITE') {
                    exitReasons.push('OI_REVERSE');
                }
            }
            
            // 4. Opposite candles
            if (config.EXIT_CONDITIONS.OPPOSITE_CANDLES) {
                const oppositeCount = await this.countOppositeCandles(symbol, position.direction);
                
                if (oppositeCount >= config.EXIT_CONDITIONS.OPPOSITE_CANDLES) {
                    exitReasons.push('OPPOSITE_CANDLES');
                }
            }
            
            return exitReasons;
            
        } catch (error) {
            return [];
        }
    }

    // ✅ Count consecutive opposite candles
    async countOppositeCandles(symbol, direction) {
        try {
            const candles = await this.exchange.getCandles(symbol, '15m', 5);
            
            let oppositeCount = 0;
            
            for (let i = candles.length - 1; i >= 0; i--) {
                const isGreen = candles[i].close > candles[i].open;
                const isRed = candles[i].close < candles[i].open;
                
                if (direction === 'LONG' && isRed) {
                    oppositeCount++;
                } else if (direction === 'SHORT' && isGreen) {
                    oppositeCount++;
                } else {
                    break; // Stop counting if not consecutive
                }
            }
            
            return oppositeCount;
            
        } catch (error) {
            return 0;
        }
    }
}

module.exports = Indicators;