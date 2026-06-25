import { z } from 'zod';

export const RegisterSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters').max(50).trim(),
  lastName: z.string().min(2, 'Last name must be at least 2 characters').max(50).trim(),
  email: z.string().email('Invalid email address').toLowerCase(),
  mobileNumber: z.string().min(10, 'Mobile number must be at least 10 digits').max(15),
  countryCode: z.string().min(1, 'Country code is required'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character')
});

export const VerifyOtpSchema = z.object({
  mobileNumber: z.string().min(10, 'Mobile number must be at least 10 digits'),
  countryCode: z.string().min(1, 'Country code is required'),
  otp: z.string().length(6, 'OTP must be exactly 6 digits'),
  sessionId: z.string().min(1, 'Session ID is required')
});

export const ApplyAssociationSchema = z.object({
  name: z.string().min(3, 'Association name must be at least 3 characters').max(100).trim(),
  legalStructure: z.string().min(2, 'Legal structure is required').trim(),
  establishmentYear: z.string().regex(/^\d{4}$/, 'Establishment year must be a 4-digit number'),
  territoryScope: z.string().min(2, 'Territory scope is required').trim(),
  category: z.string().min(2, 'Category sector is required').trim(),
  officialEmail: z.string().email('Invalid official email address').toLowerCase().trim(),
  officialMobile: z.string().min(10, 'Official mobile number must be at least 10 digits').max(15),
  address: z.object({
    line1: z.string().min(3, 'Address line 1 is required').trim(),
    line2: z.string().optional().default(''),
    city: z.string().min(2, 'City is required').trim(),
    state: z.string().min(2, 'State is required').trim(),
    pincode: z.string().min(5, 'Pincode must be at least 5 digits').max(10),
    country: z.string().min(2, 'Country is required').trim(),
  }),
  signatory: z.object({
    name: z.string().min(3, 'Signatory name must be at least 3 characters').trim(),
    designation: z.string().min(2, 'Signatory designation is required').trim(),
    email: z.string().email('Invalid signatory email address').toLowerCase().trim(),
    mobile: z.string().min(10, 'Signatory mobile must be at least 10 digits').max(15),
  }),
});

