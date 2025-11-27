// src/tradeExecutor.js - ENHANCED WITH EXIT CONDITION MONITORING
const config = require('./config');

class TradeExecutor {
    constructor() {
        this.exchange = new (require('./exchanges'))();
        this.indicators = new (require('./indicators'))();
        this.activePositions = new Map();
    }

    async getFutureBalance() {
        try {
            const balance = await this.exchange.getBalance();
            const availableBalance = balance.USDT?.available || balance.USDT?.free || 1000;
            console.log(`💰 Available balance: $${availableBalance.toFixed(2)}`);
            return availableBalance;
        } catch (error) {
            console.error('❌ Balance error:', error.message);
            return 1000;
        }
    }

    async calculatePositionSize() {
        try {
            const totalBalance = await this.getFutureBalance();
            const reservedAmount = config.RESERVED_AMOUNT;
            const numberOfTokens = config.NUMBER_OF_TOKENS;
            const leverage = config.LEVERAGE;

            const availableBalance = Math.max(0, totalBalance - reservedAmount);
            
            if (availableBalance <= 10) {
                return {
                    totalBalance,
                    availableBalance: 10,
                    perTokenAmount: 2,
                    perTokenWithLeverage: 2 * leverage
                };
            }

            const perTokenAmount = availableBalance / numberOfTokens;
            const perTokenWithLeverage = perTokenAmount * leverage;

            return {
                totalBalance,
                availableBalance,
                perTokenAmount,
                perTokenWithLeverage
            };
            
        } catch (error) {
            return {
                totalBalance: 1000,
                availableBalance: 900,
                perTokenAmount: 180,
                perTokenWithLeverage: 540
            };
        }
    }

    // ✅ Execute trade with token metadata
    async executeTrade(symbol, direction, fundingRate, tokenData = null) {
        try {
            console.log(`\n${'═'.repeat(70)}`);
            console.log(`🎯 OPENING ${direction} POSITION`);
            console.log(`${'═'.repeat(70)}`);

            const positionSize = await this.calculatePositionSize();
            const positionValue = positionSize.perTokenWithLeverage;

            if (positionValue < 10) {
                console.log('⚠️  Position too small, skipping\n');
                return false;
            }

            const currentPrice = await this.exchange.getCurrentPrice(symbol);
            const quantity = positionValue / currentPrice;

            console.log(`   Symbol: ${symbol}`);
            console.log(`   Direction: ${direction}`);
            console.log(`   Entry Price: $${currentPrice.toFixed(4)}`);
            console.log(`   Quantity: ${quantity.toFixed(6)}`);
            console.log(`   Funding: ${fundingRate.toFixed(4)}%`);

            if (tokenData && tokenData.nextFundingMinutes) {
                console.log(`   ⏰ Next Funding: ${tokenData.nextFundingMinutes} minutes`);
            }

            const stopLoss = this.calculateStopLoss(currentPrice, direction);
            console.log(`   🛡️  Stop Loss: $${stopLoss.toFixed(4)}`);

            const side = direction === 'BUY' ? 'buy' : 'sell';
            
            const order = await this.exchange.placeOrder({
                symbol: symbol,
                side: side,
                quantity: quantity,
                leverage: config.LEVERAGE
            });

            // ✅ Store position with metadata
            this.activePositions.set(symbol, {
                symbol: symbol,
                direction: direction,
                quantity: quantity,
                entryPrice: currentPrice,
                fundingRate: fundingRate,
                positionValue: positionValue, stopLoss: stopLoss,
                takeProfit: null,
                openTime: Date.now(),
                orderId: order.id,
                tokenData: tokenData, // Store full token analysis
                lastExitCheck: Date.now()
            });

            console.log(`   ✅ Position opened successfully!`);
            console.log(`${'═'.repeat(70)}\n`);
            return true;

        } catch (error) {
            console.error(`\n❌ Trade execution failed for ${symbol}:`, error.message);
            return false;
        }
    }

    calculateStopLoss(entryPrice, direction) {
        const stopLossPercent = config.STOP_LOSS_PERCENT / 100;
        
        if (direction === 'BUY') {
            return entryPrice * (1 - stopLossPercent);
        } else {
            return entryPrice * (1 + stopLossPercent);
        }
    }

    // ✅ ENHANCED: Monitor positions with exit conditions
    async monitorPositions() {
        try {
            if (this.activePositions.size === 0) {
                return;
            }

            console.log(`\n👀 MONITORING ${this.activePositions.size} POSITIONS:`);
            console.log('─'.repeat(70));

            for (let [symbol, position] of this.activePositions) {
                const currentPrice = await this.exchange.getCurrentPrice(symbol);
                const pnl = this.calculatePnL(position, currentPrice);
                const pnlPercent = (pnl / position.positionValue) * 100;
                
                console.log(`\n   ${symbol}:`);
                console.log(`      Entry: $${position.entryPrice.toFixed(4)} | Current: $${currentPrice.toFixed(4)}`);
                console.log(`      PnL: ${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)} (${pnlPercent >= 0 ? '+' : ''}${pnlPercent.toFixed(2)}%)`);
                
                // Check Stop Loss
                if (this.checkStopLoss(currentPrice, position)) {
                    console.log(`      🛑 STOP LOSS HIT!`);
                    await this.closePosition(symbol, 'STOP_LOSS');
                    continue;
                }
                
                // ✅ Check exit conditions (every 5 minutes)
                const timeSinceLastCheck = Date.now() - position.lastExitCheck;
                if (timeSinceLastCheck > 300000) { // 5 minutes
                    const exitReasons = await this.indicators.checkExitConditions(position, symbol);
                    
                    if (exitReasons.length > 0) {
                        console.log(`      🚪 EXIT CONDITIONS MET:`);
                        exitReasons.forEach(reason => console.log(`         - ${reason}`));
                        await this.closePosition(symbol, exitReasons.join(', '));
                        continue;
                    }
                    
                    position.lastExitCheck = Date.now();
                }
            }
            
            console.log('─'.repeat(70) + '\n');
            
        } catch (error) {
            console.error('❌ Position monitoring error:', error.message);
        }
    }

    checkStopLoss(currentPrice, position) {
        if (position.direction === 'BUY') {
            return currentPrice <= position.stopLoss;
        } else {
            return currentPrice >= position.stopLoss;
        }
    }

    async closePosition(symbol, reason = 'MANUAL') {
        try {
            const position = this.activePositions.get(symbol);
            
            if (!position) {
                console.log(`⚠️  Position not found: ${symbol}`);
                return false;
            }

            console.log(`\n${'═'.repeat(70)}`);
            console.log(`🔴 CLOSING POSITION: ${symbol}`);
            console.log(`${'═'.repeat(70)}`);
            console.log(`   Reason: ${reason}`);

            const currentPrice = await this.exchange.getCurrentPrice(symbol);
            const closeSide = position.direction === 'BUY' ? 'sell' : 'buy';

            await this.exchange.placeOrder({
                symbol: symbol,
                side: closeSide,
                quantity: position.quantity,
                leverage: config.LEVERAGE
            });

            const pnl = this.calculatePnL(position, currentPrice);
            const pnlPercent = (pnl / position.positionValue) * 100;
            const holdTime = Math.floor((Date.now() - position.openTime) / 60000);
            
            console.log(`   Entry: $${position.entryPrice.toFixed(4)}`);
            console.log(`   Exit: $${currentPrice.toFixed(4)}`);
            console.log(`   PnL: ${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)} (${pnlPercent >= 0 ? '+' : ''}${pnlPercent.toFixed(2)}%)`);
            console.log(`   Hold Time: ${holdTime} minutes`);

            this.activePositions.delete(symbol);
            
            console.log(`   ✅ Position closed`);
            console.log(`${'═'.repeat(70)}\n`);
            return true;

        } catch (error) {
            console.error(`❌ Close error for ${symbol}:`, error.message);
            return false;
        }
    }

    calculatePnL(position, currentPrice) {
        const priceDiff = position.direction === 'BUY' 
            ? currentPrice - position.entryPrice
            : position.entryPrice - currentPrice;
        
        return (priceDiff / position.entryPrice) * position.positionValue;
    }

    async closeAllPositions(reason = 'CLOSE_ALL') {
        console.log(`\n${'═'.repeat(70)}`);
        console.log(`🔴 CLOSING ALL POSITIONS - ${reason}`);
        console.log(`${'═'.repeat(70)}\n`);
        
        if (this.activePositions.size === 0) {
            console.log('   No active positions\n');
            return;
        }

        for (let [symbol] of this.activePositions) {
            await this.closePosition(symbol, reason);
            await this.delay(500);
        }
        
        console.log('✅ All positions closed\n');
    }

    getActivePositions() {
        return Array.from(this.activePositions.entries());
    }

    printActivePositions() {
        const positions = this.getActivePositions();
        
        if (positions.length === 0) {
            console.log('\n📋 No active positions\n');
            return;
        }

        console.log(`\n${'═'.repeat(70)}`);
        console.log(`📋 ACTIVE POSITIONS (${positions.length})`);
        console.log(`${'═'.repeat(70)}`);
        
        positions.forEach(([symbol, position], index) => {
            const arrow = position.direction === 'BUY' ? '📈' : '📉';
            const age = Math.floor((Date.now() - position.openTime) / 60000);
            
            console.log(`\n   ${index + 1}. ${symbol} ${arrow}`);
            console.log(`      Direction: ${position.direction}`);
            console.log(`      Entry: $${position.entryPrice.toFixed(4)}`);
            console.log(`      Funding: ${position.fundingRate.toFixed(4)}%`);
            
            if (position.tokenData) {
                console.log(`      Score: ${position.tokenData.totalScore.toFixed(2)}/6`);
                if (position.tokenData.nextFundingMinutes) {
                    const remainingTime = position.tokenData.nextFundingMinutes - age;
                    if (remainingTime > 0) {
                        console.log(`      ⏰ Funding in: ~${remainingTime} minutes`);
                    }
                }
            }
            
            console.log(`      SL: $${position.stopLoss.toFixed(4)}`);
            console.log(`      Age: ${age} minutes`);
        });
        
        console.log(`\n${'═'.repeat(70)}\n`);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = TradeExecutor;