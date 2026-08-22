import { NextRequest, NextResponse } from 'next/server';
import razorpay from '@/lib/razorpay';

// POST /api/checkout
// Creates a Razorpay order and returns the order_id to the frontend
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { amount, name, twitter, url, message } = body;

    if (!amount || amount < 1) {
      return NextResponse.json({ error: 'Minimum bid is $1' }, { status: 400 });
    }
    if (!name || !url || !message) {
      return NextResponse.json({ error: 'Name, URL, and message are required' }, { status: 400 });
    }

    // Razorpay amount is in paise (1 USD ≈ 83 INR, 1 INR = 100 paise)
    // We store amount in USD but charge in INR for Razorpay
    const amountInPaise = Math.round(amount * 83 * 100);

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `receipt_${Date.now()}`,
      notes: {
        name,
        twitter: twitter || '',
        url,
        message,
        usd_amount: String(amount),
      },
    });

    return NextResponse.json({ orderId: order.id, amount: amountInPaise });
  } catch (err) {
    console.error('[checkout] Error creating Razorpay order:', err);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 });
  }
}
