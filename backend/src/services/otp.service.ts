import crypto from 'crypto';
import InvitationToken from '../models/token.model.js';

export class OTPService {
  /**
   * Generates a 6-digit numeric OTP code.
   */
  public static generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Generates a unique secure session ID.
   */
  public static generateSessionId(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  /**
   * Creates an OTP session in the database.
   */
  public static async createOTPSession(
    email: string,
    mobile: string,
    otp: string
  ): Promise<string> {
    const sessionId = this.generateSessionId();
    const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '5', 10);
    const expiryAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    await InvitationToken.create({
      emailBind: email.toLowerCase(),
      mobileBind: mobile,
      token: otp,
      sessionId,
      attempts: 0,
      expiryAt
    });

    return sessionId;
  }

  /**
   * Simulates sending the OTP via SMS and Email.
   */
  public static sendOTP(email: string, mobile: string, otp: string): void {
    console.log(`\n======================================================`);
    console.log(`[MOCK SENDER] Sending OTP to User:`);
    console.log(`- Email: ${email}`);
    console.log(`- Mobile: ${mobile}`);
    console.log(`- OTP Verification Code: ${otp}`);
    console.log(`- Session expires in ${process.env.OTP_EXPIRY_MINUTES || 5} minutes.`);
    console.log(`======================================================\n`);
  }

  /**
   * Validates the provided OTP.
   * Tracks attempts and deletes session if threshold (5) is exceeded.
   */
  public static async verifyOTP(
    sessionId: string,
    mobile: string,
    otp: string
  ): Promise<{ success: boolean; message: string }> {
    const session = await InvitationToken.findOne({ sessionId });

    if (!session) {
      return { success: false, message: 'OTP session expired or does not exist. Please request a new code.' };
    }

    if (session.mobileBind !== mobile) {
      return { success: false, message: 'Invalid session for this mobile number.' };
    }

    // Check maximum attempts (5)
    if (session.attempts >= 5) {
      await session.deleteOne();
      return { success: false, message: 'Maximum OTP verification attempts exceeded. Session locked. Please request a new code.' };
    }

    // Verify code
    if (session.token !== otp) {
      session.attempts += 1;
      await session.save();
      const attemptsRemaining = 5 - session.attempts;
      return { 
        success: false, 
        message: `Incorrect OTP. ${attemptsRemaining} attempts remaining before session lock.` 
      };
    }

    // Success - delete session token to prevent re-use
    await session.deleteOne();
    return { success: true, message: 'OTP verified successfully.' };
  }
}
