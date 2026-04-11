'use strict';
import dotenv from "dotenv";
dotenv.config();

// CONTROLLER IMPORTS
const { 
    loginController, 
    requestResetController, 
    consumeResetTokenController, 
    methodNotAllowed 
} = require('./controllers/auth')

// users
const {
    createUserController,
    listUserController,
    suspendUserController,
    updateController,
    setAvailabilityController,
    getUserController,
    getAdminUserController,
    invitationsUserController,
    interestsUserController,
    myJobsUserController,
    uploadUserAvatarController,
    uploadUserResumeController
} = require('./controllers/users')

//businessses
const {createBusinessController, 
    listBusinessController, 
    getBusinessController, 
    verifyBusinessController,
    profileBusinessController, 
    updateBusinessController, 
    postJobBusinessController, 
    listJobBusinessController, 
    updateJobBusinessController, 
    deleteJobBusinessController,
    uploadBusinessAvatarController
} = require('./controllers/businesses')


// uploads
const {
    uploadUserAvatar, 
    uploadUserResume, 
    uploadBusinessAvatar,
    uploadQualificationDoc,
    uploadMiddleware
} = require('./middleware/uploads')

//auth
const { requireRole, authenticateToken } = require('./middleware/auth')

// qualifications
const {
    listQualificationController, 
    updateQualificationController, 
    createQualificationController, 
    getQualificationController,
    uploadQualificationDocController,
    listMyQualificationsController
} = require('./controllers/qualifications')

// negotiation
const { 
    startNegotiationController,
    getNegotiationController,
    makeDecisionController,
    finalizeEarlyController
} = require('./controllers/negotiations');

// jobs
const {listJobController, 
    getJobController, 
    noShowJobController, 
    interestedJobController, 
    listCandidatesJobController, 
    getCandidateJobController, 
    inviteJobController, 
    interestListJobController
} = require('./controllers/jobs')

// positions
const {
    listPositionController, 
    createPositionController, 
    updatePositionController, 
    deletePositionController
} = require('./controllers/positions')

// system
const {
    resetCooldownController, 
    negotiationWindowController, 
    jobStartWindowController, 
    availabilityTimeoutController
} = require('./controllers/system')


const express = require("express");
const cors = require("cors");
const { NegotiationService } = require('./services/negotiations');

let negotiationExpiryWorkerStarted = false;

function startNegotiationExpiryWorker() {
    if (negotiationExpiryWorkerStarted) return;
    negotiationExpiryWorkerStarted = true;

    const run = async () => {
        try {
            await NegotiationService.expireOverdueNegotiations(new Date());
        } catch (err) {
            console.error('Failed to expire negotiations:', err.message);
        }
    };

    run();
    const timer = setInterval(run, 5000);
    if (typeof timer.unref === 'function') timer.unref();
}


function create_app() {
    const app = express()

    const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173/";

    
    startNegotiationExpiryWorker();
    
    app.use(cors({
        origin: FRONTEND_URL,
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        allowedHeaders: ['Content-Type', 'Authorization']
    }));
    // app.use(cors());

    app.use(express.json());
    app.use('/uploads', express.static('uploads'));


    // AUTH
    app.post('/auth/tokens', loginController);
    app.all('/auth/tokens', methodNotAllowed);
    app.post('/auth/resets', requestResetController);
    app.all('/auth/resets', methodNotAllowed);
    app.post('/auth/resets/:resetToken', consumeResetTokenController);
    app.all('/auth/resets/:resetToken', methodNotAllowed);


    // USERS
    app.post('/users', createUserController);
    app.get('/users', requireRole('admin'), listUserController);
    app.all('/users', methodNotAllowed);
    app.get('/users/:userId(\\d+)', requireRole('admin'), getAdminUserController);
    app.all('/users/:userId(\\d+)', methodNotAllowed);
    app.patch('/users/:userId(\\d+)/suspended', requireRole('admin'), suspendUserController);
    app.all('/users/:userId(\\d+)/suspended', methodNotAllowed);

    app.get('/users/me', requireRole('regular'), getUserController);
    app.patch('/users/me', requireRole('regular'), updateController);
    app.all('/users/me', methodNotAllowed);
    app.patch('/users/me/available', requireRole('regular'), setAvailabilityController);
    app.all('/users/me/available', methodNotAllowed);
    app.get('/users/me/invitations', requireRole('regular'), invitationsUserController);
    app.all('/users/me/invitations', methodNotAllowed);
    app.get('/users/me/interests', requireRole('regular'), interestsUserController);
    app.all('/users/me/interests', methodNotAllowed);
    app.get('/users/me/jobs', requireRole('regular'), myJobsUserController);
    app.all('/users/me/jobs', methodNotAllowed);
    //file uploads
    app.put('/users/me/avatar', requireRole('regular'), uploadMiddleware(uploadUserAvatar), uploadUserAvatarController);
    app.put('/users/me/resume', requireRole('regular'), uploadMiddleware(uploadUserResume), uploadUserResumeController);
    app.all('/users/me/avatar', methodNotAllowed);
    app.all('/users/me/resume', methodNotAllowed);
    

    // BUSINESS
    app.post('/businesses', createBusinessController);
    app.get('/businesses', authenticateToken, listBusinessController);
    app.all('/businesses', methodNotAllowed);
    app.get('/businesses/:businessId(\\d+)', authenticateToken, getBusinessController);
    app.all('/businesses/:businessId(\\d+)', methodNotAllowed);
    app.patch('/businesses/:businessId(\\d+)/verified', requireRole('admin'), verifyBusinessController);
    app.all('/businesses/:businessId(\\d+)/verified', methodNotAllowed);

    app.get('/businesses/me', requireRole('business'), profileBusinessController);
    app.patch('/businesses/me', requireRole('business'), updateBusinessController);
    app.all('/businesses/me', methodNotAllowed);
    app.post('/businesses/me/jobs', requireRole('business'), postJobBusinessController);
    app.get('/businesses/me/jobs', requireRole('business'), listJobBusinessController);
    app.all('/businesses/me/jobs', methodNotAllowed);
    app.patch('/businesses/me/jobs/:jobId(\\d+)', requireRole('business'), updateJobBusinessController);
    app.delete('/businesses/me/jobs/:jobId(\\d+)', requireRole('business'), deleteJobBusinessController);
    app.all('/businesses/me/jobs/:jobId(\\d+)', methodNotAllowed);
    //file uploads
    app.put('/businesses/me/avatar', requireRole('business'), uploadMiddleware(uploadBusinessAvatar), uploadBusinessAvatarController);
    app.all('/businesses/me/avatar', methodNotAllowed);


    // POSITION TYPES
    app.post('/position-types', requireRole('admin'), createPositionController);
    app.get('/position-types', requireRole('admin', 'regular', 'business'), listPositionController);
    app.all('/position-types', methodNotAllowed);
    app.patch('/position-types/:positionTypeId(\\d+)', requireRole('admin'), updatePositionController);
    app.delete('/position-types/:positionTypeId(\\d+)', requireRole('admin'), deletePositionController);
    app.all('/position-types/:positionTypeId(\\d+)', methodNotAllowed);


    // QUALIFICATIONS
    app.get('/qualifications', requireRole('admin'), listQualificationController);
    app.post('/qualifications', requireRole('regular'), createQualificationController);
    app.all('/qualifications', methodNotAllowed);
    app.get('/qualifications/me', requireRole('regular'), listMyQualificationsController);
    app.all('/qualifications/me', methodNotAllowed);
    app.get('/qualifications/:qualificationId(\\d+)', requireRole('admin', 'regular', 'business'), getQualificationController);
    app.patch('/qualifications/:qualificationId(\\d+)', requireRole('admin', 'regular'), updateQualificationController);
    app.all('/qualifications/:qualificationId(\\d+)', methodNotAllowed);
    //file uploads
    app.put('/qualifications/:qualificationId(\\d+)/document', requireRole('regular'), uploadMiddleware(uploadQualificationDoc), uploadQualificationDocController);
    app.all('/qualifications/:qualificationId(\\d+)/document', methodNotAllowed);
    

    // SYSTEM
    app.patch('/system/reset-cooldown', requireRole('admin'), resetCooldownController);
    app.all('/system/reset-cooldown', methodNotAllowed);
    app.patch('/system/negotiation-window', requireRole('admin'), negotiationWindowController);
    app.all('/system/negotiation-window', methodNotAllowed);
    app.patch('/system/job-start-window', requireRole('admin'), jobStartWindowController);
    app.all('/system/job-start-window', methodNotAllowed);
    app.patch('/system/availability-timeout', requireRole('admin'), availabilityTimeoutController);
    app.all('/system/availability-timeout', methodNotAllowed);


    // JOBS
    app.get('/jobs', requireRole('regular', 'business'), listJobController);
    app.all('/jobs', methodNotAllowed);
    app.get('/jobs/:jobId(\\d+)', requireRole('regular', 'business'), getJobController);
    app.all('/jobs/:jobId(\\d+)', methodNotAllowed);
    app.patch('/jobs/:jobId(\\d+)/no-show', requireRole('business'), noShowJobController);
    app.all('/jobs/:jobId(\\d+)/no-show', methodNotAllowed);
    app.patch('/jobs/:jobId(\\d+)/interested', requireRole('regular'), interestedJobController);
    app.all('/jobs/:jobId(\\d+)/interested', methodNotAllowed);
    app.get('/jobs/:jobId(\\d+)/candidates', requireRole('business'), listCandidatesJobController);
    app.all('/jobs/:jobId(\\d+)/candidates', methodNotAllowed);
    app.get('/jobs/:jobId(\\d+)/candidates/:userId(\\d+)', requireRole('business'), getCandidateJobController);
    app.all('/jobs/:jobId(\\d+)/candidates/:userId(\\d+)', methodNotAllowed);
    app.patch('/jobs/:jobId(\\d+)/candidates/:userId(\\d+)/interested', requireRole('business'), inviteJobController);
    app.all('/jobs/:jobId(\\d+)/candidates/:userId/interested', methodNotAllowed);
    app.get('/jobs/:jobId(\\d+)/interests', requireRole('business'), interestListJobController);
    app.all('/jobs/:jobId(\\d+)/interests', methodNotAllowed);
    

    // NEGOTIATIONS
    app.post('/negotiations', requireRole('regular', 'business'), startNegotiationController);
    app.all('/negotiations', methodNotAllowed);
    app.get('/negotiations/me', requireRole('regular', 'business'), getNegotiationController);
    app.all('/negotiations/me', methodNotAllowed);
    app.patch('/negotiations/me/decision', requireRole('regular', 'business'), makeDecisionController);
    app.all('/negotiations/me/decision', methodNotAllowed);
    app.post('/negotiations/me/finalize', requireRole('business'), finalizeEarlyController);
    app.all('/negotiations/me/finalize', methodNotAllowed);

    // 404
    app.use((req, res) => res.status(404).json({ error: 'Path Not Found'}));

    // global error handler
    app.use((err, req, res, next) => {
        console.error(err);
        res.status(500).json( { error: 'Server Error'})
    });

    return app;
}

module.exports = { create_app };
