// src/tradeExecutor.js - TREND FOLLOWING VERSION
const config = require('./config');

class TradeExecutor {
    constructor() {
        this.exchange = new (require('./exchanges'))();
        this.activePositions = new Map();
    }

    // ✅ Get balance
    async getFutureBalance() {
        try {
            const balance = await this.exchange.getBalance();
            const availableBalance = balance.USDT?.available || balance.USDT?.free || 1000;
            console.log(`💰 Available balance: $${availableBalance.toFixed(2)}`);
            return availableBalance;
        } catch (error) {
            console.error('❌ Balance fetch error:', error.message);
            return 1000;
        }
    }

    // ✅ Calculate position size
    async calculatePositionSize() {
        try {
            const totalBalance = await this.getFutureBalance();
            const reservedAmount = config.RESERVED_AMOUNT;
            const numberOfTokens = config.NUMBER_OF_TOKENS;
            const leverage = config.LEVERAGE;

            const availableBalance = Math.max(0, totalBalance - reservedAmount);
            
            if (availableBalance <= 10) {
                console.log('⚠️  Low balance, using minimal position size');
                return {
                    totalBalance,
                    availableBalance: 10,
                    perTokenAmount: 2,
                    perTokenWithLeverage: 2 * leverage
                };
            }

            const perTokenAmount = availableBalance / numberOfTokens;
            const perTokenWithLeverage = perTokenAmount * leverage;

            console.log(`\n💰 POSITION SIZING:`);
            console.log(`   Total Balance: $${totalBalance.toFixed(2)}`);
            console.log(`   Reserved: $${reservedAmount}`);
            console.log(`   Available: $${availableBalance.toFixed(2)}`);
            console.log(`   Per Position: $${perTokenAmount.toFixed(2)}`);
            console.log(`   With ${leverage}x Leverage: $${perTokenWithLeverage.toFixed(2)}\n`);

            return {
                totalBalance,
                availableBalance,
                perTokenAmount,
                perTokenWithLeverage
            };
            
        } catch (error) {
            console.error('❌ Position size error:', error.message);
            return {
                totalBalance: 1000,
                availableBalance: 900,
                perTokenAmount: 180,
                perTokenWithLeverage: 540
            };
        }
    }

    // ✅ Execute trade with ONLY STOP LOSS (No TP)
    async executeTrade(symbol, direction, fundingRate) {
        try {
            console.log(`\n${'═'.repeat(70)}`);
            console.log(`🎯 OPENING ${direction} POSITION`);
            console.log(`${'═'.repeat(70)}`);
            console.log(`   Symbol: ${symbol}`);
            console.log(`   Direction: ${direction}`);
            console.log(`   Funding Rate: ${fundingRate.toFixed(4)}%`);

            // Get position sizing
            const positionSize = await this.calculatePositionSize();
            const positionValue = positionSize.perTokenWithLeverage;

            if (positionValue < 10) {
                console.log('⚠️  Position too small, skipping\n');
                return false;
            }

            // Get current price
            const currentPrice = await this.exchange.getCurrentPrice(symbol);
            const quantity = positionValue / currentPrice;

            console.log(`   Entry Price: $${currentPrice.toFixed(4)}`);
            console.log(`   Quantity: ${quantity.toFixed(6)}`);
            console.log(`   Position Value: $${positionValue.toFixed(2)}`);

            // ✅ Calculate ONLY Stop Loss (No TP)
            const stopLoss = this.calculateStopLoss(currentPrice, direction);

            console.log(`   🛡️  Stop Loss: $${stopLoss.toFixed(4)} (${config.STOP_LOSS_PERCENT}%)`);
            console.log(`   🎯 Take Profit: DISABLED (Trend Following)`);

            // Place order
            const side = direction === 'BUY' ? 'buy' : 'sell';
            
            console.log(`\n   📝 Placing ${side.toUpperCase()} order...`);
            
            const order = await this.exchange.placeOrder({
                symbol: symbol,
                side: side,
                quantity: quantity,
                leverage: config.LEVERAGE
            });

            // Store position (NO takeProfit)
            this.activePositions.set(symbol, {
                symbol: symbol,
                direction: direction,
                quantity: quantity,
                entryPrice: currentPrice,
                fundingRate: fundingRate,
                positionValue: positionValue,
                stopLoss: stopLoss,
                takeProfit: null,  // ✅ No TP in trend following
                openTime: Date.now(),
                orderId: order.id
            });

            console.log(`   ✅ Position opened successfully!`);
            console.log(`${'═'.repeat(70)}\n`);
            return true;

        } catch (error) {
            console.error(`\n❌ Trade execution failed for ${symbol}:`, error.message);
            console.log(`${'═'.repeat(70)}\n`);
            return false;
        }
    }

    // ✅ Calculate Stop Loss (5%)
    calculateStopLoss(entryPrice, direction) {
        const stopLossPercent = config.STOP_LOSS_PERCENT / 100;
        
        if (direction === 'BUY') {
            return entryPrice * (1 - stopLossPercent);
        } else {
            return entryPrice * (1 + stopLossPercent);
        }
    }

    // ✅ Monitor positions - ONLY for Stop Loss
    async monitorPositions() {
        try {
            if (this.activePositions.size === 0) {
                return;
            }

            console.log(`\n👀 MONITORING ${this.activePositions.size} POSITIONS (SL Only):`);
            console.log('─'.repeat(70));

            for (let [symbol, position] of this.activePositions) {
                const currentPrice = await this.exchange.getCurrentPrice(symbol);
                
                // Calculate PnL
                const pnl = this.calculatePnL(position, currentPrice);
                const pnlPercent = (pnl / position.positionValue) * 100;
                
                console.log(`\n   ${symbol}:`);
                console.log(`      Entry: $${position.entryPrice.toFixed(4)}`);
                console.log(`      Current: $${currentPrice.toFixed(4)}`);
                console.log(`      PnL: ${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)} (${pnlPercent >= 0 ? '+' : ''}${pnlPercent.toFixed(2)}%)`);
                console.log(`      SL: $${position.stopLoss.toFixed(4)} | TP: DISABLED`);
                
                // ✅ Check ONLY Stop Loss (No TP check)
                if (this.checkStopLoss(currentPrice, position)) {
                    console.log(`      🛑 STOP LOSS HIT!`);
                    await this.closePosition(symbol, 'STOP_LOSS');
                    continue;
                }
            }
            
            console.log('─'.repeat(70) + '\n');
            
        } catch (error) {
            console.error('❌ Position monitoring error:', error.message);
        }
    }

    // ✅ Check if stop loss hit
    checkStopLoss(currentPrice, position) {
        if (position.direction === 'BUY') {
            return currentPrice <= position.stopLoss;
        } else {
            return currentPrice >= position.stopLoss;
        }
    }

    // ✅ Close position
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

            console.log(`   📝 Placing ${closeSide.toUpperCase()} order...`);

            await this.exchange.placeOrder({
                symbol: symbol,
                side: closeSide,
                quantity: position.quantity,
                leverage: config.LEVERAGE
            });

            // Calculate final PnL
            const pnl = this.calculatePnL(position, currentPrice);
            const pnlPercent = (pnl / position.positionValue) * 100;
            
            console.log(`   Entry: $${position.entryPrice.toFixed(4)}`);
            console.log(`   Exit: $${currentPrice.toFixed(4)}`);
            console.log(`   PnL: ${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)} (${pnlPercent >= 0 ? '+' : ''}${pnlPercent.toFixed(2)}%)`);

            this.activePositions.delete(symbol);
            
            console.log(`   ✅ Position closed successfully!`);
            console.log(`${'═'.repeat(70)}\n`);
            return true;

        } catch (error) {
            console.error(`❌ Close position error for ${symbol}:`, error.message);
            return false;
        }
    }

    // ✅ Calculate PnL
    calculatePnL(position, currentPrice) {
        const priceDiff = position.direction === 'BUY' 
            ? currentPrice - position.entryPrice
            : position.entryPrice - currentPrice;
        
        return (priceDiff / position.entryPrice) * position.positionValue;
    }

    // ✅ Close all positions (for trend reversal)
    async closeAllPositions(reason = 'CLOSE_ALL') {
        console.log(`\n${'═'.repeat(70)}`);
        console.log(`🔴 CLOSING ALL POSITIONS - ${reason}`);
        console.log(`${'═'.repeat(70)}\n`);
        
        if (this.activePositions.size === 0) {
            console.log('   No active positions to close\n');
            return;
        }

        for (let [symbol] of this.activePositions) {
            await this.closePosition(symbol, reason);
            await this.delay(500);
        }
        
        console.log('✅ All positions closed\n');
    }

    // ✅ Get active positions
    getActivePositions() {
        return Array.from(this.activePositions.entries());
    }

    // ✅ Print active positions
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
            console.log(`      Quantity: ${position.quantity.toFixed(6)}`);
            console.log(`      Entry: $${position.entryPrice.toFixed(4)}`);
            console.log(`      Funding: ${position.fundingRate.toFixed(4)}%`);
            console.log(`      SL: $${position.stopLoss.toFixed(4)} | TP: DISABLED (Trend Following)`);
            console.log(`      Age: ${age} minutes`);
        });
        
        console.log(`\n${'═'.repeat(70)}\n`);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = TradeExecutor;