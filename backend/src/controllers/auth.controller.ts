import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import { OTPService } from '../services/otp.service.js';
import { RegisterSchema, VerifyOtpSchema } from '../utils/validation.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_assocon_token_key_2026';

export const sendOTPController = async (req: Request, res: Response): Promise<void> => {
  try {
    // 1. Validate request body
    const validatedData = RegisterSchema.safeParse(req.body);
    if (!validatedData.success) {
      res.status(400).json({ 
        status: 'fail', 
        error: validatedData.error.errors[0]?.message || 'Validation error' 
      });
      return;
    }

    const { firstName, lastName, email, mobileNumber, countryCode, password } = validatedData.data;

    // 2. Check email collisions
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      if (existingUser.status === 'active') {
        res.status(400).json({ status: 'fail', error: 'Email address already registered' });
        return;
      }
      
      // If user is unverified, remove previous unverified document to allow fresh registration session
      if (existingUser.status === 'unverified') {
        await existingUser.deleteOne();
      }
    }

    // 3. Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // 4. Create pending unverified user
    const pendingUser = await User.create({
      firstName,
      lastName,
      email,
      passwordHash,
      phoneNumber: mobileNumber,
      countryCode,
      platformRole: 'User',
      status: 'unverified'
    });

    // 5. Generate and save OTP session
    const otp = OTPService.generateOTP();
    const sessionId = await OTPService.createOTPSession(email, mobileNumber, otp);

    // 6. Mock send OTP (write to logs/terminal)
    OTPService.sendOTP(email, mobileNumber, otp);

    res.status(200).json({
      status: 'success',
      sessionId,
      message: 'Verification OTP sent successfully'
    });
  } catch (error) {
    console.error('Error in sendOTPController:', error);
    res.status(500).json({ status: 'fail', error: 'Internal server error' });
  }
};

export const verifyOTPController = async (req: Request, res: Response): Promise<void> => {
  try {
    // 1. Validate request body
    const validatedData = VerifyOtpSchema.safeParse(req.body);
    if (!validatedData.success) {
      res.status(400).json({ 
        status: 'fail', 
        error: validatedData.error.errors[0]?.message || 'Validation error' 
      });
      return;
    }

    const { mobileNumber, countryCode, otp, sessionId } = validatedData.data;

    // 2. Validate OTP code
    const otpVerification = await OTPService.verifyOTP(sessionId, mobileNumber, otp);
    if (!otpVerification.success) {
      res.status(400).json({ status: 'fail', error: otpVerification.message });
      return;
    }

    // 3. Find and activate matching unverified user
    const user = await User.findOne({ phoneNumber: mobileNumber, countryCode, status: 'unverified' });
    if (!user) {
      res.status(404).json({ status: 'fail', error: 'User registration record not found. Please register again.' });
      return;
    }

    user.status = 'active';
    await user.save();

    // 4. Generate access token
    const token = jwt.sign(
      { id: user._id, email: user.email, platformRole: user.platformRole },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      status: 'success',
      token,
      user: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        platformRole: user.platformRole
      },
      message: 'Account verified and activated successfully.'
    });
  } catch (error) {
    console.error('Error in verifyOTPController:', error);
    res.status(500).json({ status: 'fail', error: 'Internal server error' });
  }
};
