'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, DollarSign, Loader2 } from 'lucide-react';
import { useState } from 'react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  currentTopBid: number;
}

// Razorpay types
declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (document.getElementById('razorpay-script')) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.id = 'razorpay-script';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutModal({ isOpen, onClose, onSuccess, currentTopBid }: CheckoutModalProps) {
  const [amount, setAmount] = useState(currentTopBid + 1);
  const [name, setName] = useState('');
  const [twitter, setTwitter] = useState('');
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (amount <= currentTopBid) {
      setError(`You must bid more than $${currentTopBid} to take the top spot!`);
      return;
    }

    setLoading(true);
    try {
      // Step 1: Load Razorpay JS SDK
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError('Failed to load Razorpay. Please try again.');
        setLoading(false);
        return;
      }

      // Step 2: Create a Razorpay order from our backend
      const orderRes = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, name, twitter, url, message }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        setError(orderData.error || 'Something went wrong');
        setLoading(false);
        return;
      }

      // Step 3: Open Razorpay popup
      const rzp = new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: 'INR',
        name: 'King of the Hill 👑',
        description: `Flex $${amount} and claim the top spot`,
        order_id: orderData.orderId,
        handler: async (response: Record<string, string>) => {
          // Step 4: Verify payment on our backend and update leaderboard
          const verifyRes = await fetch('/api/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...response,
              name,
              twitter,
              url,
              message,
              amount,
            }),
          });

          if (verifyRes.ok) {
            onSuccess();
            onClose();
          } else {
            setError('Payment verification failed. Contact support.');
          }
        },
        prefill: { name, contact: '' },
        theme: { color: '#ffffff', backdrop_color: '#000000' },
        modal: { ondismiss: () => setLoading(false) },
      });

      rzp.open();
    } catch (err) {
      console.error(err);
      setError('Unexpected error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-3xl p-6 md:p-8 shadow-2xl overflow-hidden"
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-2xl font-bold mb-1 text-white">💸 Outbid the King</h2>
            <p className="text-zinc-400 mb-6 text-sm">
              Current top bid is <strong className="text-amber-500">${currentTopBid}</strong>. 
              Bid higher to steal the throne.
            </p>

            <form className="space-y-4" onSubmit={handleSubmit}>
              {/* Amount */}
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1">Flex Amount (USD)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <DollarSign className="w-5 h-5 text-amber-500" />
                  </div>
                  <input
                    id="bid-amount"
                    type="number"
                    min={1}
                    step={1}
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full bg-black border border-zinc-700 rounded-xl py-3 pl-10 pr-4 text-white text-lg focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
                    required
                  />
                </div>
              </div>

              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1">Your Name / Alias</label>
                <input
                  id="bid-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-black border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-white focus:ring-1 focus:ring-white transition-colors"
                  placeholder="Satoshi Nakamoto"
                  required
                />
              </div>

              {/* X Handle */}
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1">X (Twitter) Handle <span className="text-zinc-600">(optional)</span></label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-zinc-500 font-bold">@</span>
                  </div>
                  <input
                    id="bid-twitter"
                    type="text"
                    value={twitter}
                    onChange={(e) => setTwitter(e.target.value)}
                    className="w-full bg-black border border-zinc-700 rounded-xl py-3 pl-9 pr-4 text-white focus:outline-none focus:border-white focus:ring-1 focus:ring-white transition-colors"
                    placeholder="elonmusk"
                  />
                </div>
              </div>

              {/* URL */}
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1">Link to Feature</label>
                <input
                  id="bid-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full bg-black border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-white focus:ring-1 focus:ring-white transition-colors"
                  placeholder="https://your-website.com"
                  required
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-medium text-zinc-400 mb-1">Flex Message</label>
                <input
                  id="bid-message"
                  type="text"
                  maxLength={60}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-black border border-zinc-700 rounded-xl py-3 px-4 text-white focus:outline-none focus:border-white focus:ring-1 focus:ring-white transition-colors"
                  placeholder="Too easy. Next!"
                  required
                />
                <p className="text-xs text-zinc-600 mt-1 text-right">{message.length}/60</p>
              </div>

              {/* Error */}
              {error && (
                <p className="text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
                  {error}
                </p>
              )}

              {/* Submit */}
              <button
                id="bid-submit"
                type="submit"
                disabled={loading}
                className="w-full mt-2 bg-white text-black font-bold text-lg rounded-xl py-4 hover:bg-zinc-200 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Processing...</>
                ) : (
                  <>Pay ${amount} & Take the Throne 👑</>
                )}
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
