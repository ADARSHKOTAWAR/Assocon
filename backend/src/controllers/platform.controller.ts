import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import OnboardingApplication from '../models/application.model.js';
import Association from '../models/association.model.js';
import AssociationMembership from '../models/membership.model.js';
import { z } from 'zod';

const UpdateStatusSchema = z.object({
  status: z.enum(['Submitted', 'Under Review', 'Verification Pending', 'Approved', 'Rejected', 'Suspended', 'Expired']),
  notes: z.string().max(500).optional().default('')
});

/**
 * Retrieves a paginated list of onboarding applications for the dashboard queue.
 * Supports filtering by status and searching by name/ID.
 */
export const getApplications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string || '1', 10);
    const limit = parseInt(req.query.limit as string || '10', 10);
    const status = req.query.status as string;
    const search = req.query.search as string;

    const query: any = {};

    // 1. Filter by status (exclude Draft by default for admin queue)
    if (status) {
      query.status = status;
    } else {
      query.status = { $ne: 'Draft' };
    }

    // 2. Perform search across applicationId and Association name/slug
    if (search) {
      const searchRegex = new RegExp(search.trim(), 'i');
      
      // Find matching associations first
      const matchingAssociations = await Association.find({
        $or: [
          { name: searchRegex },
          { slug: searchRegex }
        ]
      }).select('_id');
      const associationIds = matchingAssociations.map(a => a._id);

      query.$or = [
        { applicationId: searchRegex },
        { associationId: { $in: associationIds } }
      ];
    }

    // 3. Execute paginated query
    const skipIndex = (page - 1) * limit;
    const applications = await OnboardingApplication.find(query)
      .populate('associationId')
      .populate('creatorId', 'firstName lastName email phoneNumber')
      .sort({ createdAt: -1 })
      .skip(skipIndex)
      .limit(limit);

    const total = await OnboardingApplication.countDocuments(query);

    res.status(200).json({
      status: 'success',
      data: {
        applications,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error in getApplications controller:', error);
    res.status(500).json({ status: 'fail', error: 'Internal server error.' });
  }
};

/**
 * Retrieves the details of a single onboarding application by its database ID.
 */
export const getApplicationById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    const application = await OnboardingApplication.findById(id)
      .populate('associationId')
      .populate('creatorId', 'firstName lastName email phoneNumber countryCode');

    if (!application) {
      res.status(404).json({ status: 'fail', error: 'Onboarding application not found.' });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: application
    });
  } catch (error) {
    console.error('Error in getApplicationById controller:', error);
    res.status(500).json({ status: 'fail', error: 'Internal server error.' });
  }
};

/**
 * Updates the status of an onboarding application and implements lifecycle hooks
 * to activate or suspend the corresponding association and its membership profiles.
 */
export const updateApplicationStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // 1. Ensure caller is authenticated
    if (!req.user || !req.user.id) {
      res.status(401).json({ status: 'fail', error: 'Authentication required.' });
      return;
    }

    // 2. Validate request body
    const validatedData = UpdateStatusSchema.safeParse(req.body);
    if (!validatedData.success) {
      res.status(400).json({
        status: 'fail',
        error: validatedData.error.errors[0]?.message || 'Validation error.'
      });
      return;
    }

    const { status, notes } = validatedData.data;

    // 3. Find the application
    const application = await OnboardingApplication.findById(id);
    if (!application) {
      res.status(404).json({ status: 'fail', error: 'Onboarding application not found.' });
      return;
    }

    // 4. Update status and append timeline event
    application.status = status;
    application.verificationTimeline.push({
      stage: 'Audit',
      status,
      updatedBy: req.user.id as any,
      notes: notes || `Application status transitioned to ${status}.`,
      updatedAt: new Date()
    });

    await application.save();

    // 5. Implement lifecycle transition hooks for Association and Membership status
    let assocStatus: 'pending' | 'active' | 'suspended' = 'pending';
    let memberStatus: 'pending' | 'active' | 'suspended' = 'pending';

    if (status === 'Approved') {
      assocStatus = 'active';
      memberStatus = 'active';
    } else if (status === 'Rejected' || status === 'Suspended') {
      assocStatus = 'suspended';
      memberStatus = 'suspended';
    }

    // Apply updates if transitioning to Approved or Rejected/Suspended
    if (status === 'Approved' || status === 'Rejected' || status === 'Suspended') {
      await Association.findByIdAndUpdate(application.associationId, { status: assocStatus });
      await AssociationMembership.findOneAndUpdate(
        { associationId: application.associationId, userId: application.creatorId },
        { status: memberStatus }
      );
    }

    res.status(200).json({
      status: 'success',
      data: application,
      message: `Onboarding application status updated to ${status} successfully.`
    });
  } catch (error) {
    console.error('Error in updateApplicationStatus controller:', error);
    res.status(500).json({ status: 'fail', error: 'Internal server error.' });
  }
};
