import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import RepositoryHealthHistory from './models/RepositoryHealthHistory.js';

import repositoryHealthRoutes from './routes/repositoryHealth.routes.js';
import authRoutes from './routes/auth.routes.js';
import repositoryRoutes from './routes/repository.routes.js';
import pullRequestRoutes from './routes/pullRequest.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';

dotenv.config();

const app = express();

const isProduction = process.env.NODE_ENV === 'production';

const PORT = process.env.PORT || 5000;

const CLIENT_URL =
  process.env.CLIENT_URL || 'http://127.0.0.1:5173';

const SESSION_SECRET = process.env.SESSION_SECRET;

if (!SESSION_SECRET) {
  throw new Error('SESSION_SECRET is missing from environment variables');
}

app.set('trust proxy', isProduction ? 1 : false);

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json());

const startServer = async () => {
  try {
    await connectDB();

    await RepositoryHealthHistory.createIndexes();

    console.log(
      '[Database] Repository health history indexes verified successfully'
    );

    const mongoClient = mongoose.connection.getClient();

    const sessionStore = MongoStore.create({
      client: mongoClient,
      collectionName: 'sessions',
      ttl: 10 * 60,
    });

    app.use(
      session({
        name: 'ai_pr_session',
        secret: SESSION_SECRET,
        store: sessionStore,
        resave: false,
        saveUninitialized: false,
        proxy: isProduction,
        cookie: {
          httpOnly: true,
          secure: isProduction,
          sameSite: isProduction ? 'none' : 'lax',
          maxAge: 10 * 60 * 1000,
        },
      })
    );

    app.use('/api/repository-health', repositoryHealthRoutes);
    app.use('/api/auth', authRoutes);
    app.use('/api/repositories', repositoryRoutes);
    app.use('/api/pull-requests', pullRequestRoutes);
    app.use('/api/analytics', analyticsRoutes);

    app.get('/api/health', (_req, res) => {
      res.status(200).json({
        success: true,
        message: 'AI PR Intelligence System API is running',
      });
    });

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(
        `Environment: ${isProduction ? 'production' : 'development'}`
      );
    });
  } catch (error) {
    console.error('Server startup failed:', error);
    process.exit(1);
  }
};

startServer();
