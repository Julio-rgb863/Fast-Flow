import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Iniciando seed no Neon PostgreSQL...');

  // 1. Admin Master
  const adminPassword = await bcrypt.hash('Admin@2025!', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'julio@festflow.com' },
    update: { password: adminPassword, role: 'admin' },
    create: {
      name: 'Julio Admin',
      email: 'julio@festflow.com',
      password: adminPassword,
      role: 'admin',
    },
  });
  console.log('✅ Admin principal pronto:', admin.email);

  // 2. Evento 1: Festival Eletrônico Neon Odyssey 2026
  const existingOdyssey = await prisma.event.findFirst({ where: { name: 'Neon Odyssey Festival 2026' } });
  if (!existingOdyssey) {
    const event1 = await prisma.event.create({
      data: {
        name: 'Neon Odyssey Festival 2026',
        description: 'O maior festival de música eletrônica e artes visuais da América Latina. 3 palcos simultâneos, mais de 30 atrações internacionais e uma experiência imersiva de luzes e som de última geração.',
        date: new Date('2026-11-28T18:00:00Z'),
        endDate: new Date('2026-11-29T06:00:00Z'),
        location: 'Autódromo de Interlagos — São Paulo, SP',
        totalTickets: 12000,
        soldTickets: 3420,
        price: 180.0,
        bannerUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1600&q=80',
        category: 'Festival',
        status: 'active',
        batches: {
          create: [
            { name: 'Lote 1 — Promocional Early Bird', price: 180.0, totalQty: 2000, soldQty: 2000, sortOrder: 1, isActive: false },
            { name: 'Lote 2 — Pista Geral', price: 240.0, totalQty: 6000, soldQty: 1420, sortOrder: 2, isActive: true },
            { name: 'Lote VIP — Front Stage & Open Bar', price: 490.0, totalQty: 4000, soldQty: 850, sortOrder: 3, isActive: true },
          ],
        },
        artists: {
          create: [
            { name: 'CyberPulse', stage: 'Palco Principal (Main Stage)', startTime: new Date('2026-11-28T23:00:00Z'), photoUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=600&q=80', sortOrder: 1 },
            { name: 'Astral Echoes', stage: 'Palco Neon Dreams', startTime: new Date('2026-11-29T01:30:00Z'), photoUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=600&q=80', sortOrder: 2 },
            { name: 'Luna Wave', stage: 'Palco Underground', startTime: new Date('2026-11-29T03:00:00Z'), photoUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=600&q=80', sortOrder: 3 },
          ],
        },
        images: {
          create: [
            { url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80', caption: 'Palco Principal', sortOrder: 1 },
            { url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80', caption: 'Luzes e Pirotecnia', sortOrder: 2 },
            { url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=800&q=80', caption: 'Público Vibrante', sortOrder: 3 },
          ],
        },
        sponsors: {
          create: [
            { name: 'Heineken', tier: 'master', logoUrl: 'https://images.unsplash.com/photo-1608270586620-248524c67de9?auto=format&fit=crop&w=200&q=80', sortOrder: 1 },
            { name: 'Red Bull', tier: 'gold', logoUrl: 'https://images.unsplash.com/photo-1622543925917-763c34d1a86e?auto=format&fit=crop&w=200&q=80', sortOrder: 2 },
            { name: 'Monster Energy', tier: 'silver', logoUrl: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=200&q=80', sortOrder: 3 },
          ],
        },
      },
    });
    console.log('✅ Evento criado com lotes e artistas:', event1.name);
  }

  // 3. Evento 2: Sunset Rock Experience
  const existingRock = await prisma.event.findFirst({ where: { name: 'Sunset Rock Experience 2026' } });
  if (!existingRock) {
    const event2 = await prisma.event.create({
      data: {
        name: 'Sunset Rock Experience 2026',
        description: 'Um dia inteiro celebrando o puro rock & roll com vista panorâmica para o pôr do sol. Gastronomia artesanal, cervejarias premium e as maiores lendas do rock nacional.',
        date: new Date('2026-12-12T16:00:00Z'),
        endDate: new Date('2026-12-12T23:59:00Z'),
        location: 'Parque Ibirapuera — São Paulo, SP',
        totalTickets: 5000,
        soldTickets: 1850,
        price: 120.0,
        bannerUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1600&q=80',
        category: 'Rock',
        status: 'active',
        batches: {
          create: [
            { name: '1º Lote — Promocional', price: 120.0, totalQty: 1000, soldQty: 1000, sortOrder: 1, isActive: false },
            { name: '2º Lote — Inteira / Meia Social', price: 160.0, totalQty: 3000, soldQty: 850, sortOrder: 2, isActive: true },
            { name: 'Lote Camarote Sunset', price: 320.0, totalQty: 1000, soldQty: 220, sortOrder: 3, isActive: true },
          ],
        },
        artists: {
          create: [
            { name: 'The Wild Frequency', stage: 'Palco Sunset', startTime: new Date('2026-12-12T18:00:00Z'), photoUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=600&q=80', sortOrder: 1 },
            { name: 'Iron Mirage', stage: 'Palco Sunset', startTime: new Date('2026-12-12T21:00:00Z'), photoUrl: 'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?auto=format&fit=crop&w=600&q=80', sortOrder: 2 },
          ],
        },
      },
    });
    console.log('✅ Evento criado com lotes e artistas:', event2.name);
  }

  // 4. Ingressos de teste para o Admin poder testar a Ticket Wallet imediatamente!
  const targetEvent = await prisma.event.findFirst();
  if (targetEvent) {
    const existingOrder = await prisma.order.findFirst({ where: { userId: admin.id } });
    if (!existingOrder) {
      const order = await prisma.order.create({
        data: {
          userId: admin.id,
          eventId: targetEvent.id,
          quantity: 2,
          total: targetEvent.price * 2,
          status: 'paid',
          qrCode: 'FF-VIP-' + Math.random().toString(36).substring(2, 10).toUpperCase(),
          checkedIn: false,
        },
      });
      console.log('✅ Ingresso VIP de teste gerado para a Wallet do Admin! ID:', order.id);
    }
  }

  console.log('\n🎉 Seed finalizado com sucesso no Neon PostgreSQL!');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
