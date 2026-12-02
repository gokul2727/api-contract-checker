'use strict';

// A tiny demo bookshop API. It implements version 2 of the contract in specs/bookshop-v2.json.
// All data is made up.

const http = require('node:http');

function createServer() {
  const books = [
    { id: 1, title: 'The Test Pyramid', author: 'A. Writer', price: '399.00', rating: 4.5 },
    { id: 2, title: 'Reliable APIs', author: 'B. Author', price: '549.00', rating: 4.1 }
  ];
  const authors = [
    { id: 1, name: 'A. Writer' },
    { id: 2, name: 'B. Author' }
  ];
  let nextId = 3;

  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const send = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(body === undefined ? '' : JSON.stringify(body));
    };
    const readBody = () =>
      new Promise((resolve) => {
        let data = '';
        req.on('data', (chunk) => (data += chunk));
        req.on('end', () => {
          try { resolve(JSON.parse(data || '{}')); } catch { resolve(null); }
        });
      });

    const bookMatch = url.pathname.match(/^\/books\/(\d+)$/);
    const reviewMatch = url.pathname.match(/^\/books\/(\d+)\/reviews$/);

    if (req.method === 'GET' && url.pathname === '/health') return send(200, { status: 'ok' });

    if (req.method === 'GET' && url.pathname === '/books') {
      if (!url.searchParams.get('region')) return send(400, { error: 'region is required' });
      return send(200, books);
    }

    if (req.method === 'POST' && url.pathname === '/books') {
      return readBody().then((body) => {
        const missing = ['title', 'author', 'price', 'isbn'].filter((f) => !body || body[f] === undefined);
        if (missing.length) return send(400, { error: `missing: ${missing.join(', ')}` });
        const book = { id: nextId++, title: body.title, author: body.author, price: String(body.price) };
        books.push(book);
        return send(201, book);
      });
    }

    if (req.method === 'GET' && bookMatch) {
      const book = books.find((b) => b.id === Number(bookMatch[1]));
      return book ? send(200, book) : send(404, { error: 'not found' });
    }

    if (req.method === 'GET' && reviewMatch) return send(200, [{ stars: 5 }]);

    if (req.method === 'GET' && url.pathname === '/authors') return send(200, authors);

    return send(404, { error: 'not found' });
  });
}

module.exports = { createServer };

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, () => console.log(`Demo API listening on http://localhost:${port}`));
}
