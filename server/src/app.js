import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { issueCsrfToken } from './middleware/csrf.js';
import authRoutes from './routes/authRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import authorityRoutes from './routes/authorityRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import configurationRoutes from './routes/configurationRoutes.js';
import administrationRoutes from './routes/administrationRoutes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({
    origin: env.CLIENT_URL,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));
  app.use(cookieParser());
  app.use(issueCsrfToken);

  app.get('/health', (req, res) => {
    res.json({
      success: true,
      message: 'Service is healthy',
      data: {
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
      }
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/registrations', registrationRoutes);
  app.use('/api/v1', authorityRoutes);
  app.use('/api/v1/reports', reportRoutes);
  app.use('/api/v1', configurationRoutes);
  app.use('/api/v1', administrationRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
