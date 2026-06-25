import { Schema, model, Document } from 'mongoose';

export interface IDigitalCard {
  cardUrl?: string | null;
  qrCodeUrl?: string | null;
  issuedAt?: Date | null;
}

export interface IAssociationMembership extends Document {
  userId: Schema.Types.ObjectId;
  associationId: Schema.Types.ObjectId;
  memberIdNumber: string;
  role: 'Admin' | 'Member';
  designation?: string;
  chapterNodeId?: string | null;
  status: 'pending' | 'active' | 'suspended';
  digitalCard?: IDigitalCard;
  createdAt: Date;
  updatedAt: Date;
}

const DigitalCardSchema = new Schema<IDigitalCard>({
  cardUrl: { type: String, default: null },
  qrCodeUrl: { type: String, default: null },
  issuedAt: { type: Date, default: null }
}, { _id: false });

const AssociationMembershipSchema = new Schema<IAssociationMembership>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  associationId: { type: Schema.Types.ObjectId, ref: 'Association', required: true, index: true },
  memberIdNumber: { type: String, required: true },
  role: { type: String, enum: ['Admin', 'Member'], default: 'Member', index: true },
  designation: { type: String, default: '' },
  chapterNodeId: { type: String, default: null },
  status: { type: String, enum: ['pending', 'active', 'suspended'], default: 'pending', index: true },
  digitalCard: { type: DigitalCardSchema, default: () => ({}) }
}, { timestamps: true });

// Compound index to ensure uniqueness of user membership per association
AssociationMembershipSchema.index({ associationId: 1, userId: 1 }, { unique: true });
// Unique membership code within the association
AssociationMembershipSchema.index({ associationId: 1, memberIdNumber: 1 }, { unique: true });

export const AssociationMembership = model<IAssociationMembership>('AssociationMembership', AssociationMembershipSchema);
export default AssociationMembership;
