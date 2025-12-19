/*


// src/fundingScanner.js - FIXED: PROPER BINANCE FUNDING RATE FETCH
const config = require('./config');

class FundingScanner {
    constructor() {
        this.exchange = new (require('./exchanges'))();
        this.indicators = new (require('./indicators'))();
    }

    async getTop50Tokens() {
        try {
            console.log(`🔍 Fetching top ${config.SCAN_TOP_N_TOKENS} tokens by volume...`);
            const markets = await this.exchange.fetchMarkets();
            
            const tickers = await this.exchange.exchange.fetchTickers();
            
            const marketsWithVolume = markets
                .map(market => ({
                    symbol: market.symbol,
                    volume24h: tickers[market.symbol]?.quoteVolume || 0
                }))
                .filter(m => m.volume24h > 0)
                .sort((a, b) => b.volume24h - a.volume24h)
                .slice(0, config.SCAN_TOP_N_TOKENS);
            
            console.log(`✅ Found ${marketsWithVolume.length} tokens\n`);
            
            return marketsWithVolume.map(m => m.symbol);
            
        } catch (error) {
            console.error('❌ Error fetching tokens:', error.message);
            return this.getFallbackTop50();
        }
    }

    getFallbackTop50() {
        return [
            'BTC/USDT:USDT', 'ETH/USDT:USDT', 'BNB/USDT:USDT', 'SOL/USDT:USDT',
            'XRP/USDT:USDT', 'ADA/USDT:USDT', 'DOGE/USDT:USDT', 'AVAX/USDT:USDT',
            'DOT/USDT:USDT', 'MATIC/USDT:USDT', 'LINK/USDT:USDT', 'UNI/USDT:USDT',
            'ATOM/USDT:USDT', 'LTC/USDT:USDT', 'ETC/USDT:USDT', 'XLM/USDT:USDT',
            'AGT/USDT:USDT', 'ZKJ/USDT:USDT', 'ARC/USDT:USDT', 'CELR/USDT:USDT',
            'ICP/USDT:USDT', 'APT/USDT:USDT', 'ARB/USDT:USDT', 'OP/USDT:USDT'
        ];
    }

    async getEnhancedLeaderboard() {
        try {
            console.log('\n' + '═'.repeat(70));
            console.log('🚀 FUNDING RATE SCAN (BINANCE PERPETUAL FUTURES)');
            console.log('═'.repeat(70));
            
            const topTokens = await this.getTop50Tokens();
            
            if (topTokens.length === 0) {
                console.log('❌ No tokens available');
                return [];
            }
            
            console.log(`📊 Scanning ${topTokens.length} tokens...`);
            console.log(`   Min Funding: ${config.MIN_FUNDING_RATE}%\n`);
            
            const scoredTokens = [];
            let processedCount = 0;
            const batchSize = 5; // Smaller batches for reliability
            
            for (let i = 0; i < topTokens.length; i += batchSize) {
                const batch = topTokens.slice(i, i + batchSize);
                
                for (const symbol of batch) {
                    processedCount++;
                    
                    try {
                        const tokenData = await this.analyzeToken(symbol);
                        
                        if (tokenData) {
                            scoredTokens.push(tokenData);
                            
                            const timeStr = tokenData.nextFundingMinutes ? `⏰${tokenData.nextFundingMinutes}m` : '';
                            console.log(`   ✅ ${tokenData.symbol.padEnd(20)} ${tokenData.fundingRateDisplay.padEnd(8)} ${tokenData.fundingDirection.padEnd(6)} ${timeStr}`);
                        }
                    } catch (err) {
                        // Skip errors silently
                    }
                }
                
                await this.delay(500); // Avoid rate limits
            }

            console.log('\n' + '═'.repeat(70));
            console.log(`✅ SCAN COMPLETE: ${processedCount} analyzed, ${scoredTokens.length} passed`);
            console.log('═'.repeat(70));

            if (scoredTokens.length === 0) {
                console.log('\n⚠️  No tokens passed filters');
                console.log(`💡 Current Min Funding: ${config.MIN_FUNDING_RATE}%`);
                console.log('💡 Try lowering MIN_FUNDING_RATE to 0.01% in config.js\n');
                return [];
            }

            // ✅ CRITICAL: Sort by ABSOLUTE funding rate (highest first)
            const sortedTokens = scoredTokens.sort((a, b) => {
                const aFunding = Math.abs(a.fundingRate);
                const bFunding = Math.abs(b.fundingRate);
                return bFunding - aFunding; // Descending order
            });

            console.log('\n🏆 TOP FUNDING RATES (SORTED BY RATE):');
            console.log('═'.repeat(70));
            sortedTokens.slice(0, 20).forEach((token, index) => {
                const num = String(index + 1).padStart(2);
                const fundingStr = token.fundingRateDisplay;
                const side = token.fundingDirection === 'LONG' ? '📈 LONG' : '📉 SHORT';
                const timeStr = token.nextFundingMinutes ? ` ⏰ ${token.nextFundingMinutes}min` : '';
                
                console.log(`   ${num}. ${token.symbol.padEnd(20)} ${fundingStr.padEnd(8)} ${side}${timeStr}`);
            });
            console.log('═'.repeat(70) + '\n');

            return sortedTokens;
            
        } catch (error) {
            console.error('❌ Scan error:', error.message);
            return [];
        }
    }

    async analyzeToken(symbol) {
        try {
            // ✅ CRITICAL: Fetch funding rate from Binance
            const fundingRateData = await this.exchange.exchange.fetchFundingRate(symbol);
            
            if (!fundingRateData || !fundingRateData.fundingRate) {
                return null;
            }
            
            // ✅ Binance returns funding rate as decimal
            // Example: 0.0001 = 0.01%
            const fundingRateDecimal = fundingRateData.fundingRate;
            const fundingRatePercent = fundingRateDecimal * 100;
            
            // Debug log
            if (config.VERBOSE_LOGGING && Math.abs(fundingRatePercent) > 0.01) {
                console.log(`      [DEBUG] ${symbol}: ${fundingRateDecimal} → ${fundingRatePercent.toFixed(4)}%`);
            }
            
            // Filter by minimum funding rate
            if (Math.abs(fundingRatePercent) < config.MIN_FUNDING_RATE) {
                return null;
            }
            
            // Direction: who pays us?
            // Positive funding = Longs pay shorts → We SHORT
            // Negative funding = Shorts pay longs → We LONG
            const fundingDirection = fundingRatePercent > 0 ? 'SHORT' : 'LONG';
            
            // Get next funding time
            const nextFundingMinutes = await this.getNextFundingTime(symbol, fundingRateData);
            
            // ✅ Relaxed trend check (optional)
            let trendAnalysis = { 
                matchingTrends: 1, 
                dominantTrend: fundingDirection 
            };
            
            if (config.MIN_TREND_MATCH > 0) {
                try {
                    trendAnalysis = await this.indicators.getMultiTimeframeTrend(symbol);
                } catch (err) {
                    // Use default if trend check fails
                }
            }
            
            // ✅ Calculate score (funding-focused)
            let score = 1; // Base score
            
            const absFunding = Math.abs(fundingRatePercent);
            
            // High funding = high priority
            if (absFunding >= config.HIGH_FUNDING_THRESHOLD) {
                score += 5; // 0.10%+ exceptional
            } else if (absFunding >= config.MEDIUM_FUNDING_THRESHOLD) {
                score += 3; // 0.07%+ very good
            } else if (absFunding >= config.LOW_FUNDING_THRESHOLD) {
                score += 2; // 0.05%+ good
            } else {
                score += 1; // 0.03%+ acceptable
            }
            
            // Near funding time bonus
            if (nextFundingMinutes && nextFundingMinutes <= 60) {
                score += 2;
            } else if (nextFundingMinutes && nextFundingMinutes <= 120) {
                score += 1;
            }
            
            // Trend alignment bonus
            if (trendAnalysis.dominantTrend === fundingDirection) {
                score += 1;
            }
            
            return {
                symbol: symbol,
                fundingRate: fundingRatePercent,
                fundingRateDisplay: `${absFunding.toFixed(4)}%`,
                fundingDirection: fundingDirection,
                nextFundingMinutes: nextFundingMinutes,
                totalScore: score,
                trendScore: trendAnalysis.matchingTrends / 3,
                scoreBreakdown: { 
                    funding: absFunding,
                    time: nextFundingMinutes || 480,
                    score: score
                },
                trendAnalysis: trendAnalysis,
                timestamp: Date.now()
            };
            
        } catch (error) {
            if (config.VERBOSE_LOGGING) {
                console.log(`      [ERROR] ${symbol}: ${error.message}`);
            }
            return null;
        }
    }

    async getNextFundingTime(symbol, fundingRateData = null) {
        try {
            if (!fundingRateData) {
                fundingRateData = await this.exchange.exchange.fetchFundingRate(symbol);
            }
            
            if (fundingRateData.fundingTimestamp) {
                const now = Date.now();
                const fundingTime = fundingRateData.fundingTimestamp;
                const minutesUntilFunding = Math.floor((fundingTime - now) / (1000 * 60));
                
                return minutesUntilFunding > 0 ? minutesUntilFunding : null;
            }
            
            return null;
            
        } catch (error) {
            return null;
        }
    }

    // ✅ CRITICAL FIX: Sort by FUNDING RATE first, then time
    async filterByBTCTrend(scoredTokens, btcTrend) {
        console.log(`\n🎯 SELECTING TOP ${config.NUMBER_OF_TOKENS} COINS`);
        console.log(`   BTC Trend: ${btcTrend}`);
        console.log('═'.repeat(70));
        
        // Filter by BTC trend (if not NEUTRAL)
        let matchingTokens = scoredTokens;
        if (btcTrend !== 'NEUTRAL') {
            matchingTokens = scoredTokens.filter(token => 
                token.fundingDirection === btcTrend
            );
            
            console.log(`   Filtered: ${matchingTokens.length} tokens match ${btcTrend} direction`);
        }
        
        if (matchingTokens.length === 0) {
            console.log(`\n⚠️  No tokens match ${btcTrend} trend`);
            console.log('═'.repeat(70) + '\n');
            return [];
        }
        
        // ✅ CRITICAL: Priority is FUNDING RATE (90%) + TIME (10%)
        const topTokens = matchingTokens
            .map(token => {
                const timeMinutes = token.nextFundingMinutes || 480;
                const fundingRate = Math.abs(token.fundingRate);
                
                // Calculate priority score
                // 90% weight on funding rate, 10% on time
                let priorityScore = 0;
                
                // 1. Funding rate (0-10000 points)
                priorityScore += fundingRate * 100000; // 0.1% = 10000 pts
                
                // 2. Time bonus (0-1000 points)
                if (timeMinutes <= 60) {
                    priorityScore += 1000;
                } else if (timeMinutes <= 120) {
                    priorityScore += 500;
                } else if (timeMinutes <= 240) {
                    priorityScore += 200;
                }
                
                return {
                    ...token,
                    priorityScore: priorityScore
                };
            })
            .sort((a, b) => b.priorityScore - a.priorityScore) // Highest first
            .slice(0, config.NUMBER_OF_TOKENS);
        
        console.log(`\n✅ SELECTED ${topTokens.length} TOKENS (HIGHEST FUNDING FIRST):`);
        console.log('═'.repeat(70));
        
        topTokens.forEach((token, index) => {
            const num = String(index + 1).padStart(2);
            const fundingStr = token.fundingRateDisplay;
            const side = token.fundingDirection === 'LONG' ? '📈 LONG' : '📉 SHORT';
            const timeStr = token.nextFundingMinutes 
                ? `⏰ ${token.nextFundingMinutes}min` 
                : '⏰ --';
            const scoreStr = `Score: ${token.totalScore.toFixed(1)}`;
            
            console.log(`   ${num}. ${token.symbol.padEnd(20)} ${fundingStr.padEnd(8)} ${side.padEnd(10)} ${timeStr.padEnd(12)} ${scoreStr}`);
        });
        console.log('═'.repeat(70) + '\n');
        
        return topTokens;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = FundingScanner;


*/




// src/fundingScanner.js - CORRECT FUNDING LOGIC
const config = require('./config');

class FundingScanner {
    constructor() {
        this.exchange = new (require('./exchanges'))();
        this.indicators = new (require('./indicators'))();
    }

    async getTop50Tokens() {
        try {
            console.log(`🔍 Fetching top ${config.SCAN_TOP_N_TOKENS} tokens...`);
            const markets = await this.exchange.fetchMarkets();
            const tickers = await this.exchange.exchange.fetchTickers();
            
            const marketsWithVolume = markets
                .map(market => ({
                    symbol: market.symbol,
                    volume24h: tickers[market.symbol]?.quoteVolume || 0
                }))
                .filter(m => m.volume24h > 0)
                .sort((a, b) => b.volume24h - a.volume24h)
                .slice(0, config.SCAN_TOP_N_TOKENS);
            
            console.log(`✅ Found ${marketsWithVolume.length} tokens\n`);
            return marketsWithVolume.map(m => m.symbol);
            
        } catch (error) {
            console.error('❌ Error:', error.message);
            return [];
        }
    }

    // ✅ CORRECT: Determine direction based on FUNDING RATE
    determineTradeDirection(fundingRate) {
        // ✅ CORRECT LOGIC:
        // Funding Rate > 0 (positive) = Longs pay Shorts → Open SHORT to earn
        // Funding Rate < 0 (negative) = Shorts pay Longs → Open LONG to earn
        
        if (fundingRate > 0) {
            return {
                direction: 'SHORT',
                reason: `Funding +${(fundingRate * 100).toFixed(4)}% (Longs pay Shorts)`
            };
        } else if (fundingRate < 0) {
            return {
                direction: 'LONG',
                reason: `Funding ${(fundingRate * 100).toFixed(4)}% (Shorts pay Longs)`
            };
        } else {
            return {
                direction: 'NEUTRAL',
                reason: 'Funding rate is zero'
            };
        }
    }

    async getEnhancedLeaderboard() {
        try {
            console.log('\n' + '═'.repeat(70));
            console.log('🚀 FUNDING SCAN (CORRECT FUNDING LOGIC)');
            console.log('═'.repeat(70));
            
            const topTokens = await this.getTop50Tokens();
            
            if (topTokens.length === 0) {
                return [];
            }
            
            console.log(`📊 Scanning ${topTokens.length} tokens...`);
            console.log(`   Logic: Funding >0 → SHORT | Funding <0 → LONG`);
            console.log(`   Timeframes: ${config.TREND_TIMEFRAMES.join(', ')}`);
            console.log(`   Min Funding: ${config.MIN_FUNDING_RATE}%`);
            console.log(`   Filters: RSI(35-65), EMA, MACD\n`);
            
            const scoredTokens = [];
            let stats = {
                processed: 0,
                filteredByFunding: 0,
                filteredByTime: 0,
                filteredByTrend: 0,
                filteredByIndicators: 0
            };
            
            const batchSize = 5;
            
            for (let i = 0; i < topTokens.length; i += batchSize) {
                const batch = topTokens.slice(i, i + batchSize);
                
                for (const symbol of batch) {
                    stats.processed++;
                    
                    try {
                        const tokenData = await this.analyzeToken(symbol, stats);
                        
                        if (tokenData) {
                            scoredTokens.push(tokenData);
                            
                            const arrow = tokenData.fundingDirection === 'LONG' ? '📈' : '📉';
                            const fundingSign = tokenData.fundingRate > 0 ? '+' : '';
                            const timeStr = tokenData.nextFundingMinutes ? `⏰${tokenData.nextFundingMinutes}m` : '';
                            
                            console.log(`   ✅ ${tokenData.symbol.padEnd(20)} ${arrow} Fund:${fundingSign}${tokenData.fundingRate.toFixed(4)}% ${timeStr} Score:${tokenData.totalScore.toFixed(1)}`);
                        }
                    } catch (err) {
                        // Skip
                    }
                }
                
                await this.delay(500);
            }

            console.log('\n' + '═'.repeat(70));
            console.log(`✅ SCAN COMPLETE`);
            console.log(`   Analyzed: ${stats.processed}`);
            console.log(`   Passed: ${scoredTokens.length}`);
            console.log(`   Rejected by funding: ${stats.filteredByFunding}`);
            console.log(`   Rejected by time: ${stats.filteredByTime}`);
            console.log(`   Rejected by trend: ${stats.filteredByTrend}`);
            console.log(`   Rejected by indicators: ${stats.filteredByIndicators}`);
            console.log('═'.repeat(70));

            if (scoredTokens.length === 0) {
                console.log('\n⚠️  No tokens passed filters\n');
                return [];
            }

            // Sort by priority
            const sortedTokens = scoredTokens.sort((a, b) => {
                const aPriority = (Math.abs(a.fundingRate) * config.FUNDING_RATE_WEIGHT * 10000) + 
                                 ((90 - (a.nextFundingMinutes || 480)) * config.TIME_URGENCY_WEIGHT);
                const bPriority = (Math.abs(b.fundingRate) * config.FUNDING_RATE_WEIGHT * 10000) + 
                                 ((90 - (b.nextFundingMinutes || 480)) * config.TIME_URGENCY_WEIGHT);
                return bPriority - aPriority;
            });

            console.log('\n🏆 TOP TOKENS (FUNDING BASED):');
            console.log('═'.repeat(70));
            console.log('   Funding >0 = LONGS PAY SHORTS → Take SHORT position');
            console.log('   Funding <0 = SHORTS PAY LONGS → Take LONG position');
            console.log('═'.repeat(70));
            
            sortedTokens.slice(0, 20).forEach((token, index) => {
                const num = String(index + 1).padStart(2);
                const arrow = token.fundingDirection === 'LONG' ? '📈 LONG' : '📉 SHORT';
                const fundingSign = token.fundingRate > 0 ? '+' : '';
                const timeStr = token.nextFundingMinutes ? ` ⏰${token.nextFundingMinutes}m` : '';
                
                console.log(`   ${num}. ${token.symbol.padEnd(20)} ${arrow.padEnd(10)} Fund:${fundingSign}${token.fundingRate.toFixed(4)}%${timeStr} Score:${token.totalScore.toFixed(1)}`);
            });
            console.log('═'.repeat(70) + '\n');

            return sortedTokens;
            
        } catch (error) {
            console.error('❌ Scan error:', error.message);
            return [];
        }
    }

    async checkIndicators(symbol, direction) {
        try {
            const scores = { rsi: 0, ema: 0, macd: 0, vwap: 0 };
            let bonusScore = 0;
            
            // 1. RSI Check
            if (config.ENABLE_RSI_FILTER) {
                const candles = await this.exchange.getCandles(symbol, '1h', 50);
                const rsi = this.indicators.calculateRSI(candles, config.RSI_PERIOD);
                
                if (direction === 'LONG') {
                    if (rsi < config.RSI_LONG_MIN || rsi > config.RSI_LONG_MAX) {
                        return { passed: false, reason: `RSI ${rsi.toFixed(1)} outside 35-65`, scores, bonusScore };
                    }
                    if (rsi >= 45 && rsi <= 55) {
                        bonusScore += 1;
                    }
                    scores.rsi = 1;
                } else {
                    if (rsi < config.RSI_SHORT_MIN || rsi > config.RSI_SHORT_MAX) {
                        return { passed: false, reason: `RSI ${rsi.toFixed(1)} outside 35-65`, scores, bonusScore };
                    }
                    if (rsi >= 45 && rsi <= 55) {
                        bonusScore += 1;
                    }
                    scores.rsi = 1;
                }
            }
            
            // 2. EMA Check
            if (config.ENABLE_EMA_FILTER) {
                const candles = await this.exchange.getCandles(symbol, '1h', 100);
                const closes = candles.map(c => c.close);
                
                const ema20Values = this.indicators.calculateEMA(closes, config.EMA_PERIOD_FAST);
                const ema50Values = this.indicators.calculateEMA(closes, config.EMA_PERIOD_SLOW);
                
                const ema20 = ema20Values[ema20Values.length - 1];
                const ema50 = ema50Values[ema50Values.length - 1];
                const currentPrice = candles[candles.length - 1].close;
                
                if (direction === 'LONG') {
                    if (currentPrice < ema20) {
                        return { passed: false, reason: 'Price below EMA20 (bearish)', scores, bonusScore };
                    }
                    if (ema20 < ema50) {
                        return { passed: false, reason: 'EMA20<EMA50 (downtrend)', scores, bonusScore };
                    }
                    scores.ema = 1;
                    bonusScore += 1;
                } else {
                    if (currentPrice > ema20) {
                        return { passed: false, reason: 'Price above EMA20 (bullish)', scores, bonusScore };
                    }
                    if (ema20 > ema50) {
                        return { passed: false, reason: 'EMA20>EMA50 (uptrend)', scores, bonusScore };
                    }
                    scores.ema = 1;
                    bonusScore += 1;
                }
            }
            
            // 3. MACD Check
            if (config.ENABLE_MACD_FILTER) {
                const candles = await this.exchange.getCandles(symbol, '1h', 100);
                const macdData = this.calculateMACD(candles);
                
                if (direction === 'LONG') {
                    if (macdData.macd < macdData.signal) {
                        return { passed: false, reason: 'MACD bearish', scores, bonusScore };
                    }
                    scores.macd = 1;
                    bonusScore += 0.5;
                } else {
                    if (macdData.macd > macdData.signal) {
                        return { passed: false, reason: 'MACD bullish', scores, bonusScore };
                    }
                    scores.macd = 1;
                    bonusScore += 0.5;
                }
            }
            
            // 4. VWAP Check
            if (config.ENABLE_VWAP_FILTER) {
                const vwapAligned = await this.indicators.checkVWAPAlignment(symbol, direction);
                
                if (!vwapAligned) {
                    return { passed: false, reason: 'VWAP not aligned', scores, bonusScore };
                }
                scores.vwap = 1;
                bonusScore += 0.5;
            }
            
            return {
                passed: true,
                reason: 'All indicators passed',
                scores: scores,
                bonusScore: bonusScore
            };
            
        } catch (error) {
            return { passed: false, reason: `Indicator error: ${error.message}`, scores: {}, bonusScore: 0 };
        }
    }

    calculateMACD(candles) {
        const closes = candles.map(c => c.close);
        
        const ema12 = this.indicators.calculateEMA(closes, config.MACD_FAST);
        const ema26 = this.indicators.calculateEMA(closes, config.MACD_SLOW);
        
        const macdLine = [];
        for (let i = 0; i < Math.min(ema12.length, ema26.length); i++) {
            macdLine.push(ema12[i] - ema26[i]);
        }
        
        const signalLine = this.indicators.calculateEMA(macdLine, config.MACD_SIGNAL);
        
        return {
            macd: macdLine[macdLine.length - 1],
            signal: signalLine[signalLine.length - 1]
        };
    }

    async analyzeToken(symbol, stats) {
        try {
            // ✅ STEP 1: Get funding rate first
            const fundingRateData = await this.exchange.exchange.fetchFundingRate(symbol);
            
            if (!fundingRateData || fundingRateData.fundingRate === undefined) {
                stats.filteredByFunding++;
                return null;
            }
            
            const fundingRate = fundingRateData.fundingRate; // This is already decimal (e.g., 0.0001 = 0.01%)
            const fundingRatePercent = fundingRate * 100; // Convert to percentage
            
            // ✅ STEP 2: Determine direction based on funding rate
            // Positive funding = Longs pay Shorts → Take SHORT
            // Negative funding = Shorts pay Longs → Take LONG
            const directionResult = this.determineTradeDirection(fundingRate);
            
            if (directionResult.direction === 'NEUTRAL') {
                stats.filteredByFunding++;
                return null;
            }
            
            const fundingDirection = directionResult.direction; // 'LONG' or 'SHORT'
            
            // Filter: Minimum funding rate (absolute value)
            if (Math.abs(fundingRatePercent) < config.MIN_FUNDING_RATE) {
                stats.filteredByFunding++;
                return null;
            }
            
            const nextFundingMinutes = await this.getNextFundingTime(symbol, fundingRateData);
            
            // Filter: Time
            if (config.ENABLE_FUNDING_TIME_FILTER) {
                if (!nextFundingMinutes || nextFundingMinutes > config.MAX_FUNDING_TIME_MINUTES) {
                    stats.filteredByTime++;
                    return null;
                }
            }
            
            // Filter: Trend
            const trendAnalysis = await this.indicators.getMultiTimeframeTrend(symbol);
            
            if (trendAnalysis.matchingTrends < config.MIN_TREND_MATCH) {
                stats.filteredByTrend++;
                return null;
            }
            
            if (trendAnalysis.dominantTrend !== fundingDirection) {
                stats.filteredByTrend++;
                return null;
            }
            
            // Filter: Indicators
            const indicatorCheck = await this.checkIndicators(symbol, fundingDirection);
            
            if (!indicatorCheck.passed) {
                stats.filteredByIndicators++;
                return null;
            }
            
            // Calculate score
            let score = 1;
            const absFunding = Math.abs(fundingRatePercent);
            
            // Funding rate score (higher rate = higher score)
            if (absFunding >= config.HIGH_FUNDING_THRESHOLD) {
                score += 5;
            } else if (absFunding >= config.MEDIUM_FUNDING_THRESHOLD) {
                score += 3;
            } else if (absFunding >= config.LOW_FUNDING_THRESHOLD) {
                score += 2;
            }
            
            // Time score (sooner = higher score)
            if (nextFundingMinutes <= 30) {
                score += 3;
            } else if (nextFundingMinutes <= 60) {
                score += 2;
            } else if (nextFundingMinutes <= 90) {
                score += 1;
            }
            
            // Trend score
            score += trendAnalysis.matchingTrends;
            
            // Indicator bonus
            score += indicatorCheck.bonusScore;
            
            return {
                symbol: symbol,
                fundingRate: fundingRatePercent,
                fundingRateDisplay: `${absFunding.toFixed(4)}%`,
                fundingDirection: fundingDirection,
                nextFundingMinutes: nextFundingMinutes,
                totalScore: score,
                trendAnalysis: trendAnalysis,
                indicatorScores: indicatorCheck.scores,
                timestamp: Date.now()
            };
            
        } catch (error) {
            return null;
        }
    }

    async getNextFundingTime(symbol, fundingRateData = null) {
        try {
            if (!fundingRateData) {
                fundingRateData = await this.exchange.exchange.fetchFundingRate(symbol);
            }
            
            if (fundingRateData.fundingTimestamp) {
                const now = Date.now();
                const fundingTime = fundingRateData.fundingTimestamp;
                const minutesUntilFunding = Math.floor((fundingTime - now) / (1000 * 60));
                
                return minutesUntilFunding > 0 ? minutesUntilFunding : null;
            }
            
            return null;
            
        } catch (error) {
            return null;
        }
    }

    // Filter already done by funding logic
    async filterByBTCTrend(scoredTokens) {
        console.log(`\n🎯 SELECTING TOP ${config.NUMBER_OF_TOKENS} COINS`);
        console.log('═'.repeat(70));
        
        if (scoredTokens.length === 0) {
            console.log(`   ⚠️  No tokens available\n`);
            return [];
        }
        
        // Separate LONG and SHORT
        const longTokens = scoredTokens.filter(t => t.fundingDirection === 'LONG');
        const shortTokens = scoredTokens.filter(t => t.fundingDirection === 'SHORT');
        
        console.log(`   📈 LONG opportunities: ${longTokens.length} (Negative funding - Shorts pay)`);
        console.log(`   📉 SHORT opportunities: ${shortTokens.length} (Positive funding - Longs pay)`);
        
        // Combine and take top N
        const topTokens = scoredTokens
            .map(token => {
                const fundingScore = Math.abs(token.fundingRate) * config.FUNDING_RATE_WEIGHT * 10000;
                const timeScore = (90 - (token.nextFundingMinutes || 480)) * config.TIME_URGENCY_WEIGHT;
                const priorityScore = fundingScore + timeScore;
                
                return { ...token, priorityScore };
            })
            .sort((a, b) => b.priorityScore - a.priorityScore)
            .slice(0, config.NUMBER_OF_TOKENS);
        
        console.log(`\n✅ SELECTED ${topTokens.length} TOKENS:`);
        console.log('═'.repeat(70));
        
        topTokens.forEach((token, index) => {
            const num = String(index + 1).padStart(2);
            const arrow = token.fundingDirection === 'LONG' ? '📈 LONG' : '📉 SHORT';
            const fundingSign = token.fundingRate > 0 ? '+' : '';
            const timeStr = `⏰${token.nextFundingMinutes}m`;
            const explanation = token.fundingDirection === 'LONG' 
                ? '(Shorts pay Longs)'
                : '(Longs pay Shorts)';
            
            console.log(`   ${num}. ${token.symbol.padEnd(20)} ${arrow.padEnd(10)} Fund:${fundingSign}${token.fundingRate.toFixed(4)}% ${timeStr} ${explanation}`);
        });
        console.log('═'.repeat(70) + '\n');
        
        return topTokens;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = FundingScanner;