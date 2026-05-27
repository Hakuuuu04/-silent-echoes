// Vercel Serverless Function - 代理 DeepSeek API 请求
export default async function handler(req, res) {
  // 只允许 POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.DEEPSEEK_KEY}`
      },
      body: JSON.stringify(req.body)
    });

    // 流式响应透传
    res.status(response.status);
    res.setHeader('Content-Type', 'application/json');

    const data = await response.json();
    return res.json(data);
  } catch (err) {
    console.error('API Proxy Error:', err);
    return res.status(502).json({ error: 'API 代理失败' });
  }
}
