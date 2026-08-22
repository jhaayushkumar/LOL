import Razorpay from 'razorpay';

// Singleton Razorpay instance 
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'dummy_key_for_build',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'dummy_secret',
});

export default razorpay;
