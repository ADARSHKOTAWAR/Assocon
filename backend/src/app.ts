import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import authRoutes from './routes/auth.routes.js';
import associationRoutes from './routes/association.routes.js';
import platformRoutes from './routes/platform.routes.js';

const app = express();

// Configure CORS
app.use(cors({
  origin: '*', // Allow all origins for MVP testing
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parser
app.use(express.json());

// Global Rate Limiting for API protection
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100, // Limit each IP to 100 requests per window
  message: { error: 'Too many requests from this IP, please try again after 15 minutes.' }
});
app.use('/api/', limiter);

// Map routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/associations', associationRoutes);
app.use('/api/v1/platform', platformRoutes);

// Base route
app.get('/', (req, res) => {
  res.json({ message: 'ASSOCON Onboarding API is running.' });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error.' });
});

export default app;
