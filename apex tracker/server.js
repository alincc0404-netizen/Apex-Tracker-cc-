#!/usr/bin/env node
/* ============================================================
   Apex 好友追踪器 · 本地服务器(零依赖,Node 18+)
   用法: 打开终端,cd 到本文件所在目录,运行:
        node server.js
   然后浏览器打开:  http://localhost:8000
   本服务器负责:① 提供页面  ② 代发 Apex API 请求(绕开 CORS/域名直连问题)
   ============================================================ */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 8000);
const DIR = __dirname;
const INDEX = path.join(DIR, 'index.html');

/* 只允许代发到这些 Apex 数据源域名 */
const ALLOWED_HOSTS = new Set([
  'api.mozambiquehe.re',
  'public-api.tracker.gg'
]);

function json(res, code, obj) {
  const body = typeof obj === 'string' ? obj : JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function serveFile(file, res) {
  fs.readFile(file, (err, data) => {
    if (err) { json(res, 404, { error: 'index.html 不存在,请把 server.js 与 index.html 放在同一目录' }); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  // 统一允许跨域(浏览器端从任意来源调用)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  let url;
  try { url = new URL(req.url, 'http://localhost:' + PORT); }
  catch (e) { json(res, 400, { error: 'bad request' }); return; }

  // 页面
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    serveFile(INDEX, res);
    return;
  }

  // 代发代理
  if (req.method === 'GET' && url.pathname === '/proxy') {
    const target = url.searchParams.get('url');
    if (!target) { json(res, 400, { error: '缺少 url 参数' }); return; }
    let parsed;
    try { parsed = new URL(target); }
    catch (e) { json(res, 400, { error: 'url 参数无效' }); return; }
    if (!ALLOWED_HOSTS.has(parsed.hostname)) {
      json(res, 403, { error: '不允许代发到 ' + parsed.hostname });
      return;
    }
    const headers = { 'Accept': 'application/json', 'User-Agent': 'apex-squad-tracker/1.0' };
    if (req.headers['trn-api-key']) headers['TRN-Api-Key'] = req.headers['trn-api-key'];
    try {
      const upstream = await fetch(parsed.href, { headers });
      const body = await upstream.text();
      res.writeHead(upstream.status, {
        'Content-Type': upstream.headers.get('content-type') || 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store'
      });
      res.end(body);
    } catch (e) {
      json(res, 502, { error: '代理请求失败: ' + e.message + ' (说明本机网络访问不到 ' + parsed.hostname + ')' });
    }
    return;
  }

  json(res, 404, { error: 'not found: ' + url.pathname });
});

server.listen(PORT, () => {
  console.log('✅ Apex 好友追踪器已启动');
  console.log('   在浏览器打开:  http://localhost:' + PORT);
  console.log('   页面内的 API 请求将自动经由本服务器转发。');
  console.log('   按 Ctrl+C 停止。');
});
