import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import crypto from 'crypto';
import { AuthRequest } from '../middleware/auth';

const prisma = new PrismaClient();

const createOrderSchema = z.object({
  eventId: z.string().uuid({ message: 'eventId inválido' }),
  quantity: z.number().int().positive({ message: 'Quantidade deve ser positiva' }),
  ticketBatchId: z.string().uuid().optional(),
});

const cancelOrderParamsSchema = z.object({
  id: z.string().uuid({ message: 'ID inválido' }),
});

export class OrderController {
  async create(req: AuthRequest, res: Response) {
    try {
      const parsed = createOrderSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ errors: parsed.error.format() });

      const { eventId, quantity, ticketBatchId } = parsed.data;
      const userId = req.userId as string;

      const order = await prisma.$transaction(async (tx) => {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) throw new Error('EVENTO_NAO_ENCONTRADO');

        let price = event.price;
        if (ticketBatchId) {
          const batch = await tx.ticketBatch.findUnique({ where: { id: ticketBatchId } });
          if (!batch || batch.eventId !== eventId) throw new Error('LOTE_INVALIDO');
          const batchAvailable = batch.totalQty - batch.soldQty;
          if (quantity > batchAvailable) throw new Error('INGRESSOS_LOTE_INSUFICIENTES');
          price = batch.price;

          await tx.ticketBatch.update({
            where: { id: ticketBatchId },
            data: { soldQty: { increment: quantity } },
          });
        } else {
          const ingressosDisponiveis = event.totalTickets - event.soldTickets;
          if (quantity > ingressosDisponiveis) throw new Error('INGRESSOS_INSUFICIENTES');
        }

        const total = price * quantity;
        const qrCode = `FF-${crypto.randomUUID()}`;

        const newOrder = await tx.order.create({
          data: {
            userId,
            eventId,
            ticketBatchId: ticketBatchId || null,
            quantity,
            total,
            qrCode,
          },
          include: { event: true, batch: true },
        });

        await tx.event.update({
          where: { id: eventId },
          data: { soldTickets: { increment: quantity } },
        });

        return newOrder;
      });

      return res.status(201).json(order);
    } catch (error: any) {
      if (error.message === 'EVENTO_NAO_ENCONTRADO') return res.status(404).json({ message: 'Evento não encontrado' });
      if (error.message === 'LOTE_INVALIDO') return res.status(400).json({ message: 'Lote selecionado inválido' });
      if (error.message === 'INGRESSOS_LOTE_INSUFICIENTES') return res.status(400).json({ message: 'Ingressos insuficientes neste lote' });
      if (error.message === 'INGRESSOS_INSUFICIENTES') return res.status(400).json({ message: 'Ingressos insuficientes no evento' });
      return res.status(500).json({ message: 'Erro ao criar pedido' });
    }
  }

  async getMyOrders(req: AuthRequest, res: Response) {
    try {
      const userId = req.userId as string;
      const orders = await prisma.order.findMany({
        where: { userId },
        include: {
          event: {
            select: {
              id: true,
              name: true,
              date: true,
              endDate: true,
              location: true,
              price: true,
              bannerUrl: true,
              category: true,
            },
          },
          batch: {
            select: {
              id: true,
              name: true,
              price: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      return res.json(orders);
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao buscar pedidos' });
    }
  }

  async cancelOrder(req: AuthRequest, res: Response) {
    try {
      const parsedParams = cancelOrderParamsSchema.safeParse(req.params);
      if (!parsedParams.success) return res.status(400).json({ errors: parsedParams.error.format() });

      const { id } = parsedParams.data;
      const userId = req.userId as string;

      await prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({ where: { id } });
        if (!order) throw new Error('PEDIDO_NAO_ENCONTRADO');
        if (order.userId !== userId) throw new Error('SEM_PERMISSAO');
        if (order.status === 'cancelled') throw new Error('JA_CANCELADO');

        await tx.order.update({ where: { id }, data: { status: 'cancelled' } });
        await tx.event.update({
          where: { id: order.eventId },
          data: { soldTickets: { decrement: order.quantity } },
        });

        if (order.ticketBatchId) {
          await tx.ticketBatch.update({
            where: { id: order.ticketBatchId },
            data: { soldQty: { decrement: order.quantity } },
          });
        }
      });

      return res.json({ message: 'Pedido cancelado com sucesso' });
    } catch (error: any) {
      if (error.message === 'PEDIDO_NAO_ENCONTRADO') return res.status(404).json({ message: 'Pedido não encontrado' });
      if (error.message === 'SEM_PERMISSAO') return res.status(403).json({ message: 'Sem permissão para cancelar este pedido' });
      if (error.message === 'JA_CANCELADO') return res.status(400).json({ message: 'Pedido já foi cancelado' });
      return res.status(500).json({ message: 'Erro ao cancelar pedido' });
    }
  }

  async validateTicket(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const order = await prisma.order.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, name: true, email: true } },
          event: { select: { id: true, name: true, date: true, location: true } },
          batch: true,
        },
      });

      if (!order) {
        return res.status(404).json({ valid: false, message: 'Ingresso não encontrado' });
      }

      if (order.status === 'cancelled') {
        return res.status(400).json({ valid: false, message: 'Ingresso cancelado', status: order.status });
      }

      if (order.checkedIn) {
        return res.status(400).json({ valid: false, message: 'Ingresso já utilizado', checkedInAt: order.checkedInAt, status: 'used' });
      }

      return res.json({
        valid: true,
        message: 'Ingresso válido',
        ticket: {
          orderId: order.id,
          qrCode: order.qrCode,
          status: order.status,
          checkedIn: order.checkedIn,
          quantity: order.quantity,
          customer: order.user.name,
          event: order.event.name,
          date: order.event.date,
          location: order.event.location,
          batchName: order.batch?.name || 'Geral',
        },
      });
    } catch (error) {
      return res.status(500).json({ valid: false, message: 'Erro ao validar ingresso' });
    }
  }
}
