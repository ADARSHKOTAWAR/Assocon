import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import Association from '../models/association.model.js';
import OnboardingApplication from '../models/application.model.js';
import AssociationMembership from '../models/membership.model.js';
import { ApplyAssociationSchema } from '../utils/validation.js';

/**
 * Generates a unique Application ID in format ASCO-YYYY-XXXXXX
 */
const generateUniqueApplicationId = async (): Promise<string> => {
  const year = new Date().getFullYear();
  let uniqueId = '';
  let exists = true;

  while (exists) {
    const randomDigits = Math.floor(100000 + Math.random() * 900000).toString();
    uniqueId = `ASCO-${year}-${randomDigits}`;
    const count = await OnboardingApplication.countDocuments({ applicationId: uniqueId });
    if (count === 0) {
      exists = false;
    }
  }

  return uniqueId;
};

/**
 * Generates a unique Member ID in format MEM-YYYY-XXXXXX
 */
const generateUniqueMemberIdNumber = async (associationId: string): Promise<string> => {
  const year = new Date().getFullYear();
  let uniqueId = '';
  let exists = true;

  while (exists) {
    const randomDigits = Math.floor(100000 + Math.random() * 900000).toString();
    uniqueId = `MEM-${year}-${randomDigits}`;
    const count = await AssociationMembership.countDocuments({ 
      associationId, 
      memberIdNumber: uniqueId 
    });
    if (count === 0) {
      exists = false;
    }
  }

  return uniqueId;
};

/**
 * Handles the creation of a new Association and its Onboarding Application.
 */
export const applyAssociation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // 1. Ensure user is authenticated
    if (!req.user || !req.user.id) {
      res.status(401).json({ status: 'fail', error: 'Authentication required.' });
      return;
    }

    // 2. Validate request body
    const validatedData = ApplyAssociationSchema.safeParse(req.body);
    if (!validatedData.success) {
      res.status(400).json({
        status: 'fail',
        error: validatedData.error.errors[0]?.message || 'Validation error'
      });
      return;
    }

    const data = validatedData.data;

    // 3. Generate and validate slug
    const baseSlug = data.name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    // Check slug availability
    const existingAssociation = await Association.findOne({ slug: baseSlug });
    if (existingAssociation) {
      res.status(400).json({ 
        status: 'fail', 
        error: 'An association with a similar name already exists. Please choose a different name.' 
      });
      return;
    }

    // 4. Create Association (in pending status)
    const newAssociation = await Association.create({
      name: data.name,
      slug: baseSlug,
      legalStructure: data.legalStructure,
      establishmentYear: data.establishmentYear,
      territoryScope: data.territoryScope,
      category: data.category,
      officialEmail: data.officialEmail,
      officialMobile: data.officialMobile,
      address: data.address,
      status: 'pending'
    });

    // 5. Create Onboarding Application
    const applicationId = await generateUniqueApplicationId();
    const newApplication = await OnboardingApplication.create({
      associationId: newAssociation._id,
      creatorId: req.user.id,
      applicationId,
      status: 'Submitted',
      governanceScore: 0,
      signatory: {
        ...data.signatory,
        consentCapturedAt: new Date()
      },
      verificationTimeline: [
        {
          stage: 'Submission',
          status: 'Submitted',
          updatedBy: req.user.id,
          notes: 'Association application submitted successfully.',
          updatedAt: new Date()
        }
      ]
    });

    // 6. Create Association Membership for the creator (Role: Admin, Status: pending)
    const memberIdNumber = await generateUniqueMemberIdNumber(newAssociation._id.toString());
    await AssociationMembership.create({
      userId: req.user.id,
      associationId: newAssociation._id,
      memberIdNumber,
      role: 'Admin',
      designation: data.signatory.designation || 'Creator',
      status: 'pending'
    });

    res.status(201).json({
      status: 'success',
      applicationId,
      associationId: newAssociation._id,
      message: 'Association onboarding application submitted successfully.'
    });
  } catch (error) {
    console.error('Error in applyAssociation controller:', error);
    res.status(500).json({ status: 'fail', error: 'Internal server error.' });
  }
};

/**
 * Checks if a specific slug is available for registration.
 */
export const checkSlugAvailability = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { slug } = req.params;
    if (!slug) {
      res.status(400).json({ status: 'fail', error: 'Slug parameter is required.' });
      return;
    }

    const formattedSlug = slug.toLowerCase().trim();
    const existingAssociation = await Association.findOne({ slug: formattedSlug });

    res.status(200).json({
      status: 'success',
      available: !existingAssociation,
      message: existingAssociation ? 'Slug is already taken.' : 'Slug is available.'
    });
  } catch (error) {
    console.error('Error in checkSlugAvailability controller:', error);
    res.status(500).json({ status: 'fail', error: 'Internal server error.' });
  }
};
