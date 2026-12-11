const crypto = require('crypto');
const fetch = require('node-fetch');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { amount, currency, productName } = req.body;
    const apiKey = process.env.BINANCE_API_KEY;
    const secretKey = process.env.BINANCE_SECRET_KEY;
    const baseUrl = 'https://bpay.binanceapi.com';
    
    const nonce = crypto.randomBytes(16).toString('hex').toUpperCase();
    const timestamp = Date.now();
    const orderBody = {
      env: { terminalType: "WEB" },
      orderAmount: amount.toString(),
      currency: currency || "USDT",
      goods: {
        goodsName: productName || "Software Product",
        goodsType: "01",
        goodsCategory: "Z000"
      },
      merchantTradeNo: "ORDER_" + Date.now()
    };

    const bodyStr = JSON.stringify(orderBody);
    const payload = timestamp + "\n" + nonce + "\n" + bodyStr + "\n";
    const signature = crypto.createHmac('sha512', secretKey).update(payload).digest('hex').toUpperCase();

    const response = await fetch(`${baseUrl}/binancepay/openapi/v3/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'BinancePay-Timestamp': timestamp,
        'BinancePay-Nonce': nonce,
        'BinancePay-Certificate-SN': apiKey,
        'BinancePay-Signature': signature
      },
      body: bodyStr
    });

    const data = await response.json();

    if (data.status === 'SUCCESS') {
      res.status(200).json({ checkoutUrl: data.data.checkoutUrl });
    } else {
      res.status(400).json({ error: data.errorMessage || 'Failed to create order' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
