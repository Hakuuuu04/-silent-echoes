// Vercel Serverless Function - Proxy DeepSeek API
module.exports = async (req, res) => {
  // Health check
  if (req.method === 'GET') {
    return res.json({ status: 'ok', keySet: !!process.env.DEEPSEEK_KEY });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.DEEPSEEK_KEY) {
    console.error('DEEPSEEK_KEY not set in environment variables');
    return res.status(500).json({ error: 'Server not configured: missing API key' });
  }

  try {
    console.log('Proxying to DeepSeek, model:', req.body?.model, 'messages:', req.body?.messages?.length);

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + process.env.DEEPSEEK_KEY
      },
      body: JSON.stringify(req.body)
    });

    console.log('DeepSeek response status:', response.status);

    if (!response.ok) {
      const errText = await response.text();
      console.error('DeepSeek API error:', response.status, errText);
      return res.status(response.status).json({ error: 'Upstream API error: ' + errText });
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;

    if (!content) {
      console.error('Unexpected response format:', JSON.stringify(data).substring(0, 200));
      return res.status(502).json({ error: 'Unexpected API response format' });
    }

    console.log('Response content length:', content.length);
    return res.json(data);
  } catch (err) {
    console.error('Proxy error:', err.message);
    return res.status(502).json({ error: 'API proxy failed: ' + err.message });
  }
};
