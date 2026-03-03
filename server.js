const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DB_FILE = path.join(__dirname, 'db.json');

// MIME types for static files
const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
};

function initDB() {
    if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify({ products: null, discounts: {} }, null, 2), 'utf8');
    }
}

function readDB() {
    initDB();
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDB(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function parseBody(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => { body += chunk; if (body.length > 5e6) req.destroy(); });
        req.on('end', () => { try { resolve(JSON.parse(body)); } catch(e) { resolve({}); } });
        req.on('error', reject);
    });
}

function sendJSON(res, obj, status = 200) {
    const json = JSON.stringify(obj);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(json);
}

function serveStatic(res, filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404);
            res.end('Not Found');
            return;
        }
        res.writeHead(200, { 'Content-Type': mime });
        res.end(data);
    });
}

const server = http.createServer(async (req, res) => {
    // CORS preflight
    if (req.method === 'OPTIONS') {
        res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
        });
        res.end();
        return;
    }

    const url = req.url.split('?')[0];

    // API routes
    if (url === '/api/products' && req.method === 'GET') {
        const db = readDB();
        sendJSON(res, { products: db.products, discounts: db.discounts || {} });
        return;
    }

    if (url === '/api/products' && req.method === 'POST') {
        const body = await parseBody(req);
        const db = readDB();
        db.products = body.products;
        if (body.discounts !== undefined) db.discounts = body.discounts;
        writeDB(db);
        sendJSON(res, { success: true });
        return;
    }

    if (url === '/api/discounts' && req.method === 'POST') {
        const body = await parseBody(req);
        const db = readDB();
        db.discounts = body.discounts || {};
        writeDB(db);
        sendJSON(res, { success: true });
        return;
    }

    if (url === '/api/reset' && req.method === 'POST') {
        writeDB({ products: null, discounts: {} });
        sendJSON(res, { success: true });
        return;
    }

    // Static files
    let filePath = path.join(__dirname, url === '/' ? 'index.html' : url);
    filePath = path.normalize(filePath);

    // Security: prevent directory traversal
    if (!filePath.startsWith(__dirname)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }

    serveStatic(res, filePath);
});

server.listen(PORT, () => {
    initDB();
    console.log(`Server running at http://localhost:${PORT}`);
});
