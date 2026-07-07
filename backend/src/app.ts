import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import importRoutes from './routes/importRoutes';

dotenv.config();

const app = express();

// Configure CORS middleware
app.use(cors({
  origin: '*', // Allow all origins in dev
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
}));

// Setup JSON body limits
app.use(express.json({ limit: '10mb' }));

// Mount CRM Import routes
app.use('/api', importRoutes);

export default app;
