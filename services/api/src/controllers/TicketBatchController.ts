import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const prisma = new PrismaClient();

const createBatchSchema = z.object({
  eventId: z.string().uuid(),
  name: z.string().min(1),
  price: z.number().positive(),
  totalQty: z.number().int().positive(),
  sortOrder: z.number().int().optional().default(0),
});

const updateBatchSchema = createBatchSchema.partial().omit({ eventId: true });

export class TicketBatchController {
  async create(req: Request, res: Response) {
    try {
      const parsed = createBatchSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ errors: parsed.error.flatten().fieldErrors });
      const batch = await prisma.ticketBatch.create({ data: parsed.data });
      return res.status(201).json(batch);
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao criar lote' });
    }
  }

  async getByEvent(req: Request, res: Response) {
    try {
      const eventId = req.params.eventId as string;
      const batches = await prisma.ticketBatch.findMany({
        where: { eventId },
        orderBy: { sortOrder: 'asc' },
      });
      return res.json(batches);
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao buscar lotes' });
    }
  }

  async getActiveBatch(req: Request, res: Response) {
    try {
      const eventId = req.params.eventId as string;
      const batch = await prisma.ticketBatch.findFirst({
        where: {
          eventId,
          isActive: true,
        },
        orderBy: { sortOrder: 'asc' },
      });
      if (!batch) return res.status(404).json({ message: 'Nenhum lote ativo' });

      if (batch.soldQty >= batch.totalQty) {
        await prisma.ticketBatch.update({ where: { id: batch.id }, data: { isActive: false } });
        const nextBatch = await prisma.ticketBatch.findFirst({
          where: { eventId, isActive: false, sortOrder: { gt: batch.sortOrder } },
          orderBy: { sortOrder: 'asc' },
        });
        if (nextBatch) {
          const updated = await prisma.ticketBatch.update({
            where: { id: nextBatch.id },
            data: { isActive: true },
          });
          return res.json(updated);
        }
        return res.status(400).json({ message: 'Todos os lotes esgotados' });
      }

      return res.json(batch);
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao buscar lote ativo' });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const parsed = updateBatchSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ errors: parsed.error.flatten().fieldErrors });
      const batch = await prisma.ticketBatch.update({ where: { id }, data: parsed.data });
      return res.json(batch);
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao atualizar lote' });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      await prisma.ticketBatch.delete({ where: { id } });
      return res.json({ message: 'Lote removido com sucesso' });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao remover lote' });
    }
  }
}
