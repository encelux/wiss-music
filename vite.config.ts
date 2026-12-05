import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite';
import handler from './api/index.ts';

export default defineConfig({
  plugins: [
    solid(),
    {
      name: 'api-middleware',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (req.url && (req.url === '/api' || req.url.startsWith('/api?') || req.url.startsWith('/api/'))) {
            try {
              const protocol = req.headers['x-forwarded-proto'] || 'http';
              const host = req.headers.host || 'localhost';
              const fullUrl = new URL(req.url, `${protocol}://${host}`);
              const webReq = new Request(fullUrl.toString(), {
                method: req.method,
                headers: req.headers as HeadersInit,
              });

              const webRes = await handler(webReq);
              if (webRes) {
                webRes.headers.forEach((value, key) => res.setHeader(key, value));
                res.statusCode = webRes.status;
                if (webRes.body) {
                  const reader = webRes.body.getReader();
                  while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    res.write(value);
                  }
                }
              }
              res.end();
              return;
            } catch (error) {
              console.error('Middleware API Error:', error);
              res.statusCode = 500;
              res.end(JSON.stringify({ error: 'Internal Middleware Error' }));
              return;
            }
          }
          next();
        });
      },
    },
  ],
});