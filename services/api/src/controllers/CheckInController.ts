import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const prisma = new PrismaClient();

export class CheckInController {
  async scan(req: AuthRequest, res: Response) {
    try {
      const { qrCode } = req.body;
      if (!qrCode) return res.status(400).json({ valid: false, message: 'QR Code não informado' });

      const order = await prisma.order.findUnique({
        where: { qrCode: String(qrCode) },
        include: {
          user: { select: { id: true, name: true, email: true } },
          event: { select: { id: true, name: true, date: true, location: true } },
        },
      });

      if (!order) return res.status(404).json({ valid: false, message: 'Ingresso não encontrado' });
      if (order.status === 'cancelled') return res.status(400).json({ valid: false, message: 'Ingresso cancelado', status: 'cancelled' });
      if (order.checkedIn) return res.status(400).json({ valid: false, message: 'Ingresso já utilizado', checkedInAt: order.checkedInAt, status: 'used' });

      const operatorId = (req.userId as string) || null;

      await prisma.$transaction([
        prisma.order.update({ where: { id: order.id }, data: { checkedIn: true, checkedInAt: new Date() } }),
        prisma.checkIn.create({ data: { orderId: order.id, operatorId } }),
      ]);

      return res.json({
        valid: true,
        message: 'Entrada confirmada!',
        ticket: {
          orderId: order.id,
          customer: order.user.name,
          email: order.user.email,
          event: order.event.name,
          date: order.event.date,
          location: order.event.location,
          quantity: order.quantity,
        },
      });
    } catch (error) {
      return res.status(500).json({ valid: false, message: 'Erro ao validar ingresso' });
    }
  }

  async getHistory(req: Request, res: Response) {
    try {
      const eventId = req.params.eventId as string;
      const checkIns = await prisma.checkIn.findMany({
        where: { order: { eventId } },
        include: {
          order: {
            include: {
              user: { select: { name: true, email: true } },
              event: { select: { name: true } },
            },
          },
          operator: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      return res.json(checkIns);
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao buscar histórico' });
    }
  }

  async getStats(req: Request, res: Response) {
    try {
      const eventId = req.params.eventId as string;
      const [totalOrders, checkedInOrders, totalCheckIns] = await Promise.all([
        prisma.order.count({ where: { eventId, status: { not: 'cancelled' } } }),
        prisma.order.count({ where: { eventId, checkedIn: true } }),
        prisma.checkIn.count({ where: { order: { eventId } } }),
      ]);
      return res.json({
        totalOrders,
        checkedInOrders,
        totalCheckIns,
        presenceRate: totalOrders > 0 ? Math.round((checkedInOrders / totalOrders) * 100) : 0,
      });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao buscar estatísticas' });
    }
  }
}
