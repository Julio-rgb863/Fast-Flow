import { Request, Response } from 'express';
import { MercadoPagoConfig, Payment, Preference } from 'mercadopago';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth';

const prisma = new PrismaClient();

export class PaymentController {
  private getClient() {
    return new MercadoPagoConfig({
      accessToken: process.env.MP_ACCESS_TOKEN || '',
    });
  }

  createPixPayment = async (req: AuthRequest, res: Response) => {
    try {
      const { orderId } = req.body;
      const userId = req.userId as string;

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { event: true, user: true },
      });

      if (!order) return res.status(404).json({ message: 'Pedido não encontrado' });
      if (order.userId !== userId) return res.status(403).json({ message: 'Sem permissão' });
      if (order.status !== 'pending') return res.status(400).json({ message: 'Pedido já processado' });

      const client = this.getClient();
      const payment = new Payment(client);

      const result = await payment.create({
        body: {
          transaction_amount: order.total,
          description: `FastFlow - ${order.event.name} (${order.quantity} ingresso(s))`,
          payment_method_id: 'pix',
          external_reference: order.id,
          payer: {
            email: order.user.email || 'customer@fastflow.com.br',
            first_name: order.user.name,
          },
        },
      });

      return res.status(201).json({
        paymentId: result.id,
        status: result.status,
        qrCode: result.point_of_interaction?.transaction_data?.qr_code,
        qrCodeBase64: result.point_of_interaction?.transaction_data?.qr_code_base64,
        expiresAt: result.date_of_expiration,
      });
    } catch (error: any) {
      console.log('Erro MP Pix:', error?.message || error);
      return res.status(500).json({ message: 'Erro ao criar pagamento Pix', error: error?.message });
    }
  };

  createPreference = async (req: AuthRequest, res: Response) => {
    try {
      const { orderId } = req.body;
      const userId = req.userId as string;

      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { event: true, user: true },
      });

      if (!order) return res.status(404).json({ message: 'Pedido não encontrado' });
      if (order.userId !== userId) return res.status(403).json({ message: 'Sem permissão' });

      const client = this.getClient();
      const preference = new Preference(client);

      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

      const result = await preference.create({
        body: {
          items: [
            {
              id: order.id,
              title: `FastFlow: ${order.event.name}`,
              quantity: order.quantity,
              unit_price: order.total / order.quantity,
              currency_id: 'BRL',
            },
          ],
          payer: {
            name: order.user.name,
            email: order.user.email,
          },
          external_reference: order.id,
          back_urls: {
            success: `${clientUrl}/payment/success?orderId=${order.id}`,
            failure: `${clientUrl}/payment/cancel?orderId=${order.id}`,
            pending: `${clientUrl}/payment/success?orderId=${order.id}`,
          },
          auto_return: 'approved',
          payment_methods: {
            installments: 12,
          },
        },
      });

      return res.json({
        id: result.id,
        initPoint: result.init_point,
        sandboxInitPoint: result.sandbox_init_point,
      });
    } catch (error: any) {
      console.log('Erro MP Preference:', error?.message || error);
      return res.status(500).json({ message: 'Erro ao criar preferência de pagamento', error: error?.message });
    }
  };

  checkPaymentStatus = async (req: AuthRequest, res: Response) => {
    try {
      const client = this.getClient();
      const payment = new Payment(client);

      const { paymentId } = req.params;
      const paymentIdValue = Array.isArray(paymentId) ? paymentId[0] : paymentId;

      if (!paymentIdValue) {
        return res.status(400).json({ message: 'Pagamento não informado' });
      }

      const result = await payment.get({ id: paymentIdValue });

      if (result.status === 'approved') {
        const orderId = result.external_reference;
        if (orderId) {
          await prisma.order.update({
            where: { id: orderId },
            data: { status: 'paid' },
          });
        }
      }

      return res.json({ status: result.status });
    } catch (error: any) {
      console.log('Erro MP status:', error?.message || error);
      return res.status(500).json({ message: 'Erro ao verificar pagamento', error: error?.message });
    }
  };

  webhook = async (req: Request, res: Response) => {
    try {
      const { type, data } = req.body;
      if (type === 'payment' && data?.id) {
        const client = this.getClient();
        const payment = new Payment(client);
        const result = await payment.get({ id: data.id });
        if (result.status === 'approved' && result.external_reference) {
          await prisma.order.update({
            where: { id: result.external_reference },
            data: { status: 'paid' },
          });
        }
      }
      return res.status(200).send('OK');
    } catch (error) {
      return res.status(200).send('OK');
    }
  };
}
