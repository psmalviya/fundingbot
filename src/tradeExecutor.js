


// src/tradeExecutor.js - COMPLETE VERSION WITH executeTrade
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
        const reservedAmount = config.RESERVED_AMOUNT || 1;
        const numberOfTokens = config.NUMBER_OF_TOKENS || 1;
        const leverage = config.LEVERAGE || 1;

        console.log(`   💰 Total Balance: $${totalBalance.toFixed(2)}`);
        console.log(`   📊 Reserved: $${reservedAmount}`);
        console.log(`   🎯 Number of Tokens: ${numberOfTokens}`);
        console.log(`   📈 Leverage: ${leverage}x`);

        const availableBalance = Math.max(0, totalBalance - reservedAmount);
        
        console.log(`   💵 Available: $${availableBalance.toFixed(2)}`);

        // ✅ CRITICAL FIX: Validate values
        if (!availableBalance || availableBalance <= 0 || isNaN(availableBalance)) {
            console.log(`   ⚠️  Invalid available balance: ${availableBalance}`);
            return {
                totalBalance: totalBalance || 0,
                availableBalance: 0,
                perTokenAmount: 0,
                perTokenWithLeverage: 0
            };
        }

        if (!numberOfTokens || numberOfTokens <= 0 || isNaN(numberOfTokens)) {
            console.log(`   ⚠️  Invalid number of tokens: ${numberOfTokens}`);
            return {
                totalBalance: totalBalance || 0,
                availableBalance: availableBalance,
                perTokenAmount: 0,
                perTokenWithLeverage: 0
            };
        }

        if (!leverage || leverage <= 0 || isNaN(leverage)) {
            console.log(`   ⚠️  Invalid leverage: ${leverage}`);
            return {
                totalBalance: totalBalance || 0,
                availableBalance: availableBalance,
                perTokenAmount: availableBalance / numberOfTokens,
                perTokenWithLeverage: availableBalance / numberOfTokens
            };
        }

        // ✅ Check minimum balance
        if (availableBalance < config.MIN_BALANCE) {
            console.log(`   ⚠️  Balance too low: $${availableBalance.toFixed(2)} < $${config.MIN_BALANCE}`);
            return {
                totalBalance: totalBalance,
                availableBalance: availableBalance,
                perTokenAmount: 0,
                perTokenWithLeverage: 0
            };
        }

        const perTokenAmount = availableBalance / numberOfTokens;
        const perTokenWithLeverage = perTokenAmount * leverage;

        console.log(`   📊 Per Token: $${perTokenAmount.toFixed(2)}`);
        console.log(`   📊 With Leverage: $${perTokenWithLeverage.toFixed(2)}`);

        // ✅ Final validation
        if (isNaN(perTokenAmount) || isNaN(perTokenWithLeverage)) {
            console.log(`   ❌ NaN detected in calculation!`);
            console.log(`      Available: ${availableBalance}`);
            console.log(`      Tokens: ${numberOfTokens}`);
            console.log(`      Leverage: ${leverage}`);
            return {
                totalBalance: totalBalance,
                availableBalance: availableBalance,
                perTokenAmount: 0,
                perTokenWithLeverage: 0
            };
        }

        return {
            totalBalance: totalBalance,
            availableBalance: availableBalance,
            perTokenAmount: perTokenAmount,
            perTokenWithLeverage: perTokenWithLeverage
        };
        
    } catch (error) {
        console.error(`   ❌ Position size calculation error: ${error.message}`);
        return {
            totalBalance: 0,
            availableBalance: 0,
            perTokenAmount: 0,
            perTokenWithLeverage: 0
        };
    }
}

    // ✅ CRITICAL: executeTrade method
   async executeTrade(symbol, direction, fundingRate, tokenData = null) {
    try {
        console.log(`\n${'═'.repeat(70)}`);
        console.log(`🎯 OPENING ${direction} POSITION`);
        console.log(`${'═'.repeat(70)}`);

        const fundingRatePercent = fundingRate;
        const fundingSign = fundingRatePercent > 0 ? '+' : (fundingRatePercent < 0 ? '-' : '0');

        console.log(`   Symbol: ${symbol}`);
        console.log(`   Direction: ${direction}`);
        console.log(`   Funding: ${fundingSign}${Math.abs(fundingRatePercent).toFixed(4)}%`);
        console.log(`   Logic: Funding ${fundingSign}ve → ${direction} position`);

        const positionSize = await this.calculatePositionSize();
        const positionValue = positionSize.perTokenWithLeverage;

        // ✅ CRITICAL: Check for NaN
        if (!positionValue || positionValue <= 0 || isNaN(positionValue)) {
            console.log(`   ❌ Invalid position value: ${positionValue}`);
            console.log(`   ⚠️  Cannot open position - calculation error\n`);
            return false;
        }

        if (positionValue < 10) {
            console.log(`   ⚠️  Position too small: $${positionValue.toFixed(2)} < $10\n`);
            return false;
        }

        const currentPrice = await this.exchange.getCurrentPrice(symbol);
        
        // ✅ CRITICAL: Validate price
        if (!currentPrice || currentPrice <= 0 || isNaN(currentPrice)) {
            console.log(`   ❌ Invalid price: ${currentPrice}`);
            return false;
        }

        const quantity = positionValue / currentPrice;

        // ✅ CRITICAL: Validate quantity
        if (!quantity || quantity <= 0 || isNaN(quantity)) {
            console.log(`   ❌ Invalid quantity calculated!`);
            console.log(`      Position Value: $${positionValue}`);
            console.log(`      Current Price: $${currentPrice}`);
            console.log(`      Quantity: ${quantity}`);
            return false;
        }

        console.log(`   Entry Price: $${currentPrice.toFixed(4)}`);
        console.log(`   Quantity: ${quantity.toFixed(6)}`);

        const stopLoss = this.calculateStopLoss(currentPrice, direction);
        const takeProfit = this.calculateTakeProfit(currentPrice, direction);
        
        console.log(`   🛡️  Stop Loss: $${stopLoss.toFixed(4)} (-${config.STOP_LOSS_PERCENT}%)`);
        console.log(`   🎯 Take Profit: $${takeProfit.toFixed(4)} (+${config.TAKE_PROFIT_PERCENT}%)`);

        if (config.DRY_RUN) {
            console.log('   🧪 DRY RUN - Not executing\n');
            return false;
        }

        const side = direction === 'LONG' ? 'buy' : 'sell';
        
        const order = await this.exchange.placeOrder({
            symbol: symbol,
            side: side,
            quantity: quantity,
            leverage: config.LEVERAGE
        });

        console.log(`   ✅ Order executed: ${order.id}`);
        await this.delay(2000);

        // Try SL/TP
        let slOrderId = null;
        let tpOrderId = null;

        if (config.ENABLE_STOP_LOSS) {
            slOrderId = await this.setExchangeStopLoss(symbol, side, currentPrice, quantity);
        }

        if (config.ENABLE_TAKE_PROFIT) {
            tpOrderId = await this.setExchangeTakeProfit(symbol, side, currentPrice, quantity);
        }

        this.activePositions.set(symbol, {
            symbol: symbol,
            direction: direction,
            quantity: quantity,
            entryPrice: currentPrice,
            fundingRate: fundingRatePercent,
            originalFundingSign: fundingSign,
            positionValue: positionValue,
            stopLoss: stopLoss,
            takeProfit: takeProfit,
            openTime: Date.now(),
            orderId: order.id,
            slOrderId: slOrderId,
            tpOrderId: tpOrderId,
            tokenData: tokenData,
            lastExitCheck: Date.now()
        });

        console.log(`\n   📊 POSITION SAVED:`);
        console.log(`      Direction: ${direction}`);
        console.log(`      Funding: ${fundingSign}${Math.abs(fundingRatePercent).toFixed(4)}%`);
        console.log(`      SL: ${slOrderId ? '✅ Exchange' : '❌ Manual'}`);
        console.log(`      TP: ${tpOrderId ? '✅ Exchange' : '❌ Manual'}`);
        console.log(`${'═'.repeat(70)}\n`);
        
        return true;

    } catch (error) {
        console.error(`\n❌ Trade execution failed: ${error.message}`);
        console.error('   Stack:', error.stack);
        return false;
    }
}

    // Replace these two methods in tradeExecutor.js (around line 155-165)

async setExchangeStopLoss(symbol, side, entryPrice, quantity) {
    try {
        console.log(`   🛡️  Setting Stop Loss on exchange...`);
        
        const stopLossPrice = side === 'buy'
            ? entryPrice * (1 - config.STOP_LOSS_PERCENT / 100)
            : entryPrice * (1 + config.STOP_LOSS_PERCENT / 100);

        const stopSide = side === 'buy' ? 'sell' : 'buy';
        
        console.log(`      SL Price: $${stopLossPrice.toFixed(6)}`);
        console.log(`      SL Side: ${stopSide}`);

        // Method 1: Try standard CCXT
        try {
            const slOrder = await this.exchange.exchange.createOrder(
                symbol,
                'stop_market',
                stopSide,
                quantity,
                undefined,
                {
                    stopPrice: stopLossPrice,
                    reduceOnly: true
                }
            );
            
            console.log(`   ✅ Exchange SL set: ${slOrder.id}`);
            return slOrder.id;
            
        } catch (err1) {
            console.log(`      Method 1 failed: ${err1.message}`);
        }

        // Method 2: Try Binance direct API
        try {
            const binanceSymbol = symbol.split('/')[0] + 'USDT';
            
            // Get market precision
            const markets = await this.exchange.exchange.loadMarkets();
            const market = markets[symbol];
            
            if (!market) {
                throw new Error('Market not found');
            }
            
            const quantityPrecision = market.precision?.amount || 3;
            const pricePrecision = market.precision?.price || 2;
            
            const roundedQty = parseFloat(quantity.toFixed(quantityPrecision));
            const roundedPrice = parseFloat(stopLossPrice.toFixed(pricePrecision));
            
            console.log(`      Binance Symbol: ${binanceSymbol}`);
            console.log(`      Rounded Qty: ${roundedQty}`);
            console.log(`      Rounded Price: ${roundedPrice}`);
            
            const slOrder = await this.exchange.exchange.fapiPrivatePostOrder({
                symbol: binanceSymbol,
                side: stopSide.toUpperCase(),
                type: 'STOP_MARKET',
                stopPrice: roundedPrice.toString(),
                quantity: roundedQty.toString(),
                closePosition: 'false',
                workingType: 'CONTRACT_PRICE',
                priceProtect: 'TRUE'
            });
            
            console.log(`   ✅ Exchange SL set: ${slOrder.orderId}`);
            return slOrder.orderId;
            
        } catch (err2) {
            console.log(`      Method 2 failed: ${err2.message}`);
        }

        // Method 3: Try closePosition mode
        try {
            const binanceSymbol = symbol.split('/')[0] + 'USDT';
            const markets = await this.exchange.exchange.loadMarkets();
            const market = markets[symbol];
            const pricePrecision = market?.precision?.price || 2;
            const roundedPrice = parseFloat(stopLossPrice.toFixed(pricePrecision));
            
            const slOrder = await this.exchange.exchange.fapiPrivatePostOrder({
                symbol: binanceSymbol,
                side: stopSide.toUpperCase(),
                type: 'STOP_MARKET',
                stopPrice: roundedPrice.toString(),
                closePosition: 'true',
                workingType: 'CONTRACT_PRICE'
            });
            
            console.log(`   ✅ Exchange SL set (closePosition): ${slOrder.orderId}`);
            return slOrder.orderId;
            
        } catch (err3) {
            console.log(`      Method 3 failed: ${err3.message}`);
        }

        console.log(`   ⚠️  All methods failed - using manual monitoring`);
        return null;

    } catch (error) {
        console.log(`   ❌ SL Error: ${error.message}`);
        return null;
    }
}

async setExchangeTakeProfit(symbol, side, entryPrice, quantity) {
    try {
        console.log(`   🎯 Setting Take Profit on exchange...`);
        
        const takeProfitPrice = side === 'buy'
            ? entryPrice * (1 + config.TAKE_PROFIT_PERCENT / 100)
            : entryPrice * (1 - config.TAKE_PROFIT_PERCENT / 100);

        const tpSide = side === 'buy' ? 'sell' : 'buy';
        
        console.log(`      TP Price: $${takeProfitPrice.toFixed(6)}`);
        console.log(`      TP Side: ${tpSide}`);

        // Method 1: Try standard CCXT
        try {
            const tpOrder = await this.exchange.exchange.createOrder(
                symbol,
                'take_profit_market',
                tpSide,
                quantity,
                undefined,
                {
                    stopPrice: takeProfitPrice,
                    reduceOnly: true
                }
            );
            
            console.log(`   ✅ Exchange TP set: ${tpOrder.id}`);
            return tpOrder.id;
            
        } catch (err1) {
            console.log(`      Method 1 failed: ${err1.message}`);
        }

        // Method 2: Try Binance direct API
        try {
            const binanceSymbol = symbol.split('/')[0] + 'USDT';
            
            const markets = await this.exchange.exchange.loadMarkets();
            const market = markets[symbol];
            
            if (!market) {
                throw new Error('Market not found');
            }
            
            const quantityPrecision = market.precision?.amount || 3;
            const pricePrecision = market.precision?.price || 2;
            
            const roundedQty = parseFloat(quantity.toFixed(quantityPrecision));
            const roundedPrice = parseFloat(takeProfitPrice.toFixed(pricePrecision));
            
            console.log(`      Binance Symbol: ${binanceSymbol}`);
            console.log(`      Rounded Qty: ${roundedQty}`);
            console.log(`      Rounded Price: ${roundedPrice}`);
            
            const tpOrder = await this.exchange.exchange.fapiPrivatePostOrder({
                symbol: binanceSymbol,
                side: tpSide.toUpperCase(),
                type: 'TAKE_PROFIT_MARKET',
                stopPrice: roundedPrice.toString(),
                quantity: roundedQty.toString(),
                closePosition: 'false',
                workingType: 'CONTRACT_PRICE',
                priceProtect: 'TRUE'
            });
            
            console.log(`   ✅ Exchange TP set: ${tpOrder.orderId}`);
            return tpOrder.orderId;
            
        } catch (err2) {
            console.log(`      Method 2 failed: ${err2.message}`);
        }

        // Method 3: Try closePosition mode
        try {
            const binanceSymbol = symbol.split('/')[0] + 'USDT';
            const markets = await this.exchange.exchange.loadMarkets();
            const market = markets[symbol];
            const pricePrecision = market?.precision?.price || 2;
            const roundedPrice = parseFloat(takeProfitPrice.toFixed(pricePrecision));
            
            const tpOrder = await this.exchange.exchange.fapiPrivatePostOrder({
                symbol: binanceSymbol,
                side: tpSide.toUpperCase(),
                type: 'TAKE_PROFIT_MARKET',
                stopPrice: roundedPrice.toString(),
                closePosition: 'true',
                workingType: 'CONTRACT_PRICE'
            });
            
            console.log(`   ✅ Exchange TP set (closePosition): ${tpOrder.orderId}`);
            return tpOrder.orderId;
            
        } catch (err3) {
            console.log(`      Method 3 failed: ${err3.message}`);
        }

        console.log(`   ⚠️  All methods failed - using manual monitoring`);
        return null;

    } catch (error) {
        console.log(`   ❌ TP Error: ${error.message}`);
        return null;
    }
}

    calculateStopLoss(entryPrice, direction) {
        const stopLossPercent = config.STOP_LOSS_PERCENT / 100;
        
        if (direction === 'LONG' || direction === 'BUY') {
            return entryPrice * (1 - stopLossPercent);
        } else {
            return entryPrice * (1 + stopLossPercent);
        }
    }

    calculateTakeProfit(entryPrice, direction) {
        const takeProfitPercent = config.TAKE_PROFIT_PERCENT / 100;
        
        if (direction === 'LONG' || direction === 'BUY') {
            return entryPrice * (1 + takeProfitPercent);
        } else {
            return entryPrice * (1 - takeProfitPercent);
        }
    }

    async monitorPositions() {
        try {
            if (this.activePositions.size === 0) {
                return;
            }

            console.log(`\n${'═'.repeat(70)}`);
            console.log(`👀 MONITORING ${this.activePositions.size} POSITIONS`);
            console.log(`${'═'.repeat(70)}`);

            for (let [symbol, position] of this.activePositions) {
                try {
                    const currentPrice = await this.exchange.getCurrentPrice(symbol);
                    const pnl = this.calculatePnL(position, currentPrice);
                    const pnlPercent = (pnl / position.positionValue) * 100;
                    const holdTime = Math.floor((Date.now() - position.openTime) / 60000);
                    
                    console.log(`\n📊 ${symbol}:`);
                    console.log(`   Direction: ${position.direction}`);
                    console.log(`   Entry: $${position.entryPrice.toFixed(4)} → Current: $${currentPrice.toFixed(4)}`);
                    console.log(`   PnL: ${pnl >= 0 ? '+' : ''}$${pnl.toFixed(2)} (${pnlPercent >= 0 ? '+' : ''}${pnlPercent.toFixed(2)}%)`);
                    console.log(`   Hold: ${holdTime}min`);
                    
                    // Check Stop Loss
                    if (position.direction === 'LONG') {
                        if (currentPrice <= position.stopLoss) {
                            console.log(`   🚨 STOP LOSS HIT!`);
                            await this.closePosition(symbol, 'STOP_LOSS_HIT');
                            continue;
                        }
                    } else if (position.direction === 'SHORT') {
                        if (currentPrice >= position.stopLoss) {
                            console.log(`   🚨 STOP LOSS HIT!`);
                            await this.closePosition(symbol, 'STOP_LOSS_HIT');
                            continue;
                        }
                    }
                    
                    // Check Take Profit
                    if (position.direction === 'LONG') {
                        if (currentPrice >= position.takeProfit) {
                            console.log(`   🎯 TAKE PROFIT HIT!`);
                            await this.closePosition(symbol, 'TAKE_PROFIT_HIT');
                            continue;
                        }
                    } else if (position.direction === 'SHORT') {
                        if (currentPrice <= position.takeProfit) {
                            console.log(`   🎯 TAKE PROFIT HIT!`);
                            await this.closePosition(symbol, 'TAKE_PROFIT_HIT');
                            continue;
                        }
                    }
                    
                    // Check Funding Flip
                    if (config.EXIT_CONDITIONS.FUNDING_FLIP) {
                        const currentFundingRaw = await this.getCurrentFundingRate(symbol);
                        const currentFundingSign = currentFundingRaw > 0 ? '+' : (currentFundingRaw < 0 ? '-' : '0');
                        
                        console.log(`   💰 Original: ${position.originalFundingSign}${Math.abs(position.fundingRate).toFixed(4)}%`);
                        console.log(`   💰 Current:  ${currentFundingSign}${Math.abs(currentFundingRaw).toFixed(4)}%`);
                        
                        if (position.originalFundingSign !== '0' && 
                            currentFundingSign !== '0' && 
                            position.originalFundingSign !== currentFundingSign) {
                            
                            console.log(`   🚨 FUNDING FLIPPED: ${position.originalFundingSign} → ${currentFundingSign}`);
                            await this.closePosition(symbol, 'FUNDING_FLIPPED');
                            continue;
                        }
                    }
                    
                    // Other exit checks
                    const timeSinceLastCheck = Date.now() - position.lastExitCheck;
                    if (timeSinceLastCheck > 300000) {
                        const exitReasons = await this.indicators.checkExitConditions(position, symbol);
                        
                        if (exitReasons.length > 0) {
                            console.log(`   🚪 EXIT: ${exitReasons.join(', ')}`);
                            await this.closePosition(symbol, exitReasons.join(', '));
                            continue;
                        }
                        
                        position.lastExitCheck = Date.now();
                    }
                    
                } catch (symbolError) {
                    console.error(`   ❌ Error: ${symbolError.message}`);
                }
            }
            
            console.log(`\n${'═'.repeat(70)}\n`);
            
        } catch (error) {
            console.error('❌ Monitoring error:', error.message);
        }
    }

    async getCurrentFundingRate(symbol) {
        try {
            const fundingRate = await this.exchange.exchange.fetchFundingRate(symbol);
            return (fundingRate.fundingRate || 0) * 100;
        } catch (error) {
            return 0;
        }
    }

    calculatePnL(position, currentPrice) {
        const priceDiff = position.direction === 'LONG'
            ? currentPrice - position.entryPrice
            : position.entryPrice - currentPrice;
        
        return (priceDiff / position.entryPrice) * position.positionValue;
    }

    async closePosition(symbol, reason = 'MANUAL') {
        try {
            const position = this.activePositions.get(symbol);
            
            if (!position) {
                console.log(`⚠️  Position not found: ${symbol}`);
                return false;
            }

            console.log(`\n${'═'.repeat(70)}`);
            console.log(`🔴 CLOSING: ${symbol}`);
            console.log(`${'═'.repeat(70)}`);
            console.log(`   Reason: ${reason}`);

            const currentPrice = await this.exchange.getCurrentPrice(symbol);
            const closeSide = position.direction === 'LONG' ? 'sell' : 'buy';

            if (config.DRY_RUN) {
                console.log('   🧪 DRY RUN\n');
                return false;
            }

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
            console.log(`   Hold: ${holdTime}min`);

            this.activePositions.delete(symbol);
            
            console.log(`   ✅ Closed`);
            console.log(`${'═'.repeat(70)}\n`);
            return true;

        } catch (error) {
            console.error(`❌ Close error: ${error.message}`);
            return false;
        }
    }

    async closeAllPositions(reason = 'CLOSE_ALL') {
        console.log(`\n${'═'.repeat(70)}`);
        console.log(`🔴 CLOSING ALL - ${reason}`);
        console.log(`${'═'.repeat(70)}\n`);
        
        if (this.activePositions.size === 0) {
            console.log('   No positions\n');
            return;
        }

        for (let [symbol] of this.activePositions) {
            await this.closePosition(symbol, reason);
            await this.delay(500);
        }
        
        console.log('✅ All closed\n');
    }

   async syncPositionsWithExchange() {
    try {
        console.log('\n🔄 Syncing positions with exchange...');
        
        // Get all positions from Binance
        const exchangePositions = await this.exchange.exchange.fetchPositions();
        const openPositions = exchangePositions.filter(p => Math.abs(p.contracts || 0) > 0);
        
        console.log(`   📊 Exchange: ${openPositions.length} open positions`);
        console.log(`   💾 Bot Memory: ${this.activePositions.size} tracked positions`);
        
        // ✅ STEP 1: Remove positions from bot memory that don't exist on exchange
        const exchangeSymbols = new Set(openPositions.map(p => p.symbol));
        const removedPositions = [];
        
        for (const [symbol, position] of this.activePositions) {
            if (!exchangeSymbols.has(symbol)) {
                removedPositions.push(symbol);
                this.activePositions.delete(symbol);
                console.log(`   🗑️  Removed from memory: ${symbol} (not on exchange)`);
            }
        }
        
        if (removedPositions.length > 0) {
            console.log(`   ✅ Cleaned ${removedPositions.length} closed positions from memory`);
        }
        
        // ✅ STEP 2: Add/Update positions from exchange to bot memory
        for (const pos of openPositions) {
            const symbol = pos.symbol;
            const side = pos.side;
            const entryPrice = parseFloat(pos.entryPrice);
            const contracts = parseFloat(pos.contracts || pos.contractSize);
            
            if (contracts > 0) {
                // Check if already in memory
                const existingPosition = this.activePositions.get(symbol);
                
                if (existingPosition) {
                    // Update existing position
                    console.log(`   🔄 Updated: ${symbol} (${contracts} contracts)`);
                } else {
                    // Add new position
                    const currentFundingRate = await this.getCurrentFundingRate(symbol);
                    const fundingSign = currentFundingRate > 0 ? '+' : (currentFundingRate < 0 ? '-' : '0');
                    
                    let direction;
                    let originalFundingSign;
                    
                    if (side.toLowerCase() === 'long') {
                        direction = 'LONG';
                        originalFundingSign = '-';
                    } else {
                        direction = 'SHORT';
                        originalFundingSign = '+';
                    }
                    
                    this.activePositions.set(symbol, {
                        symbol: symbol,
                        direction: direction,
                        entryPrice: entryPrice,
                        quantity: contracts,
                        positionValue: entryPrice * contracts,
                        fundingRate: currentFundingRate,
                        originalFundingSign: originalFundingSign,
                        stopLoss: this.calculateStopLoss(entryPrice, direction),
                        takeProfit: this.calculateTakeProfit(entryPrice, direction),
                        openTime: Date.now(),
                        lastExitCheck: Date.now(),
                        slOrderId: null,
                        tpOrderId: null
                    });
                    
                    console.log(`   ➕ Added to memory: ${symbol} ${direction}`);
                }
            }
        }
        
        console.log(`\n   ✅ Sync complete: ${this.activePositions.size} positions in memory\n`);
        
    } catch (error) {
        console.error('❌ Sync error:', error.message);
    }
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
            const arrow = position.direction === 'LONG' ? '📈' : '📉';
            const age = Math.floor((Date.now() - position.openTime) / 60000);
            
            console.log(`\n   ${index + 1}. ${symbol} ${arrow}`);
            console.log(`      Direction: ${position.direction}`);
            console.log(`      Entry: $${position.entryPrice.toFixed(4)}`);
            console.log(`      Funding: ${position.fundingRate.toFixed(4)}%`);
            console.log(`      SL: $${position.stopLoss.toFixed(4)}`);
            console.log(`      TP: $${position.takeProfit.toFixed(4)}`);
            console.log(`      Age: ${age}min`);
        });
        
        console.log(`\n${'═'.repeat(70)}\n`);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = TradeExecutor;


