import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { platformAdminGuard } from '../middlewares/role.middleware.js';
import { getApplications, getApplicationById, updateApplicationStatus } from '../controllers/platform.controller.js';
import User from '../models/user.model.js';
import Association from '../models/association.model.js';
import OnboardingApplication from '../models/application.model.js';
import AssociationMembership from '../models/membership.model.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/assocon_mvp';

// Helper to create mocked Express Response
const mockResponse = () => {
  const res: any = {};
  res.statusCode = 200;
  res.jsonData = null;
  
  res.status = function (code: number) {
    this.statusCode = code;
    return this;
  };
  
  res.json = function (data: any) {
    this.jsonData = data;
    return this;
  };
  
  return res;
};

describe('Platform Admin Verification Dashboard Tests', () => {
  let dbConnection: typeof mongoose;
  let testAdminUser: any;
  let testRegularUser: any;
  let testAssociation: any;
  let testApplication: any;

  before(async () => {
    // Connect to database
    dbConnection = await mongoose.connect(MONGODB_URI);
    
    // Seed test admin user
    testAdminUser = await User.create({
      firstName: 'Admin',
      lastName: 'Officer',
      email: 'admin.officer@assocon.com',
      passwordHash: 'dummyhash',
      phoneNumber: '9876543200',
      countryCode: '+91',
      platformRole: 'PlatformAdmin',
      status: 'active'
    });

    // Seed regular user
    testRegularUser = await User.create({
      firstName: 'Standard',
      lastName: 'Member',
      email: 'standard.member@assocon.com',
      passwordHash: 'dummyhash',
      phoneNumber: '9876543201',
      countryCode: '+91',
      platformRole: 'User',
      status: 'active'
    });

    // Seed test association
    testAssociation = await Association.create({
      name: 'Test Audit Medical Guild',
      slug: 'test-audit-medical-guild',
      legalStructure: 'Society',
      establishmentYear: '2025',
      territoryScope: 'National',
      category: 'Medical',
      officialEmail: 'test-guild@assocon.com',
      officialMobile: '9876543202',
      address: {
        line1: '1 Guild Plaza',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110001',
        country: 'India'
      },
      status: 'pending'
    });

    // Seed application
    testApplication = await OnboardingApplication.create({
      associationId: testAssociation._id,
      creatorId: testRegularUser._id,
      applicationId: 'ASCO-2026-999999',
      status: 'Submitted',
      signatory: {
        name: 'Dr. Jane Doe',
        designation: 'President',
        email: 'jane.doe@assocon.com',
        mobile: '9876543203',
        consentCapturedAt: new Date()
      },
      verificationTimeline: [
        {
          stage: 'Submission',
          status: 'Submitted',
          updatedBy: testRegularUser._id,
          notes: 'Test submission',
          updatedAt: new Date()
        }
      ]
    });

    // Seed membership
    await AssociationMembership.create({
      userId: testRegularUser._id,
      associationId: testAssociation._id,
      memberIdNumber: 'MEM-2026-999999',
      role: 'Admin',
      designation: 'President',
      status: 'pending'
    });
  });

  after(async () => {
    // Cleanup seed data
    await User.deleteMany({ email: { $in: ['admin.officer@assocon.com', 'standard.member@assocon.com'] } });
    if (testAssociation) {
      await Association.findByIdAndDelete(testAssociation._id);
      await OnboardingApplication.deleteMany({ associationId: testAssociation._id });
      await AssociationMembership.deleteMany({ associationId: testAssociation._id });
    }
    await mongoose.disconnect();
  });

  // 1. Middleware Test: platformAdminGuard
  test('Middleware Guard: Block access for standard "User" role', () => {
    const req: any = {
      user: {
        id: testRegularUser._id.toString(),
        email: testRegularUser.email,
        platformRole: 'User'
      }
    };
    const res = mockResponse();
    let nextCalled = false;
    const next = () => { nextCalled = true; };

    platformAdminGuard(req, res, next);

    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.jsonData?.status, 'fail');
    assert.match(res.jsonData?.error, /Platform Admin access required/);
    assert.strictEqual(nextCalled, false);
  });

  test('Middleware Guard: Grant access for "PlatformAdmin" role', () => {
    const req: any = {
      user: {
        id: testAdminUser._id.toString(),
        email: testAdminUser.email,
        platformRole: 'PlatformAdmin'
      }
    };
    const res = mockResponse();
    let nextCalled = false;
    const next = () => { nextCalled = true; };

    platformAdminGuard(req, res, next);

    assert.strictEqual(nextCalled, true);
    assert.strictEqual(res.statusCode, 200); // unaffected by guard
  });

  // 2. Controller Test: getApplications
  test('Controller: Retrieve paginated application queue with search filter', async () => {
    const req: any = {
      query: {
        page: '1',
        limit: '5',
        search: 'Audit Medical'
      }
    };
    const res = mockResponse();

    await getApplications(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.jsonData?.status, 'success');
    assert.ok(Array.isArray(res.jsonData?.data?.applications));
    assert.strictEqual(res.jsonData?.data?.applications.length, 1);
    assert.strictEqual(res.jsonData?.data?.applications[0]?.applicationId, 'ASCO-2026-999999');
    assert.strictEqual(res.jsonData?.data?.pagination?.total, 1);
  });

  // 3. Controller Test: getApplicationById
  test('Controller: Retrieve detailed onboarding application info by ID', async () => {
    const req: any = {
      params: {
        id: testApplication._id.toString()
      }
    };
    const res = mockResponse();

    await getApplicationById(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.jsonData?.status, 'success');
    assert.strictEqual(res.jsonData?.data?.applicationId, 'ASCO-2026-999999');
    assert.ok(res.jsonData?.data?.associationId);
    assert.strictEqual(res.jsonData?.data?.associationId?.name, 'Test Audit Medical Guild');
  });

  // 4. Controller Test: updateApplicationStatus & Lifecycle hooks
  test('Controller & Lifecycle: Approve application and trigger Association activation', async () => {
    const req: any = {
      params: {
        id: testApplication._id.toString()
      },
      user: {
        id: testAdminUser._id.toString(),
        email: testAdminUser.email,
        platformRole: 'PlatformAdmin'
      },
      body: {
        status: 'Approved',
        notes: 'Compliance credentials verified.'
      }
    };
    const res = mockResponse();

    await updateApplicationStatus(req, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.jsonData?.status, 'success');
    assert.strictEqual(res.jsonData?.data?.status, 'Approved');

    // Verify timeline updated
    const timeline = res.jsonData?.data?.verificationTimeline;
    assert.ok(timeline.length > 1);
    const lastEvent = timeline[timeline.length - 1];
    assert.strictEqual(lastEvent.stage, 'Audit');
    assert.strictEqual(lastEvent.status, 'Approved');
    assert.strictEqual(lastEvent.notes, 'Compliance credentials verified.');

    // Assert association document transitioned status to 'active'
    const updatedAssoc = await Association.findById(testAssociation._id);
    assert.strictEqual(updatedAssoc?.status, 'active');

    // Assert creator membership transitioned status to 'active'
    const updatedMembership = await AssociationMembership.findOne({
      associationId: testAssociation._id,
      userId: testRegularUser._id
    });
    assert.strictEqual(updatedMembership?.status, 'active');
  });
});
