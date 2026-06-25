import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/user.model.js';
import Association from '../models/association.model.js';
import OnboardingApplication from '../models/application.model.js';
import AssociationMembership from '../models/membership.model.js';
import InvitationToken from '../models/token.model.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/assocon_mvp';
const API_URL = 'http://127.0.0.1:5000/api/v1';

async function runVerification() {
  console.log('=== STARTING END-TO-END SYSTEM INTEGRATION VERIFICATION ===');
  console.log('Connecting to database:', MONGODB_URI);
  await mongoose.connect(MONGODB_URI);

  // 1. Clean up old test data
  console.log('\n[1/10] Cleaning up any old test data...');
  await User.deleteMany({ email: { $in: ['bobjohnson@example.com', 'standard_test_user@example.com'] } });
  await InvitationToken.deleteMany({ emailBind: { $in: ['bobjohnson@example.com', 'standard_test_user@example.com'] } });
  const oldAssoc = await Association.findOne({ name: 'Indian Medical Guild' });
  if (oldAssoc) {
    await OnboardingApplication.deleteMany({ associationId: oldAssoc._id });
    await AssociationMembership.deleteMany({ associationId: oldAssoc._id });
    await Association.deleteOne({ _id: oldAssoc._id });
  }
  console.log('Database cleaned successfully.');

  // 2. Register new test user "Bob Johnson"
  console.log('\n[2/10] Registering user Bob Johnson...');
  const signupResponse = await fetch(`${API_URL}/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Bob',
      lastName: 'Johnson',
      email: 'bobjohnson@example.com',
      mobileNumber: '9876543212',
      countryCode: '+91',
      password: 'Password123!'
    })
  });

  const signupData: any = await signupResponse.json();
  if (signupResponse.status !== 200 || signupData.status !== 'success') {
    throw new Error(`Signup failed: ${JSON.stringify(signupData)}`);
  }
  const sessionId = signupData.sessionId;
  console.log(`Signup success. Session ID: ${sessionId}`);

  // 3. Retrieve generated OTP directly from MongoDB
  console.log('\n[3/10] Querying OTP from MongoDB...');
  const otpRecord = await InvitationToken.findOne({ emailBind: 'bobjohnson@example.com', sessionId });
  if (!otpRecord) {
    throw new Error('OTP record not found in database!');
  }
  const otpCode = otpRecord.token;
  console.log(`Successfully retrieved OTP Code: ${otpCode}`);

  // 4. Promote Bob Johnson to PlatformAdmin before OTP verification
  console.log('\n[4/10] Promoting user to PlatformAdmin in MongoDB...');
  const promoteRes = await User.updateOne(
    { email: 'bobjohnson@example.com', status: 'unverified' },
    { platformRole: 'PlatformAdmin' }
  );
  console.log('User promoted in DB. Update result:', promoteRes);

  // 5. Verify OTP to activate account and retrieve Admin JWT token
  console.log('\n[5/10] Verifying OTP and retrieving access token...');
  const verifyResponse = await fetch(`${API_URL}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mobileNumber: '9876543212',
      countryCode: '+91',
      otp: otpCode,
      sessionId
    })
  });

  const verifyData: any = await verifyResponse.json();
  if (verifyResponse.status !== 200 || verifyData.status !== 'success') {
    throw new Error(`OTP verification failed: ${JSON.stringify(verifyData)}`);
  }
  const adminToken = verifyData.token;
  console.log('OTP verified. Received JWT Access Token.');
  console.log('Authenticated User Profile:', verifyData.user);

  // 6. Register a secondary standard user to test platform admin authorization guard
  console.log('\n[6/10] Registering and activating a standard user to test RBAC...');
  const stdSignupResponse = await fetch(`${API_URL}/auth/send-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Standard',
      lastName: 'User',
      email: 'standard_test_user@example.com',
      mobileNumber: '9876543299',
      countryCode: '+91',
      password: 'Password123!'
    })
  });
  const stdSignupData: any = await stdSignupResponse.json();
  const stdOtpRecord = await InvitationToken.findOne({ emailBind: 'standard_test_user@example.com', sessionId: stdSignupData.sessionId });
  const stdVerifyResponse = await fetch(`${API_URL}/auth/verify-otp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mobileNumber: '9876543299',
      countryCode: '+91',
      otp: stdOtpRecord!.token,
      sessionId: stdSignupData.sessionId
    })
  });
  const stdVerifyData: any = await stdVerifyResponse.json();
  const userToken = stdVerifyData.token;
  console.log('Standard user active. JWT Token obtained.');

  // 7. Submit Association Onboarding Application using Bob\'s token
  console.log('\n[7/10] Submitting Association Onboarding Wizard Application...');
  const applyResponse = await fetch(`${API_URL}/associations/apply`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      name: 'Indian Medical Guild',
      legalStructure: 'Society',
      establishmentYear: '2024',
      territoryScope: 'National',
      category: 'Medical Guild',
      officialEmail: 'contact@imguild.org',
      officialMobile: '9876543222',
      address: {
        line1: '123 Guild House, Connaught Place',
        line2: '',
        city: 'New Delhi',
        state: 'Delhi',
        pincode: '110001',
        country: 'India'
      },
      signatory: {
        name: 'Dr. Alice Smith',
        designation: 'President',
        email: 'president@imguild.org',
        mobile: '9876543211'
      }
    })
  });

  const applyData: any = await applyResponse.json();
  if (applyResponse.status !== 201 || applyData.status !== 'success') {
    throw new Error(`Association application failed: ${JSON.stringify(applyData)}`);
  }
  const { applicationId, associationId } = applyData;
  console.log(`Application submitted. ID: ${applicationId}, Association ID: ${associationId}`);

  // 8. Test RBAC Guard: Access Platform Admin dashboard queue with standard user token (should fail)
  console.log('\n[8/10] Asserting Platform Admin Guard protects endpoints from standard users...');
  const unauthorizedQueueRes = await fetch(`${API_URL}/platform/applications`, {
    headers: { 'Authorization': `Bearer ${userToken}` }
  });
  console.log(`Standard user access status: ${unauthorizedQueueRes.status} (Expected: 403)`);
  if (unauthorizedQueueRes.status !== 403) {
    throw new Error('Security Breach: Platform Admin Guard did not block standard user!');
  }
  const unauthorizedQueueData: any = await unauthorizedQueueRes.json();
  console.log('Guard error message:', unauthorizedQueueData.error);

  // 9. Fetch Queue and Review Detail pane with Admin Token (should succeed)
  console.log('\n[9/10] Fetching Platform Admin Applications queue with Admin Token...');
  const queueRes = await fetch(`${API_URL}/platform/applications`, {
    headers: { 'Authorization': `Bearer ${adminToken}` }
  });
  if (queueRes.status !== 200) {
    throw new Error(`Failed to fetch admin queue: ${queueRes.status}`);
  }
  const queueData: any = await queueRes.json();
  console.log(`Admin queue returned ${queueData.data.applications.length} applications.`);
  
  // Find our specific application
  const appInQueue = queueData.data.applications.find((a: any) => a.applicationId === applicationId);
  if (!appInQueue) {
    throw new Error('Our submitted application is not in the Admin queue!');
  }
  const mongoAppId = appInQueue._id;
  console.log(`Located application in queue. Database ObjectID: ${mongoAppId}`);

  // 10. Approve Onboarding Application and verify lifecycle changes
  console.log('\n[10/10] Approving application and asserting database lifecycle updates...');
  const approveResponse = await fetch(`${API_URL}/platform/applications/${mongoAppId}/status`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${adminToken}`
    },
    body: JSON.stringify({
      status: 'Approved',
      notes: 'Signatory verified. Association approved for production.'
    })
  });

  const approveData: any = await approveResponse.json();
  if (approveResponse.status !== 200 || approveData.status !== 'success') {
    throw new Error(`Failed to approve application: ${JSON.stringify(approveData)}`);
  }
  console.log('Approval API request completed successfully.');

  // Fetch updated records from database directly and assert status changes
  const updatedApp = await OnboardingApplication.findById(mongoAppId);
  const updatedAssoc = await Association.findById(associationId);
  const updatedMembership = await AssociationMembership.findOne({ associationId, userId: updatedApp!.creatorId });

  console.log('\n--- LIFECYCLE TARGET DB ASSERTIONS ---');
  console.log(`- Application Status: "${updatedApp?.status}" (Expected: "Approved")`);
  console.log(`- Timeline contains "Audit" stage: ${updatedApp?.verificationTimeline.some(t => t.stage === 'Audit' && t.status === 'Approved')}`);
  console.log(`- Audit notes saved: "${updatedApp?.verificationTimeline.find(t => t.stage === 'Audit')?.notes}"`);
  console.log(`- Association Status: "${updatedAssoc?.status}" (Expected: "active")`);
  console.log(`- Association Admin Membership Status: "${updatedMembership?.status}" (Expected: "active")`);
  console.log(`- Association Admin Membership Role: "${updatedMembership?.role}" (Expected: "Admin")`);

  if (
    updatedApp?.status === 'Approved' &&
    updatedAssoc?.status === 'active' &&
    updatedMembership?.status === 'active' &&
    updatedMembership?.role === 'Admin'
  ) {
    console.log('\n======================================================');
    console.log('🎉 E2E VERIFICATION SUCCESS: ALL LIFECYCLE TRIGGERS PASSED!');
    console.log('======================================================\n');
  } else {
    throw new Error('Verification assertion failed. One or more database values are incorrect.');
  }

  await mongoose.disconnect();
}

runVerification().catch(err => {
  console.error('\n❌ VERIFICATION ERROR:', err);
  process.exit(1);
});
