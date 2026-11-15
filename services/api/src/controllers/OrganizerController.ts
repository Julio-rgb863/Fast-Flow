import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class OrganizerController {
  async getDashboard(req: Request, res: Response) {
    try {
      const eventId = req.params.eventId as string;
      const event = await prisma.event.findUnique({
        where: { id: eventId },
        include: { batches: true },
      });
      if (!event) return res.status(404).json({ message: 'Evento não encontrado' });

      const [totalRevenue, totalOrders, checkedIn] = await Promise.all([
        prisma.order.aggregate({ where: { eventId, status: 'paid' }, _sum: { total: true }, _count: { _all: true } }),
        prisma.order.count({ where: { eventId } }),
        prisma.order.count({ where: { eventId, checkedIn: true } }),
      ]);

      const paidOrders = totalRevenue._count._all || 0;
      const totalAmount = totalRevenue._sum.total || 0;
      const pendingOrders = totalOrders - paidOrders;
      const conversionRate = totalOrders > 0 ? Math.round((paidOrders / totalOrders) * 100) : 0;

      return res.json({
        event: { id: event.id, name: event.name, date: event.date, status: event.status },
        revenue: totalAmount,
        totalSold: event.soldTickets,
        totalCapacity: event.totalTickets,
        occupancyRate: event.totalTickets > 0 ? Math.round((event.soldTickets / event.totalTickets) * 100) : 0,
        paidOrders,
        pendingOrders,
        checkedIn,
        conversionRate,
        batches: (event as any).batches || [],
      });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao buscar dashboard' });
    }
  }

  async getSalesChart(req: Request, res: Response) {
    try {
      const eventId = req.params.eventId as string;
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const orders = await prisma.order.findMany({
        where: { eventId, createdAt: { gte: thirtyDaysAgo }, status: { not: 'cancelled' } },
        select: { createdAt: true, total: true, quantity: true },
        orderBy: { createdAt: 'asc' },
      });

      const byDay: Record<string, { date: string; revenue: number; tickets: number; orders: number }> = {};
      orders.forEach((o) => {
        const day = o.createdAt.toISOString().slice(0, 10);
        if (!byDay[day]) byDay[day] = { date: day, revenue: 0, tickets: 0, orders: 0 };
        byDay[day].revenue += o.total;
        byDay[day].tickets += o.quantity;
        byDay[day].orders += 1;
      });

      return res.json(Object.values(byDay));
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao buscar gráfico de vendas' });
    }
  }

  async getAiInsights(req: Request, res: Response) {
    try {
      const eventId = req.params.eventId as string;
      const event = await prisma.event.findUnique({ where: { id: eventId } });
      if (!event) return res.status(404).json({ message: 'Evento não encontrado' });

      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const fourteenDaysAgo = new Date();
      fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

      const [lastWeek, prevWeek] = await Promise.all([
        prisma.order.count({ where: { eventId, createdAt: { gte: sevenDaysAgo }, status: { not: 'cancelled' } } }),
        prisma.order.count({ where: { eventId, createdAt: { gte: fourteenDaysAgo, lt: sevenDaysAgo }, status: { not: 'cancelled' } } }),
      ]);

      const occupancy = event.totalTickets > 0 ? (event.soldTickets / event.totalTickets) * 100 : 0;
      const daysToEvent = Math.max(0, Math.ceil((new Date(event.date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
      const salesTrend = prevWeek > 0 ? Math.round(((lastWeek - prevWeek) / prevWeek) * 100) : 0;

      const insights: { type: string; title: string; message: string; priority: string }[] = [];

      if (salesTrend < -20) {
        insights.push({ type: 'warning', title: 'Queda nas vendas', message: `Suas vendas caíram ${Math.abs(salesTrend)}% esta semana. Considere impulsionar nas redes sociais ou criar um cupom promocional.`, priority: 'high' });
      } else if (salesTrend > 20) {
        insights.push({ type: 'success', title: 'Vendas em alta!', message: `Suas vendas cresceram ${salesTrend}% esta semana. Considere abrir um novo lote especial ou aumentar capacidade.`, priority: 'medium' });
      }

      if (occupancy < 30 && daysToEvent < 14) {
        insights.push({ type: 'warning', title: 'Ocupação baixa', message: `Faltam ${daysToEvent} dias e apenas ${Math.round(occupancy)}% do evento foi vendido. Recomendamos uma campanha de tráfego pago urgente.`, priority: 'high' });
      } else if (occupancy > 80) {
        insights.push({ type: 'info', title: 'Quase esgotado!', message: `${Math.round(occupancy)}% dos ingressos foram vendidos. Ótimo momento para anunciar "Últimos Ingressos" nas redes sociais!`, priority: 'medium' });
      }

      if (daysToEvent <= 7 && daysToEvent > 0) {
        insights.push({ type: 'info', title: `Faltam ${daysToEvent} dias`, message: 'Momento ideal para divulgar horários dos portões, atrações principais e FAQ de entrada.', priority: 'medium' });
      }

      if (insights.length === 0) {
        insights.push({ type: 'success', title: 'Operação estável', message: 'Vendas dentro do esperado. Mantenha engajamento orgânico nas redes.', priority: 'low' });
      }

      return res.json({
        summary: { lastWeekSales: lastWeek, prevWeekSales: prevWeek, salesTrend, occupancy: Math.round(occupancy), daysToEvent },
        insights,
      });
    } catch (error) {
      return res.status(500).json({ message: 'Erro ao gerar insights' });
    }
  }
}
