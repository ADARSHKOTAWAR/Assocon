import { Schema, model, Document } from 'mongoose';

export interface IVerificationTimeline {
  stage: string;
  status: string;
  updatedBy: Schema.Types.ObjectId;
  notes?: string;
  updatedAt: Date;
}

export interface ISignatory {
  name: string;
  designation: string;
  email: string;
  mobile: string;
  consentCapturedAt: Date;
}

export interface IOnboardingApplication extends Document {
  associationId: Schema.Types.ObjectId;
  creatorId: Schema.Types.ObjectId;
  applicationId: string;
  status: 'Draft' | 'Submitted' | 'Under Review' | 'Verification Pending' | 'Approved' | 'Rejected' | 'Suspended' | 'Expired';
  verificationTimeline: IVerificationTimeline[];
  governanceScore: number;
  signatory: ISignatory;
  createdAt: Date;
  updatedAt: Date;
}

const VerificationTimelineSchema = new Schema<IVerificationTimeline>({
  stage: { type: String, required: true },
  status: { type: String, required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  notes: { type: String, default: '' },
  updatedAt: { type: Date, default: Date.now }
}, { _id: false });

const SignatorySchema = new Schema<ISignatory>({
  name: { type: String, required: true },
  designation: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  mobile: { type: String, required: true, trim: true },
  consentCapturedAt: { type: Date, default: Date.now }
}, { _id: false });

const OnboardingApplicationSchema = new Schema<IOnboardingApplication>({
  associationId: { type: Schema.Types.ObjectId, ref: 'Association', required: true, index: true },
  creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  applicationId: { type: String, required: true, unique: true, index: true },
  status: {
    type: String,
    enum: ['Draft', 'Submitted', 'Under Review', 'Verification Pending', 'Approved', 'Rejected', 'Suspended', 'Expired'],
    default: 'Draft',
    index: true
  },
  verificationTimeline: [VerificationTimelineSchema],
  governanceScore: { type: Number, default: 0 },
  signatory: { type: SignatorySchema, required: true }
}, { timestamps: true });

OnboardingApplicationSchema.index({ status: 1, createdAt: -1 });

export const OnboardingApplication = model<IOnboardingApplication>('OnboardingApplication', OnboardingApplicationSchema);
export default OnboardingApplication;
