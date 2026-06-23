import { defineConfig } from 'vite';
import handler from './api/index';

export default defineConfig({
  plugins: [
    {
      name: 'api-middleware',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (req.url && (req.url.startsWith('/api') || req.url.startsWith('/api/'))) {
            try {
              // Construct a full URL for the Web Request object
              const protocol = req.headers['x-forwarded-proto'] || 'http';
              const host = req.headers.host || 'localhost';
              const fullUrl = new URL(req.url, `${protocol}://${host}`);
              
              // Create a Web standard Request from Node's req
              const webReq = new Request(fullUrl.toString(), {
                method: req.method,
                headers: req.headers as HeadersInit,
              });

              // Call the existing API handler
              const webRes = await handler(webReq);

              // Copy headers back to Node's res
              webRes.headers.forEach((value, key) => {
                res.setHeader(key, value);
              });

              res.statusCode = webRes.status;
              
              // Stream the response body back to Node's res
              if (webRes.body) {
                const reader = webRes.body.getReader();
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  res.write(value);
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
      }
    }
  ]
});
