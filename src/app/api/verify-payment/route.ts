import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { addToLeaderboard } from '@/lib/redis';
import prisma from '@/lib/prisma';

// POST /api/verify-payment
// Called by frontend after Razorpay payment popup closes successfully.
// 1. Verifies payment signature (critical security)
// 2. Persists to PostgreSQL (permanent record)
// 3. Updates Redis Sorted Set (leaderboard cache)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      name,
      twitter,
      url,
      message,
      amount,
    } = body;

    // --- Verify payment signature (CRITICAL security step) ---
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      console.warn('[verify] Invalid payment signature attempt!');
      return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
    }

    // --- Persist to Postgres (source of truth) ---
    const bid = await prisma.bid.create({
      data: {
        id: razorpay_payment_id,
        name,
        twitter: twitter || null,
        url,
        message,
        amount: Number(amount),
        status: 'paid',
        stripeId: razorpay_payment_id, // reusing stripeId field for razorpay payment id
      },
    });

    // --- Update Redis Sorted Set (powers the live leaderboard) ---
    await addToLeaderboard({
      id: bid.id,
      name: bid.name,
      twitter: bid.twitter || undefined,
      url: bid.url,
      message: bid.message,
      amount: bid.amount,
    });

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    // Handle duplicate payment (idempotency)
    if (err && typeof err === 'object' && 'code' in err && err.code === 'P2002') {
      return NextResponse.json({ success: true, note: 'already_processed' });
    }
    console.error('[verify-payment] Error:', err);
    return NextResponse.json({ error: 'Payment verification failed' }, { status: 500 });
  }
}
