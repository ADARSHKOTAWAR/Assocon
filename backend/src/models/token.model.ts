import { Schema, model, Document } from 'mongoose';

export interface IInvitationToken extends Document {
  emailBind: string;
  mobileBind: string;
  token: string; // Used for OTP code or session token
  sessionId: string;
  attempts: number;
  expiryAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InvitationTokenSchema = new Schema<IInvitationToken>({
  emailBind: { type: String, required: true, lowercase: true },
  mobileBind: { type: String, required: true },
  token: { type: String, required: true }, // The 6-digit OTP code (hashed/encrypted or stored simply since it expires quickly)
  sessionId: { type: String, required: true, unique: true, index: true },
  attempts: { type: Number, default: 0 },
  expiryAt: { type: Date, required: true, index: { expires: 0 } } // MongoDB TTL index to auto-delete after expiryAt passes
}, { timestamps: true });

export const InvitationToken = model<IInvitationToken>('InvitationToken', InvitationTokenSchema);
export default InvitationToken;
