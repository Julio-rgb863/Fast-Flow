import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import hpp from 'hpp';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import logger from './logger';
import eventsRouter from './routes/events';
import usersRouter from './routes/users';
import ordersRouter from './routes/orders';
import paymentsRouter from './routes/payments';
import stripeRouter from './routes/stripe';
import adminRouter from './routes/admin';
import batchesRouter from './routes/batches';
import checkinRouter from './routes/checkin';
import organizerRouter from './routes/organizer';

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

app.set('trust proxy', 1);
app.use(helmet());

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  process.env.CLIENT_URL,
].filter(Boolean) as string[];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const isAllowed = allowedOrigins.some((allowed) => origin === allowed || origin.startsWith(allowed)) ||
                      origin.endsWith('.vercel.app') ||
                      origin.endsWith('.pages.dev');
    if (isAllowed) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  credentials: true,
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { message: 'Muitas requisições, tente novamente em 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: 'Muitas tentativas de login, tente novamente em 15 minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(hpp());
app.use(express.json({ limit: '10kb' }));

app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} — IP: ${req.ip}`);
  next();
});

app.get('/', (req, res) => {
  res.json({ message: 'FastFlow API rodando!', version: '3.0.0' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/users', authLimiter, usersRouter);
app.use('/events', eventsRouter);
app.use('/orders', ordersRouter);
app.use('/payments', paymentsRouter);
app.use('/stripe', stripeRouter);
app.use('/admin', adminRouter);
app.use('/batches', batchesRouter);
app.use('/checkin', checkinRouter);
app.use('/organizer', organizerRouter);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error(`Erro: ${err.message} — ${req.method} ${req.path}`);
  res.status(500).json({ message: 'Erro interno do servidor' });
});

async function ensureAdminUser() {
  try {
    const adminEmail = 'julio@festflow.com';
    const adminPass = 'Admin@2025!';
    const hashedPassword = await bcrypt.hash(adminPass, 10);

    const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
    if (!existing) {
      await prisma.user.create({
        data: {
          name: 'Julio Admin',
          email: adminEmail,
          password: hashedPassword,
          role: 'admin',
        },
      });
      logger.info(`✅ Admin principal criado no startup: ${adminEmail}`);
    } else if (existing.role !== 'admin') {
      await prisma.user.update({
        where: { id: existing.id },
        data: { role: 'admin', password: hashedPassword },
      });
      logger.info(`✅ Admin principal atualizado no startup: ${adminEmail}`);
    }
  } catch (err: any) {
    logger.error('Erro ao verificar admin no startup: ' + err?.message);
  }
}

app.listen(PORT, async () => {
  logger.info(`Servidor rodando na porta ${PORT}`);
  await ensureAdminUser();
});
