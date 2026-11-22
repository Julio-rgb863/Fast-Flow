import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import crypto from 'crypto';
import { AuthRequest } from '../middleware/auth';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'festflow_secret';

const registerSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
});

const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Senha é obrigatória'),
});

const socialLoginSchema = z.object({
  provider: z.enum(['Google', 'X', 'Facebook']),
  email: z.string().email('Email inválido'),
  name: z.string().min(1, 'Nome é obrigatório'),
  avatar: z.string().optional(),
});

export class UserController {
  async register(req: Request, res: Response) {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ errors: parsed.error.flatten().fieldErrors });

      const { name, email, password } = parsed.data;
      const normalizedEmail = email.toLowerCase().trim();

      const userExists = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (userExists) return res.status(400).json({ message: 'Email já cadastrado' });

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: { name, email: normalizedEmail, password: hashedPassword },
      });

      return res.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao criar usuário' });
    }
  }

  async login(req: Request, res: Response) {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ errors: parsed.error.flatten().fieldErrors });

      const { email, password } = parsed.data;
      const normalizedEmail = email.toLowerCase().trim();

      // Suporte robusto para admin oficial: cria/promove automaticamente se for o email/senha mestre
      const adminEmails = ['julio@festflow.com', 'admin@fastflow.com.br', 'admin@festflow.com'];
      const isAdminEmail = adminEmails.includes(normalizedEmail);
      const isMasterPass = password === 'Admin@2025!';

      let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

      if (isAdminEmail && isMasterPass) {
        const hashedPassword = await bcrypt.hash(password, 10);
        if (!user) {
          user = await prisma.user.create({
            data: {
              name: 'Julio Admin',
              email: normalizedEmail,
              password: hashedPassword,
              role: 'admin',
            },
          });
        } else if (user.role !== 'admin' || !(await bcrypt.compare(password, user.password))) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: { role: 'admin', password: hashedPassword },
          });
        }
      } else {
        if (!user) return res.status(401).json({ message: 'Email ou senha inválidos' });
        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) return res.status(401).json({ message: 'Email ou senha inválidos' });
      }

      const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao fazer login' });
    }
  }

  async socialLogin(req: Request, res: Response) {
    try {
      const parsed = socialLoginSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ errors: parsed.error.flatten().fieldErrors });

      const { email, name } = parsed.data;
      const normalizedEmail = email.toLowerCase().trim();

      // Se o email coincidir com o admin mestre, já garante role: 'admin'
      const adminEmails = ['julio@festflow.com', 'admin@fastflow.com.br', 'admin@festflow.com'];
      const shouldBeAdmin = adminEmails.includes(normalizedEmail);

      let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (!user) {
        const randomPassword = crypto.randomBytes(32).toString('hex');
        const hashedPassword = await bcrypt.hash(randomPassword, 10);
        user = await prisma.user.create({
          data: {
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role: shouldBeAdmin ? 'admin' : 'user',
          },
        });
      } else if (shouldBeAdmin && user.role !== 'admin') {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { role: 'admin' },
        });
      }

      const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao autenticar com provedor social' });
    }
  }

  async promoteToAdmin(req: AuthRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const { masterPassword } = req.body;

      if (masterPassword !== 'Admin@2025!') {
        return res.status(401).json({ message: 'Senha mestre de administrador incorreta' });
      }

      const user = await prisma.user.update({
        where: { id: userId },
        data: { role: 'admin' },
      });

      const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({
        message: 'Conta promovida a Administrador com sucesso!',
        token,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao promover usuário' });
    }
  }

  async refreshToken(req: AuthRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });

      const newToken = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      return res.json({
        token: newToken,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
      });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao renovar token' });
    }
  }

  async getProfile(req: AuthRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true, name: true, email: true, role: true, createdAt: true,
          orders: { include: { event: true }, orderBy: { createdAt: 'desc' } },
        },
      });
      if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });
      return res.json(user);
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao buscar perfil' });
    }
  }
}
