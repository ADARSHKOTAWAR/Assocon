import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  passwordHash: string;
  phoneNumber: string;
  countryCode: string;
  preferredLanguage?: string;
  platformRole: 'PlatformAdmin' | 'User';
  status: 'active' | 'suspended' | 'unverified';
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, index: true },
  passwordHash: { type: String, required: true },
  phoneNumber: { type: String, required: true },
  countryCode: { type: String, required: true },
  preferredLanguage: { type: String, default: 'English' },
  platformRole: { type: String, enum: ['PlatformAdmin', 'User'], default: 'User' },
  status: { type: String, enum: ['active', 'suspended', 'unverified'], default: 'unverified' }
}, { timestamps: true });

export const User = model<IUser>('User', UserSchema);
export default User;
