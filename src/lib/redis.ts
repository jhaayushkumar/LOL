import { Redis } from '@upstash/redis';

// Singleton Redis client - prevents connection overload at scale
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export default redis;

// Redis Sorted Set key - higher score = higher rank
export const LEADERBOARD_KEY = 'leaderboard:bids';

export interface LeaderboardEntry {
  id: string;
  name: string;
  twitter?: string;
  url: string;
  message: string;
  amount: number;
}

// Fetch top N entries from leaderboard (sorted by amount desc)
export async function getLeaderboard(count = 50): Promise<LeaderboardEntry[]> {
  // @upstash/redis v2 API: zrange with rev + withScores
  const results = await redis.zrange(LEADERBOARD_KEY, 0, count - 1, {
    rev: true,
    withScores: true,
  });

  if (!results || results.length === 0) return [];

  // Results alternate: [member, score, member, score, ...]
  const entries: LeaderboardEntry[] = [];
  for (let i = 0; i < results.length; i += 2) {
    const raw = results[i] as string;
    const score = results[i + 1] as number;
    try {
      const parsed = JSON.parse(raw) as Omit<LeaderboardEntry, 'amount'>;
      entries.push({ ...parsed, amount: score });
    } catch {
      // skip corrupted entries
    }
  }

  return entries;
}

// Add or update an entry in the Redis leaderboard
export async function addToLeaderboard(entry: LeaderboardEntry): Promise<void> {
  const { amount, ...rest } = entry;
  await redis.zadd(LEADERBOARD_KEY, { score: amount, member: JSON.stringify(rest) });
}
