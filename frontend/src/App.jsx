import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import RegisterUser from './pages/RegisterUser.jsx';
import RegisterBusiness from './pages/RegisterBusiness.jsx';
import ActivateAccount from './pages/ActivateAccount.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';

import BusinessList from './pages/public/BusinessList.jsx';
import BusinessPublicProfile from './pages/public/BusinessPublicProfile.jsx';

import UserProfile from './pages/user/UserProfile.jsx';
import EditUserProfile from './pages/user/EditUserProfile.jsx';
import Qualifications from './pages/user/Qualifications.jsx';
import JobBrowse from './pages/user/JobBrowse.jsx';
import JobDetail from './pages/user/JobDetail.jsx';
import Invitations from './pages/user/Invitations.jsx';
import Interests from './pages/user/Interests.jsx';
import MyJobs from './pages/user/MyJobs.jsx';

import BusinessProfile from './pages/business/BusinessProfile.jsx';
import EditBusinessProfile from './pages/business/EditBusinessProfile.jsx';
import CreateJob from './pages/business/CreateJob.jsx';
import BusinessJobs from './pages/business/BusinessJobs.jsx';
import BusinessJobDetail from './pages/business/BusinessJobDetail.jsx';
import Candidates from './pages/business/Candidates.jsx';
import CandidateDetail from './pages/business/CandidateDetail.jsx';
import InterestedUsers from './pages/business/InterestedUsers.jsx';

import AdminUsers from './pages/admin/AdminUsers.jsx';
import AdminBusinesses from './pages/admin/AdminBusinesses.jsx';
import AdminPositionTypes from './pages/admin/AdminPositionTypes.jsx';
import AdminQualifications from './pages/admin/AdminQualifications.jsx';
import QualificationReview from './pages/admin/QualificationReview.jsx';
import SystemConfig from './pages/admin/SystemConfig.jsx';

import Negotiation from './pages/Negotiation.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register/user" element={<RegisterUser />} />
        <Route path="/register/business" element={<RegisterBusiness />} />
        <Route path="/activate/:token" element={<ActivateAccount />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        <Route path="/businesses" element={<BusinessList />} />
        <Route path="/businesses/:id" element={<BusinessPublicProfile />} />

        <Route path="/profile" element={
          <ProtectedRoute roles={['REGULAR']}>
            <UserProfile />
          </ProtectedRoute>
        } />
        <Route path="/profile/edit" element={
          <ProtectedRoute roles={['REGULAR']}>
            <EditUserProfile />
          </ProtectedRoute>
        } />
        <Route path="/qualifications" element={
          <ProtectedRoute roles={['REGULAR']}>
            <Qualifications />
          </ProtectedRoute>
        } />
        <Route path="/jobs" element={
          <ProtectedRoute roles={['REGULAR', 'BUSINESS']}>
            <JobBrowse />
          </ProtectedRoute>
        } />
        <Route path="/jobs/:id" element={
          <ProtectedRoute roles={['REGULAR', 'BUSINESS']}>
            <JobDetail />
          </ProtectedRoute>
        } />
        <Route path="/invitations" element={
          <ProtectedRoute roles={['REGULAR']}>
            <Invitations />
          </ProtectedRoute>
        } />
        <Route path="/interests" element={
          <ProtectedRoute roles={['REGULAR']}>
            <Interests />
          </ProtectedRoute>
        } />
        <Route path="/my-jobs" element={
          <ProtectedRoute roles={['REGULAR']}>
            <MyJobs />
          </ProtectedRoute>
        } />

        <Route path="/negotiation" element={
          <ProtectedRoute roles={['REGULAR', 'BUSINESS']}>
            <Negotiation />
          </ProtectedRoute>
        } />

        <Route path="/business/profile" element={
          <ProtectedRoute roles={['BUSINESS']}>
            <BusinessProfile />
          </ProtectedRoute>
        } />
        <Route path="/business/profile/edit" element={
          <ProtectedRoute roles={['BUSINESS']}>
            <EditBusinessProfile />
          </ProtectedRoute>
        } />
        <Route path="/business/jobs" element={
          <ProtectedRoute roles={['BUSINESS']}>
            <BusinessJobs />
          </ProtectedRoute>
        } />
        <Route path="/business/jobs/create" element={
          <ProtectedRoute roles={['BUSINESS']}>
            <CreateJob />
          </ProtectedRoute>
        } />
        <Route path="/business/jobs/:id" element={
          <ProtectedRoute roles={['BUSINESS']}>
            <BusinessJobDetail />
          </ProtectedRoute>
        } />
        <Route path="/business/jobs/:id/candidates" element={
          <ProtectedRoute roles={['BUSINESS']}>
            <Candidates />
          </ProtectedRoute>
        } />
        <Route path="/business/jobs/:id/candidates/:userId" element={
          <ProtectedRoute roles={['BUSINESS']}>
            <CandidateDetail />
          </ProtectedRoute>
        } />
        <Route path="/business/jobs/:id/interests" element={
          <ProtectedRoute roles={['BUSINESS']}>
            <InterestedUsers />
          </ProtectedRoute>
        } />

        <Route path="/admin/users" element={
          <ProtectedRoute roles={['ADMIN']}>
            <AdminUsers />
          </ProtectedRoute>
        } />
        <Route path="/admin/businesses" element={
          <ProtectedRoute roles={['ADMIN']}>
            <AdminBusinesses />
          </ProtectedRoute>
        } />
        <Route path="/admin/position-types" element={
          <ProtectedRoute roles={['ADMIN']}>
            <AdminPositionTypes />
          </ProtectedRoute>
        } />
        <Route path="/admin/qualifications" element={
          <ProtectedRoute roles={['ADMIN']}>
            <AdminQualifications />
          </ProtectedRoute>
        } />
        <Route path="/admin/qualifications/:id" element={
          <ProtectedRoute roles={['ADMIN']}>
            <QualificationReview />
          </ProtectedRoute>
        } />
        <Route path="/admin/system" element={
          <ProtectedRoute roles={['ADMIN']}>
            <SystemConfig />
          </ProtectedRoute>
        } />
      </Routes>
    </>
  );
}
