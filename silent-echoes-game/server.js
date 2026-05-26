/**
 * 寂静回声 - 一体化服务器
 *
 * 功能：1. 提供 HTML 游戏页面  2. 代理 DeepSeek API 请求
 *
 * 本地运行:  node server.js
 * 部署后访问:  http://localhost:3000
 *
 * 部署到 Render (免费):
 *   1. 把 silent-echoes.html + server.js + package.json 放到一个文件夹
 *   2. 上传到 GitHub
 *   3. 在 Render 新建 Web Service，指向该仓库
 *   4. Build Command: npm install
 *   5. Start Command: node server.js
 *   6. 在 Render 环境变量中设置 DEEPSEEK_KEY=你的key
 */

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DEEPSEEK_KEY = process.env.DEEPSEEK_KEY || 'sk-fbf92e3601824e1295e43983947a295a';

// 读取 HTML 文件
let htmlContent = '';
try {
  htmlContent = fs.readFileSync(path.join(__dirname, 'silent-echoes.html'), 'utf-8');
  // 替换 API Key 占位符（如果HTML里有硬编码key就保留，否则注入环境变量）
  // 这里保持HTML中的key不变，用户可自行修改
} catch (e) {
  console.error('无法读取 silent-echoes.html，请确保文件在同一目录');
  process.exit(1);
}

const server = http.createServer((req, res) => {
  // CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  // 路由：API 代理
  if (url.pathname.startsWith('/api/')) {
    proxyToDeepSeek(req, res, url);
    return;
  }

  // 路由：首页
  if (url.pathname === '/' || url.pathname === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(htmlContent);
    return;
  }

  // 其他：404
  res.writeHead(404);
  res.end('Not Found');
});

function proxyToDeepSeek(clientReq, clientRes, url) {
  let body = '';
  clientReq.on('data', chunk => body += chunk);
  clientReq.on('end', () => {
    const apiPath = url.pathname.replace('/api', '') + url.search;
    console.log(`→ DeepSeek API: ${clientReq.method} ${apiPath}`);

    const proxyReq = https.request({
      hostname: 'api.deepseek.com',
      path: apiPath,
      method: clientReq.method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_KEY}`
      }
    }, (proxyRes) => {
      clientRes.writeHead(proxyRes.statusCode, proxyRes.headers);
      proxyRes.pipe(clientRes);
    });

    proxyReq.on('error', (err) => {
      console.error('代理错误:', err.message);
      clientRes.writeHead(502);
      clientRes.end(JSON.stringify({ error: 'API代理失败' }));
    });

    proxyReq.write(body);
    proxyReq.end();
  });
}

server.listen(PORT, () => {
  console.log('===========================================');
  console.log('  寂静回声 - 服务器已启动');
  console.log('  本地访问: http://localhost:' + PORT);
  console.log('  API 代理: /api/* → api.deepseek.com');
  console.log('===========================================');
});
