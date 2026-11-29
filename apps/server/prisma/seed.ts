import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Score Ocean...');

  // Super admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@scoreocean.com' },
    update: {},
    create: {
      name: 'Super Admin',
      email: 'admin@scoreocean.com',
      passwordHash: await bcrypt.hash('Admin@1234', 12),
      role: 'SUPER_ADMIN',
      isVerified: true,
    },
  });

  // Auctioneer
  const auctioneer = await prisma.user.upsert({
    where: { email: 'auctioneer@scoreocean.com' },
    update: {},
    create: {
      name: 'Demo Auctioneer',
      email: 'auctioneer@scoreocean.com',
      passwordHash: await bcrypt.hash('Auction@1234', 12),
      role: 'AUCTIONEER',
      isVerified: true,
    },
  });

  // Tournament
  const tournament = await prisma.tournament.upsert({
    where: { id: 'demo-tournament-001' },
    update: {},
    create: {
      id: 'demo-tournament-001',
      name: 'Score Ocean Premier League 2026',
      sport: 'Cricket',
      format: 'LEAGUE',
      city: 'Mumbai',
      state: 'Maharashtra',
      startDate: new Date('2026-12-01'),
      endDate: new Date('2026-12-31'),
      registrationFee: 0,
      prizePool: 500000,
      currencyUnit: '₹',
      status: 'REGISTRATION_OPEN',
      createdById: admin.id,
    },
  });

  // Auction
  const auctionSettings = {
    purseTotal: 10000000,
    currencyUnit: '₹',
    currencyLabel: 'Rupees',
    baseBid: 100000,
    bidIncrement: 100000,
    minPlayersPerTeam: 11,
    maxPlayersPerTeam: 25,
    bidTimerSeconds: 30,
    unsoldRounds: 1,
    playerSelectionMethod: 'SEQUENTIAL',
    bidMode: 'REALTIME',
    autoAdvance: false,
    allowRTIOverride: false,
  };

  const auction = await prisma.auction.upsert({
    where: { publicCode: 'SOPL-2026' },
    update: {},
    create: {
      tournamentId: tournament.id,
      name: 'SOPL 2026 Player Auction',
      sport: 'Cricket',
      mode: 'TRIAL',
      status: 'DRAFT',
      publicCode: 'SOPL-2026',
      settings: auctionSettings,
      createdById: admin.id,
    },
  });

  // Categories
  const categories = await Promise.all([
    prisma.playerCategory.upsert({
      where: { id: 'cat-platinum' },
      update: {},
      create: {
        id: 'cat-platinum',
        auctionId: auction.id,
        name: 'Platinum',
        color: '#E5E4E2',
        baseBid: 2000000,
        bidIncrement: 200000,
        sortOrder: 1,
      },
    }),
    prisma.playerCategory.upsert({
      where: { id: 'cat-gold' },
      update: {},
      create: {
        id: 'cat-gold',
        auctionId: auction.id,
        name: 'Gold',
        color: '#FFD700',
        baseBid: 1000000,
        bidIncrement: 100000,
        sortOrder: 2,
      },
    }),
    prisma.playerCategory.upsert({
      where: { id: 'cat-silver' },
      update: {},
      create: {
        id: 'cat-silver',
        auctionId: auction.id,
        name: 'Silver',
        color: '#C0C0C0',
        baseBid: 500000,
        bidIncrement: 50000,
        sortOrder: 3,
      },
    }),
  ]);

  // Sample players
  const playerData = [
    { name: 'Rohit Sharma', role: 'Batsman', categoryId: 'cat-platinum', country: 'India', baseBid: 2000000, stats: { matches: 243, runs: 9205, avg: 48.95, sr: 139.1 } },
    { name: 'Jasprit Bumrah', role: 'Bowler', categoryId: 'cat-platinum', country: 'India', baseBid: 2000000, stats: { matches: 120, wickets: 145, eco: 7.4, avg: 24.1 } },
    { name: 'Virat Kohli', role: 'Batsman', categoryId: 'cat-platinum', country: 'India', baseBid: 2000000, stats: { matches: 275, runs: 12169, avg: 52.73, sr: 136.6 } },
    { name: 'Rashid Khan', role: 'All-rounder', categoryId: 'cat-gold', country: 'Afghanistan', isOverseas: true, baseBid: 1500000, stats: { matches: 100, wickets: 112, eco: 6.33 } },
    { name: 'AB de Villiers', role: 'Batsman', categoryId: 'cat-gold', country: 'South Africa', isOverseas: true, baseBid: 1500000, stats: { matches: 184, runs: 5162, avg: 39.7, sr: 158.4 } },
    { name: 'Hardik Pandya', role: 'All-rounder', categoryId: 'cat-gold', country: 'India', baseBid: 1000000, stats: { matches: 125, runs: 2321, wickets: 69 } },
    { name: 'Rishabh Pant', role: 'Wicket-keeper Batsman', categoryId: 'cat-silver', country: 'India', baseBid: 500000, stats: { matches: 98, runs: 2454, avg: 32.1 } },
    { name: 'Yuzvendra Chahal', role: 'Bowler', categoryId: 'cat-silver', country: 'India', baseBid: 500000, stats: { matches: 131, wickets: 166, eco: 7.63 } },
  ];

  for (const p of playerData) {
    await prisma.auctionPlayer.upsert({
      where: { id: `player-${p.name.replace(/\s/g, '-').toLowerCase()}` },
      update: {},
      create: {
        id: `player-${p.name.replace(/\s/g, '-').toLowerCase()}`,
        auctionId: auction.id,
        categoryId: p.categoryId,
        name: p.name,
        sport: 'Cricket',
        role: p.role,
        country: p.country,
        isOverseas: (p as any).isOverseas ?? false,
        baseBid: p.baseBid,
        stats: p.stats,
      },
    });
  }

  // Teams
  const teamData = [
    { name: 'Mumbai Mavericks', shortName: 'MM', color: '#1E3A8A' },
    { name: 'Delhi Dynamos', shortName: 'DD', color: '#DC2626' },
    { name: 'Chennai Cheetahs', shortName: 'CC', color: '#D97706' },
    { name: 'Kolkata Knights', shortName: 'KK', color: '#7C3AED' },
  ];

  for (const t of teamData) {
    await prisma.team.upsert({
      where: { id: `team-${t.shortName.toLowerCase()}` },
      update: {},
      create: {
        id: `team-${t.shortName.toLowerCase()}`,
        auctionId: auction.id,
        tournamentId: tournament.id,
        name: t.name,
        shortName: t.shortName,
        color: t.color,
        purseTotal: 10000000,
        purseSpent: 0,
        purseRemaining: 10000000,
      },
    });
  }

  console.log('✅ Seed complete!');
  console.log(`\n📋 Demo credentials:`);
  console.log(`  Admin:      admin@scoreocean.com / Admin@1234`);
  console.log(`  Auctioneer: auctioneer@scoreocean.com / Auction@1234`);
  console.log(`\n🔗 Demo auction public code: SOPL-2026`);
  console.log(`  Spectator: http://localhost:3000/live/SOPL-2026`);
  console.log(`  Overlay:   http://localhost:3000/overlay/SOPL-2026`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
