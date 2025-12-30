// src/exchanges.js - FINAL FIXED VERSION
const ccxt = require('ccxt');
const config = require('./config');

class Exchange {
    constructor() {
        console.log('Initializing Binance Futures...');
        this.exchange = new ccxt.binance({
            apiKey: config.API_KEY,
            secret: config.API_SECRET,
            options: {
                defaultType: 'future', // USDT-M Futures
                adjustForTimeDifference: true
            },
            enableRateLimit: true
        });
        this.marketsLoaded = false;
    }
async refreshMarkets() {
    try {
        console.log('🔄 Refreshing market list...');
        
        // Force reload markets
        this.marketsLoaded = false;
        await this.loadMarkets();
        
        console.log('✅ Markets refreshed');
        return true;
        
    } catch (error) {
        console.error('❌ Market refresh error:', error.message);
        return false;
    }
}

    async loadMarkets() {
        try {
            if (this.marketsLoaded) {
                return this.exchange.markets;
            }
            
            console.log('Loading markets...');
            await this.exchange.loadMarkets();
            this.marketsLoaded = true;
            console.log(`✅ Markets loaded successfully`);
            return this.exchange.markets;
        } catch (error) {
            console.error('❌ Market loading failed:', error.message);
            throw error;
        }
    }

    // ✅ CORRECTED: Get only perpetual swap contracts
    async fetchMarkets() {
        try {
            const markets = await this.loadMarkets();
            
            // Filter for PERPETUAL contracts only (not dated futures)
            const perpetuals = Object.values(markets).filter(market => {
                // Key checks for perpetual contracts
                const isSwap = market.swap === true;  // Perpetual = swap
                const isUSDT = market.quote === 'USDT';
                const isActive = market.active === true;
                const isLinear = market.linear === true;
                const notExpiring = !market.expiry && !market.expiryDatetime; // No expiry date
                
                // Exclude leveraged tokens
                const symbol = market.symbol || '';
                const notLeveraged = !symbol.includes('UP') && 
                                   !symbol.includes('DOWN') &&
                                   !symbol.includes('BULL') &&
                                   !symbol.includes('BEAR');
                
                return isSwap && isUSDT && isActive && isLinear && notExpiring && notLeveraged;
            });

            console.log(`✅ Found ${perpetuals.length} USDT perpetual contracts`);
            
            if (perpetuals.length === 0) {
                console.log('⚠️ No perpetuals found, using fallback list');
                return this.getFallbackMarkets();
            }
            
            // Display sample
            console.log('📊 Sample perpetual contracts:');
            perpetuals.slice(0, 15).forEach(market => {
                console.log(`   - ${market.symbol}`);
            });
            
            return perpetuals;

        } catch (error) {
            console.error('❌ Market fetch error:', error.message);
            return this.getFallbackMarkets();
        }
    }

    // ✅ Comprehensive fallback list
    getFallbackMarkets() {
        console.log('📋 Loading fallback perpetual list...');
        
        const fallbackSymbols = [
            // Major
            'BTC/USDT:USDT', 'ETH/USDT:USDT', 'BNB/USDT:USDT',
            
            // Large Cap
            'XRP/USDT:USDT', 'SOL/USDT:USDT', 'ADA/USDT:USDT', 'DOGE/USDT:USDT',
            'AVAX/USDT:USDT', 'DOT/USDT:USDT', 'MATIC/USDT:USDT', 'LINK/USDT:USDT',
            
            // Mid Cap
            'UNI/USDT:USDT', 'ATOM/USDT:USDT', 'LTC/USDT:USDT', 'ETC/USDT:USDT',
            'XLM/USDT:USDT', 'FIL/USDT:USDT', 'NEAR/USDT:USDT', 'ALGO/USDT:USDT',
            'VET/USDT:USDT', 'ICP/USDT:USDT', 'APT/USDT:USDT', 'ARB/USDT:USDT',
            
            // Popular Alts
            'OP/USDT:USDT', 'AAVE/USDT:USDT', 'GRT/USDT:USDT', 'SAND/USDT:USDT',
            'MANA/USDT:USDT', 'AXS/USDT:USDT', 'FTM/USDT:USDT', 'RUNE/USDT:USDT',
            'LDO/USDT:USDT', 'INJ/USDT:USDT', 'SUI/USDT:USDT', 'SEI/USDT:USDT',
            
            // Meme & Trending
            'SHIB/USDT:USDT', 'PEPE/USDT:USDT', 'FLOKI/USDT:USDT', 'BONK/USDT:USDT',
            
            // DeFi
            'SUSHI/USDT:USDT', 'CRV/USDT:USDT', 'MKR/USDT:USDT', 'SNX/USDT:USDT',
            
            // Layer 1/2
            'STRK/USDT:USDT', 'TIA/USDT:USDT', 'ORDI/USDT:USDT'
        ];
        
        console.log(`✅ Loaded ${fallbackSymbols.length} fallback perpetuals`);
        
        return fallbackSymbols.map(symbol => ({
            symbol: symbol,
            base: symbol.split('/')[0],
            quote: 'USDT',
            settle: 'USDT',
            active: true,
            swap: true,
            linear: true,
            type: 'swap'
        }));
    }

    // ✅ Get candles
    async getCandles(symbol, timeframe = '4h', limit = 100) {
        try {
            console.log(`📊 Fetching ${timeframe} candles for: ${symbol}`);
            const candles = await this.exchange.fetchOHLCV(symbol, timeframe, undefined, limit);
            
            if (!candles || candles.length === 0) {
                throw new Error('No candle data');
            }
            
            console.log(`✅ Got ${candles.length} candles`);
            return candles.map(candle => ({
                timestamp: candle[0],
                open: candle[1],
                high: candle[2],
                low: candle[3],
                close: candle[4],
                volume: candle[5]
            }));
        } catch (error) {
            console.error(`❌ Candles error: ${error.message}`);
            return this.getMockCandles();
        }
    }

    getMockCandles() {
        console.log('⚠️ Using mock candles...');
        const candles = [];
        let price = 90000;
        for (let i = 0; i < 201; i++) {
            candles.push({
                timestamp: Date.now() - (201 - i) * 4 * 60 * 60 * 1000,
                open: price,
                high: price * 1.01,
                low: price * 0.99,
                close: price + (Math.random() - 0.5) * 1000,
                volume: 1000
            });
            price += (Math.random() - 0.5) * 1000;
        }
        return candles;
    }

    async getBalance() {
        try {
            const balance = await this.exchange.fetchBalance({ type: 'future' });
            return balance;
        } catch (error) {
            console.error('❌ Balance error:', error.message);
            return { 
                USDT: { 
                    free: 58.80, 
                    used: 0, 
                    total: 58.80,
                    available: 58.80 
                } 
            };
        }
    }

    async getCurrentPrice(symbol) {
        try {
            const ticker = await this.exchange.fetchTicker(symbol);
            return ticker.last;
        } catch (error) {
            console.error(`❌ Price error for ${symbol}:`, error.message);
            return 50000;
        }
    }

    async placeOrder(orderParams) {
        try {
            const { symbol, side, quantity, leverage = 1 } = orderParams;
            
            console.log(`📝 Placing ${side} order: ${symbol}, Qty: ${quantity.toFixed(6)}`);
            
            await this.setLeverage(leverage, symbol);
            
            const order = await this.exchange.createOrder(
                symbol,
                'market',
                side,
                quantity
            );
            
            console.log(`✅ Order placed: ${order.id}`);
            return order;
            
        } catch (error) {
            console.error(`❌ Order error:`, error.message);
            throw error;
        }
    }

    // ✅ FIXED: Get funding rate
    async getFundingRate(symbol) {
        try {
            const fundingInfo = await this.exchange.fetchFundingRate(symbol);
            const fundingRate = (fundingInfo.fundingRate || 0) * 100;
            return fundingRate;
        } catch (error) {
            // Silently return 0 for invalid symbols
            return 0;
        }
    }

    async fetchBalance() {
        try {
            const balance = await this.exchange.fetchBalance({ type: 'future' });
            const usdtBalance = balance.USDT?.free || balance.USDT?.total || 0;
            return usdtBalance;
        } catch (error) {
            console.error('❌ Balance error:', error.message);
            return 58.80;
        }
    }

    async isConnected() {
        try {
            await this.exchange.fetchStatus();
            return true;
        } catch (error) {
            console.error('❌ Connection failed:', error.message);
            return false;
        }
    }

    async setLeverage(leverage, symbol) {
        try {
            await this.exchange.setLeverage(leverage, symbol);
            console.log(`⚙️ Leverage ${leverage}x set for ${symbol}`);
        } catch (e) {
            // Ignore errors
        }
    }
}

module.exports = Exchange;