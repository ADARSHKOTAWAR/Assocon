import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/user.model.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/assocon_mvp';

async function run() {
  console.log('Connecting to:', MONGODB_URI);
  await mongoose.connect(MONGODB_URI);
  
  const user = await User.findOne({ email: 'bobjohnson@example.com' });
  if (!user) {
    console.error('User bobjohnson@example.com not found!');
  } else {
    user.platformRole = 'PlatformAdmin';
    await user.save();
    console.log('User promoted successfully! Current role:', user.platformRole);
  }
  
  await mongoose.disconnect();
}

run().catch(console.error);
