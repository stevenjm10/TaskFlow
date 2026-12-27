// Starts the server in production mode; "NODE_ENV=production node ..." does not work on Windows.
process.env.NODE_ENV = 'production';
await import('../server.mjs');
