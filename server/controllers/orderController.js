const db = require('../config/db');
const { performBuy, performSell } = require('../utils/tradeHelper');
const { createNotification } = require('./notificationController');

// @desc    Create a new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
    const { stock_id, quantity, price, type, order_type, target_price, trade_reason, trade_note } = req.body;
    const user_id = req.user.id; // Corrected: user_id is top level in request, but authenticated user id is in req.user.id

    if (!stock_id || !quantity || !type || !order_type) {
        return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // For Limit/Stop orders, target_price is required
    if ((order_type === 'LIMIT' || order_type === 'STOP_LOSS') && !target_price) {
        return res.status(400).json({ message: 'Target price is required for Limit and Stop-Loss orders' });
    }

    try {
        if (order_type === 'MARKET') {
            // Execute Immediately
            // For Market order, 'price' in body might be an estimate or current price from UI
            // In a real system we'd fetch current price from DB/API. Here we trust UI or should fetch.
            // Let's rely on the price sent from UI for simplicity as per current app design.

            if (type === 'BUY') {
                const result = await performBuy(req.user.id, stock_id, quantity, price, trade_reason, trade_note);
                if (result.success) {
                    return res.status(201).json({
                        message: 'Market Buy Order Executed',
                        wallet_balance: result.wallet_balance
                    });
                }
            } else if (type === 'SELL') {
                const result = await performSell(req.user.id, stock_id, quantity, price, trade_reason, trade_note);
                if (result.success) {
                    return res.status(201).json({
                        message: 'Market Sell Order Executed',
                        wallet_balance: result.wallet_balance
                    });
                } else {
                    return res.status(400).json({ message: result.message });
                }
            }
        } else {
            // Limit or Stop-Loss Order - Create Pending Order
            const [result] = await db.query(
                `INSERT INTO orders (user_id, stock_id, type, order_type, quantity, target_price, trade_reason, trade_note, status) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
                [req.user.id, stock_id, type, order_type, quantity, target_price, trade_reason, trade_note]
            );

            res.status(201).json({
                message: `${order_type} Order Placed`,
                order_id: result.insertId
            });
        }
    } catch (error) {
        console.error(error);
        if (error.message === 'Insufficient funds' || error.message === 'Insufficient quantity to sell') {
            return res.status(400).json({ message: error.message });
        }
        res.status(500).json({ message: 'Order creation failed' });
    }
};

// @desc    Get user orders
// @route   GET /api/orders
// @access  Private
const getOrders = async (req, res) => {
    try {
        const [orders] = await db.query(
            `SELECT o.*, s.symbol, s.name 
             FROM orders o 
             JOIN stocks s ON o.stock_id = s.stock_id 
             WHERE o.user_id = ? 
             ORDER BY o.created_at DESC`,
            [req.user.id]
        );
        res.json(orders);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to fetch orders' });
    }
};


// Internal function to check and execute matched orders
const processPendingOrders = async (stock_id, current_price) => {
    // 1. Fetch pending orders for this stock
    // 2. Check conditions
    // 3. Execute trade
    // 4. Update order status

    try {
        const [orders] = await db.query(
            `SELECT * FROM orders WHERE stock_id = ? AND status = 'PENDING'`,
            [stock_id]
        );

        for (const order of orders) {
            let triggered = false;

            if (order.type === 'BUY') {
                if (order.order_type === 'LIMIT' && current_price <= order.target_price) {
                    triggered = true; // Limit Buy: Buy when price drops to target
                }
            } else if (order.type === 'SELL') {
                if (order.order_type === 'LIMIT' && current_price >= order.target_price) {
                    triggered = true; // Limit Sell: Sell at Price >= Target
                }
                if (order.order_type === 'STOP_LOSS' && current_price <= order.target_price) {
                    triggered = true; // Stop Loss Sell: Sell at Price <= Target
                }
            }

            if (triggered) {
                // Execute Trade
                try {
                    // We need to fetch the updated user balance as logic might fail
                    if (order.type === 'BUY') {
                        await performBuy(order.user_id, order.stock_id, order.quantity, current_price, order.trade_reason, order.trade_note);
                    } else {
                        await performSell(order.user_id, order.stock_id, order.quantity, current_price, order.trade_reason, order.trade_note);
                    }

                    // Mark Completed
                    await db.query('UPDATE orders SET status = "COMPLETED" WHERE order_id = ?', [order.order_id]);
                    console.log(`Order ${order.order_id} Executed`);

                    // Notification
                    await createNotification(order.user_id, `${order.order_type} ${order.type} Order Executed for Stock ID ${order.stock_id} at $${current_price}`, 'SUCCESS');

                } catch (err) {
                    console.error(`Failed to execute order ${order.order_id}: ${err.message}`);
                    // Optional: Mark as FAILED or CANCELLED if insufficient funds/funds
                    // await db.query('UPDATE orders SET status = "CANCELLED" WHERE order_id = ?', [order.order_id]);
                }
            }
        }

    } catch (err) {
        console.error('Error processing pending orders:', err);
    }
};

// @desc    Simulate price update (and trigger orders)
// @route   POST /api/orders/simulate-price
// @access  Public (for demo/dev)
const simulatePriceUpdate = async (req, res) => {
    const { stock_id, new_price } = req.body;

    if (!stock_id || !new_price) {
        return res.status(400).json({ message: 'Provide stock_id and new_price' });
    }

    try {
        // Update stock price in DB
        await db.query('UPDATE stocks SET current_price = ? WHERE stock_id = ?', [new_price, stock_id]);

        // Trigger automated trading logic
        // We run this asynchronously so response doesn't hang? No, await it for demo feedback.
        await processPendingOrders(stock_id, new_price);

        res.json({ message: 'Price updated and orders processed', new_price });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Simulation failed' });
    }
};

module.exports = { createOrder, getOrders, simulatePriceUpdate };
