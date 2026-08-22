'use client';

import { motion } from 'framer-motion';
import { Crown, ArrowUpRight, TrendingUp, DollarSign } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import CheckoutModal from '@/components/CheckoutModal';

interface BidEntry {
  id: string;
  name: string;
  twitter?: string;
  url: string;
  message: string;
  amount: number;
}

export default function Home() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [leaderboard, setLeaderboard] = useState<BidEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch('/api/leaderboard');
      const data = await res.json();
      setLeaderboard(data.leaderboard || []);
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
    // Poll every 15 seconds to keep leaderboard fresh without websockets
    const interval = setInterval(fetchLeaderboard, 15000);
    return () => clearInterval(interval);
  }, [fetchLeaderboard]);

  const currentTopBid = leaderboard[0]?.amount ?? 0;

  return (
    <main className="min-h-screen bg-black text-white relative overflow-hidden flex flex-col items-center">
      {/* Background glow effects */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple-600/20 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/20 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-4xl px-6 py-20 z-10 flex flex-col items-center">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-sm mb-6 text-zinc-300">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            Live leaderboard — updates every 15s
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 bg-gradient-to-br from-white to-white/40 bg-clip-text text-transparent">
            King of the Hill
          </h1>
          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto">
            Pay to feature your link. The highest bidder owns the #1 spot.
            Will you let them outbid you?
          </p>
          {currentTopBid > 0 && (
            <p className="mt-3 text-zinc-500 text-sm">
              Current top bid: <span className="text-amber-400 font-bold">${currentTopBid}</span>
            </p>
          )}

          <button
            id="open-bid-modal"
            onClick={() => setIsModalOpen(true)}
            className="mt-8 px-8 py-4 rounded-full bg-white text-black font-bold text-lg hover:bg-zinc-200 transition-transform active:scale-95 flex items-center gap-2 mx-auto"
          >
            <DollarSign className="w-5 h-5" />
            Outbid the King
          </button>
        </motion.div>

        {/* Leaderboard */}
        <div className="w-full space-y-4">
          <div className="flex items-center justify-between px-4 text-sm font-medium text-zinc-500 uppercase tracking-wider mb-2">
            <span>Rank & Degen</span>
            <span>Flex Amount</span>
          </div>

          {loading ? (
            // Loading skeleton
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-20 rounded-2xl bg-white/5 border border-white/10 animate-pulse" />
            ))
          ) : leaderboard.length === 0 ? (
            <div className="text-center py-20 text-zinc-600">
              <p className="text-4xl mb-4">👑</p>
              <p className="text-xl font-bold text-zinc-400">The throne is empty.</p>
              <p className="mt-2">Be the first king — bid any amount!</p>
            </div>
          ) : (
            leaderboard.map((item, index) => (
              <LeaderboardRow key={item.id} item={item} rank={index + 1} />
            ))
          )}
        </div>

        {/* Footer */}
        <p className="mt-16 text-zinc-700 text-sm text-center">
          Payments powered by Razorpay 🔒 · Leaderboard updates every 15s
        </p>
      </div>

      <CheckoutModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          fetchLeaderboard();
          setIsModalOpen(false);
        }}
        currentTopBid={currentTopBid}
      />
    </main>
  );
}

function LeaderboardRow({ item, rank }: { item: BidEntry; rank: number }) {
  const isKing = rank === 1;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: rank * 0.05 }}
      className={`group relative flex items-center justify-between p-4 md:p-6 rounded-2xl border transition-all hover:scale-[1.01] ${
        isKing
          ? 'bg-gradient-to-r from-amber-500/10 to-orange-500/10 border-amber-500/30 shadow-[0_0_30px_rgba(245,158,11,0.15)]'
          : 'bg-white/5 border-white/10 hover:bg-white/10'
      }`}
    >
      <div className="flex items-center gap-4 md:gap-6">
        <div
          className={`flex items-center justify-center w-10 h-10 rounded-full font-bold text-lg shrink-0 ${
            isKing
              ? 'bg-amber-500 text-black shadow-[0_0_15px_rgba(245,158,11,0.5)]'
              : 'bg-white/10 text-zinc-400'
          }`}
        >
          {isKing ? <Crown className="w-5 h-5" /> : rank}
        </div>

        <div className="min-w-0">
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-lg font-bold text-white hover:underline decoration-white/30 underline-offset-4 truncate max-w-[200px] md:max-w-sm"
          >
            {item.name}
            {item.twitter && (
              <span className="text-zinc-500 text-sm font-normal">@{item.twitter}</span>
            )}
            <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition-colors shrink-0" />
          </a>
          <p className={`text-sm mt-0.5 truncate max-w-[200px] md:max-w-sm ${isKing ? 'text-amber-200/80' : 'text-zinc-500'}`}>
            "{item.message}"
          </p>
        </div>
      </div>

      <div className="flex flex-col items-end shrink-0 ml-4">
        <div className={`text-xl md:text-2xl font-black tracking-tight ${isKing ? 'text-amber-400' : 'text-white'}`}>
          ${item.amount.toLocaleString()}
        </div>
        {isKing && (
          <div className="text-xs font-medium text-amber-500/80 uppercase tracking-widest mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Current King
          </div>
        )}
      </div>
    </motion.div>
  );
}
