import cors from 'cors';
import express from 'express';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/error';
import routes from './routes';

export function createApp() {
  const app = express();

  const corsOptions: cors.CorsOptions = env.corsOrigins.includes('*')
    ? {}
    : { origin: env.corsOrigins };

  app.disable('x-powered-by');
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'lifeos-api', timestamp: new Date().toISOString() });
  });

  app.use('/api', routes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
