import { Schema, model, Document } from 'mongoose';

export interface IAssociation extends Document {
  name: string;
  slug: string;
  logo?: string | null;
  legalStructure: string;
  establishmentYear: string;
  territoryScope: string;
  category: string;
  officialEmail: string;
  officialMobile: string;
  address: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  parentFederationId?: Schema.Types.ObjectId | null;
  status: 'pending' | 'active' | 'suspended';
  createdAt: Date;
  updatedAt: Date;
}

const AssociationSchema = new Schema<IAssociation>({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, index: true },
  logo: { type: String, default: null },
  legalStructure: { type: String, required: true },
  establishmentYear: { type: String, required: true },
  territoryScope: { type: String, required: true },
  category: { type: String, required: true },
  officialEmail: { type: String, required: true, lowercase: true, trim: true },
  officialMobile: { type: String, required: true, trim: true },
  address: {
    line1: { type: String, required: true, trim: true },
    line2: { type: String, default: '', trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true }
  },
  parentFederationId: { type: Schema.Types.ObjectId, ref: 'Federation', default: null },
  status: { type: String, enum: ['pending', 'active', 'suspended'], default: 'pending' }
}, { timestamps: true });

export const Association = model<IAssociation>('Association', AssociationSchema);
export default Association;
