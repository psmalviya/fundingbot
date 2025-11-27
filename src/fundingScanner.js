// src/fundingScanner.js - ENHANCED WITH SCORING & FUNDING TIME PRIORITY
const config = require('./config');

class FundingScanner {
    constructor() {
        this.exchange = new (require('./exchanges'))();
        this.indicators = new (require('./indicators'))();
    }

    // ✅ Get top N tokens by 24h volume
    async getTop50Tokens() {
        try {
            console.log('🔍 Fetching top 50 perpetual futures by volume...');
            const markets = await this.exchange.fetchMarkets();
            
            // Fetch tickers for volume data
            const tickers = await this.exchange.exchange.fetchTickers();
            
            // Add volume to markets and sort
            const marketsWithVolume = markets
                .map(market => ({
                    symbol: market.symbol,
                    volume24h: tickers[market.symbol]?.quoteVolume || 0
                }))
                .filter(m => m.volume24h > 0)
                .sort((a, b) => b.volume24h - a.volume24h)
                .slice(0, config.SCAN_TOP_N_TOKENS);
            
            console.log(`✅ Found top ${marketsWithVolume.length} tokens by volume\n`);
            
            if (config.VERBOSE_LOGGING) {
                console.log('📊 Top 10 by volume:');
                marketsWithVolume.slice(0, 10).forEach((m, i) => {
                    console.log(`   ${i+1}. ${m.symbol.padEnd(20)} $${(m.volume24h/1000000).toFixed(2)}M`);
                });
                console.log();
            }
            
            return marketsWithVolume.map(m => m.symbol);
            
        } catch (error) {
            console.error('❌ Error fetching top tokens:', error.message);
            return this.getFallbackTop50();
        }
    }

    getFallbackTop50() {
        return [
            'BTC/USDT:USDT', 'ETH/USDT:USDT', 'BNB/USDT:USDT', 'SOL/USDT:USDT',
            'XRP/USDT:USDT', 'ADA/USDT:USDT', 'DOGE/USDT:USDT', 'AVAX/USDT:USDT',
            'DOT/USDT:USDT', 'MATIC/USDT:USDT', 'LINK/USDT:USDT', 'UNI/USDT:USDT',
            'ATOM/USDT:USDT', 'LTC/USDT:USDT', 'ETC/USDT:USDT', 'XLM/USDT:USDT',
            'FIL/USDT:USDT', 'NEAR/USDT:USDT', 'ALGO/USDT:USDT', 'VET/USDT:USDT',
            'ICP/USDT:USDT', 'APT/USDT:USDT', 'ARB/USDT:USDT', 'OP/USDT:USDT',
            'AAVE/USDT:USDT', 'GRT/USDT:USDT', 'SAND/USDT:USDT', 'MANA/USDT:USDT',
            'AXS/USDT:USDT', 'FTM/USDT:USDT', 'RUNE/USDT:USDT', 'LDO/USDT:USDT',
            'INJ/USDT:USDT', 'SUI/USDT:USDT', 'SEI/USDT:USDT', 'SHIB/USDT:USDT',
            'PEPE/USDT:USDT', 'FLOKI/USDT:USDT', 'BONK/USDT:USDT', 'SUSHI/USDT:USDT',
            'CRV/USDT:USDT', 'MKR/USDT:USDT', 'SNX/USDT:USDT', 'STRK/USDT:USDT',
            'TIA/USDT:USDT', 'ORDI/USDT:USDT', 'WLD/USDT:USDT', 'RNDR/USDT:USDT',
            'IMX/USDT:USDT', 'STX/USDT:USDT'
        ];
    }

    // ✅ MAIN: Enhanced funding scan with scoring
    async getEnhancedLeaderboard() {
        try {
            console.log('\n' + '═'.repeat(70));
            console.log('🚀 STARTING ENHANCED MULTI-FACTOR SCAN');
            console.log('═'.repeat(70));
            
            const topTokens = await this.getTop50Tokens();
            
            if (topTokens.length === 0) {
                console.log('❌ No tokens available for scanning');
                return [];
            }
            
            console.log(`\n📊 Scanning ${topTokens.length} tokens with advanced filters...`);
            console.log('⏳ This will take 2-4 minutes...\n');
            
            const scoredTokens = [];
            let processedCount = 0;
            
            // Process in batches for efficiency
            const batchSize = 10;
            
            for (let i = 0; i < topTokens.length; i += batchSize) {
                const batch = topTokens.slice(i, i + batchSize);
                
                const batchPromises = batch.map(symbol => this.analyzeToken(symbol));
                const batchResults = await Promise.allSettled(batchPromises);
                
                for (const result of batchResults) {
                    processedCount++;
                    
                    if (result.status === 'fulfilled' && result.value) {
                        scoredTokens.push(result.value);
                        
                        const token = result.value;
                        console.log(`   ✅ ${token.symbol.padEnd(20)} Score: ${token.totalScore.toFixed(2)}/6 | Funding: ${token.fundingRate.toFixed(4)}%`);
                    }
                }
                
                if (processedCount % 25 === 0 || processedCount === topTokens.length) {
                    console.log(`\n   📊 Progress: ${processedCount}/${topTokens.length}\n`);
                }
                
                await this.delay(200);
            }

            console.log('\n' + '═'.repeat(70));
            console.log(`✅ SCAN COMPLETE`);
            console.log(`   Tokens Analyzed: ${processedCount}`);
            console.log(`   Tokens Passed Filters: ${scoredTokens.length}`);
            console.log('═'.repeat(70));

            if (scoredTokens.length === 0) {
                console.log('\n⚠️  No tokens passed all filters');
                console.log('💡 Try adjusting MIN_SCORE or filter thresholds\n');
                return [];
            }

            // Sort by score (highest first)
            const sortedTokens = scoredTokens.sort((a, b) => b.totalScore - a.totalScore);

            // Display top results
            console.log('\n🏆 TOP SCORED TOKENS:');
            console.log('═'.repeat(70));
            sortedTokens.slice(0, 15).forEach((token, index) => {
                const num = String(index + 1).padStart(2);
                const scoreStr = token.totalScore.toFixed(2);
                const fundingStr = token.fundingRate.toFixed(4);
                const side = token.fundingRate > 0 ? '📈 LONG' : '📉 SHORT';
                const fundingTime = token.nextFundingMinutes;
                const timeStr = fundingTime ? ` ⏰ ${fundingTime}min` : '';
                
                console.log(`   ${num}. ${token.symbol.padEnd(20)} Score: ${scoreStr}/6 | ${fundingStr}% ${side}${timeStr}`);
                console.log(`       Trend: ${token.trendScore.toFixed(1)} | OI: ${token.oiScore.toFixed(1)} | ATR: ${token.atrScore.toFixed(1)} | Spread: ${token.spreadScore.toFixed(1)}`);
            });
            console.log('═'.repeat(70) + '\n');

            return sortedTokens;
            
        } catch (error) {
            console.error('❌ Enhanced scan error:', error.message);
            return [];
        }
    }

    // ✅ Analyze single token with comprehensive scoring
    async analyzeToken(symbol) {
        try {
            // Step 1: Get funding rate and direction
            const fundingRate = await this.exchange.getFundingRate(symbol);
            
            if (Math.abs(fundingRate) < config.MIN_FUNDING_RATE) {
                return null; // Skip low funding
            }
            
            const fundingDirection = fundingRate > 0 ? 'LONG' : 'SHORT';
            
            // Step 2: Get next funding time
            const nextFundingMinutes = await this.getNextFundingTime(symbol);
            
            // Step 3: Multi-timeframe trend analysis
            const trendAnalysis = await this.indicators.getMultiTimeframeTrend(symbol);
            
            if (trendAnalysis.matchingTrends < config.MIN_TREND_MATCH) {
                return null; // Need at least 2/3 TFs matching
            }
            
            // Check if trend matches funding direction
            if (trendAnalysis.dominantTrend !== fundingDirection) {
                return null; // Trend and funding must align
            }
            
            // Step 4: OI direction check
            const oiAnalysis = await this.indicators.getOIDirection(symbol);
            
            if (oiAnalysis.direction === 'OPPOSITE') {
                return null; // OI opposite to trend = bad signal
            }
            
            // Step 5: ATR filter
            const atrPercent = await this.indicators.getATRPercent(symbol);
            
            if (config.ENABLE_ATR_FILTER) {
                if (atrPercent < config.MIN_ATR_PERCENT || atrPercent > config.MAX_ATR_PERCENT) {
                    return null;
                }
            }
            
            // Step 6: Volume surge check
            const volumeSurge = await this.indicators.checkVolumeSurge(symbol);
            
            // Step 7: Spread check
            const spreadPercent = await this.indicators.getSpreadPercent(symbol);
            
            if (config.ENABLE_SPREAD_FILTER && spreadPercent > config.MAX_SPREAD_PERCENT) {
                return null;
            }
            
            // Step 8: VWAP alignment
            const vwapAligned = await this.indicators.checkVWAPAlignment(symbol, fundingDirection);
            
            // Step 9: Liquidation zones
            const nearLiquidation = await this.indicators.checkLiquidationProximity(symbol);
            
            if (config.ENABLE_LIQUIDATION_FILTER && nearLiquidation) {
                return null; // Too close to large liquidation zone
            }
            
            // ✅ CALCULATE SCORE
            let score = 0;
            let scoreBreakdown = {};
            
            // 1. Funding consistency (check if funding stable across recent periods)
            const fundingConsistency = await this.checkFundingConsistency(symbol);
            scoreBreakdown.fundingConsistency = fundingConsistency ? 1 : 0;
            score += scoreBreakdown.fundingConsistency;
            
            // 2. Trend confirmation (based on matching TFs)
            scoreBreakdown.trendConfirmation = trendAnalysis.matchingTrends / 3;
            score += scoreBreakdown.trendConfirmation;
            
            // 3. OI direction
            scoreBreakdown.oiDirection = oiAnalysis.strength;
            score += scoreBreakdown.oiDirection;
            
            // 4. ATR quality (optimal range)
            const atrScore = this.calculateATRScore(atrPercent);
            scoreBreakdown.atrQuality = atrScore;
            score += atrScore;
            
            // 5. Spread quality
            const spreadScore = spreadPercent < 0.05 ? 1 : (spreadPercent < 0.1 ? 0.5 : 0);
            scoreBreakdown.spreadQuality = spreadScore;
            score += spreadScore;
            
            // 6. Volume surge
            scoreBreakdown.volumeSurge = volumeSurge ? 1 : 0;
            score += scoreBreakdown.volumeSurge;
            
            // ✅ FUNDING TIME BONUS
            if (config.ENABLE_FUNDING_TIME_PRIORITY && nextFundingMinutes) {
                if (nextFundingMinutes <= config.FUNDING_TIME_BONUS_MINUTES) {
                    score += config.FUNDING_TIME_BONUS_POINTS;
                    scoreBreakdown.fundingTimeBonus = config.FUNDING_TIME_BONUS_POINTS;
                }
            }
            
            // Filter by minimum score
            if (score < config.MIN_SCORE) {
                return null;
            }
            
            return {
                symbol: symbol,
                fundingRate: fundingRate,
                fundingDirection: fundingDirection,
                nextFundingMinutes: nextFundingMinutes,
                totalScore: score,
                trendScore: scoreBreakdown.trendConfirmation,
                oiScore: scoreBreakdown.oiDirection,
                atrScore: scoreBreakdown.atrQuality,
                spreadScore: scoreBreakdown.spreadQuality,
                volumeScore: scoreBreakdown.volumeSurge,
                fundingScore: scoreBreakdown.fundingConsistency,
                fundingTimeBonus: scoreBreakdown.fundingTimeBonus || 0,
                scoreBreakdown: scoreBreakdown,
                trendAnalysis: trendAnalysis,
                oiAnalysis: oiAnalysis,
                atrPercent: atrPercent,
                spreadPercent: spreadPercent,
                vwapAligned: vwapAligned,
                timestamp: Date.now()
            };
            
        } catch (error) {
            return null;
        }
    }

    // ✅ Get next funding time (in minutes)
    async getNextFundingTime(symbol) {
        try {
            const fundingInfo = await this.exchange.exchange.fetchFundingRate(symbol);
            
            if (fundingInfo.fundingTimestamp) {
                const now = Date.now();
                const fundingTime = fundingInfo.fundingTimestamp;
                const minutesUntilFunding = Math.floor((fundingTime - now) / (1000 * 60));
                
                return minutesUntilFunding > 0 ? minutesUntilFunding : null;
            }
            
            return null;
            
        } catch (error) {
            return null;
        }
    }

    // ✅ Check funding consistency (last 3 funding periods)
    async checkFundingConsistency(symbol) {
        try {
            const fundingHistory = await this.exchange.exchange.fetchFundingRateHistory(symbol, undefined, undefined, 3);
            
            if (!fundingHistory || fundingHistory.length < 2) {
                return false;
            }
            
            // Check if all recent funding rates have same sign
            const rates = fundingHistory.map(h => h.fundingRate);
            const allPositive = rates.every(r => r > 0);
            const allNegative = rates.every(r => r < 0);
            
            return allPositive || allNegative;
            
        } catch (error) {
            return false;
        }
    }

    // ✅ Calculate ATR score (optimal range gets higher score)
    calculateATRScore(atrPercent) {
        if (atrPercent < config.MIN_ATR_PERCENT || atrPercent > config.MAX_ATR_PERCENT) {
            return 0;
        }
        
        // Optimal ATR around 1.5%
        const optimal = 1.5;
        const distance = Math.abs(atrPercent - optimal);
        
        if (distance < 0.3) return 1;      // Very good
        if (distance < 0.5) return 0.8;    // Good
        if (distance < 0.7) return 0.6;    // Acceptable
        return 0.4;                         // Marginal
    }

    // ✅ Filter tokens by BTC trend direction
    async filterByBTCTrend(scoredTokens, btcTrend) {
        console.log(`\n🎯 FILTERING FOR ${btcTrend} TREND`);
        console.log('═'.repeat(70));
        
        if (btcTrend === 'NEUTRAL') {
            console.log('⚠️  BTC trend is NEUTRAL - No positions will be opened\n');
            return [];
        }
        
        // Filter tokens matching BTC trend
        const matchingTokens = scoredTokens.filter(token => 
            token.fundingDirection === btcTrend
        );
        
        // Sort by score and take top N
        const topTokens = matchingTokens
            .sort((a, b) => {
                // Prioritize by funding time, then score
                if (config.ENABLE_FUNDING_TIME_PRIORITY) {
                    const aTime = a.nextFundingMinutes || 999;
                    const bTime = b.nextFundingMinutes || 999;
                    
                    if (aTime !== bTime) {
                        return aTime - bTime; // Nearest funding first
                    }
                }
                
                return b.totalScore - a.totalScore; // Then by score
            })
            .slice(0, config.NUMBER_OF_TOKENS);
        
        console.log(`✅ Selected ${topTokens.length} tokens for ${btcTrend}:`);
        console.log('═'.repeat(70));
        
        topTokens.forEach((token, index) => {
            const num = String(index + 1).padStart(2);
            const timeStr = token.nextFundingMinutes ? ` (⏰ ${token.nextFundingMinutes}min)` : '';
            console.log(`   ${num}. ${token.symbol.padEnd(20)} Score: ${token.totalScore.toFixed(2)}/6${timeStr}`);
            console.log(`       Funding: ${token.fundingRate.toFixed(4)}% | Trend: ${token.trendScore.toFixed(1)} | OI: ${token.oiScore.toFixed(1)}`);
        });
        console.log('═'.repeat(70) + '\n');
        
        return topTokens;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = FundingScanner;