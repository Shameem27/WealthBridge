const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/stocks', require('./routes/stockRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/portfolio', require('./routes/portfolioRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/watchlist', require('./routes/watchlistRoutes'));

app.get('/', (req, res) => {
    res.send('WealthBridge API is running...');
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
