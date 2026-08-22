import { NextResponse } from 'next/server';
import { getLeaderboard, addToLeaderboard } from '@/lib/redis';
import prisma from '@/lib/prisma';

// This is a dynamic route - always fetches fresh data
export const dynamic = 'force-dynamic';

// GET /api/leaderboard
export async function GET() {
  try {
    let leaderboard = await getLeaderboard(50);

    // If Redis is empty (cold start / cache miss), seed from Postgres
    if (leaderboard.length === 0) {
      const dbBids = await prisma.bid.findMany({
        where: { status: 'paid' },
        orderBy: { amount: 'desc' },
        take: 50,
      });

      if (dbBids.length > 0) {
        // Re-populate Redis from Postgres
        for (const bid of dbBids) {
          await addToLeaderboard({
            id: bid.id,
            name: bid.name,
            twitter: bid.twitter || undefined,
            url: bid.url,
            message: bid.message,
            amount: bid.amount,
          });
        }

        leaderboard = dbBids.map((b) => ({
          id: b.id,
          name: b.name,
          twitter: b.twitter || undefined,
          url: b.url,
          message: b.message,
          amount: b.amount,
        }));
      }
    }

    return NextResponse.json({ leaderboard });
  } catch (err) {
    console.error('[leaderboard] Error:', err);
    return NextResponse.json({ leaderboard: [] });
  }
}
