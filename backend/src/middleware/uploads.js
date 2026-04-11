'use strict';

const multer = require('multer');
const path = require('path');
const fs = require('fs');

function createUploader(destination, allowedTypes){
    // storage
    const storage = multer.diskStorage({
        destination: (req, res, cb) => {
            fs.mkdirSync(destination(req), { recursive: true });
            cb(null, destination(req));
        },
        filename: (req, file, cb) => { // should we defend against same name files?
            const ext = path.extname(file.originalname);
            cb(null, `${path.basename(file.originalname, ext)}${ext}`);
        }
    });

    // filetype validation
    const fileFilter = (req, file, cb) => {
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('invalid_file_type'), false);
        }
    };

    return multer({ storage, fileFilter });
}

function uploadMiddleware(upload){
    return (req, res, next) => {
        upload.single('file')(req, res, (err) => {
            if (err) return res.status(400).json({ error: 'Invalid file type' });
            next();
        });
    };
}

const imgTypes = ['image/png', 'image/jpeg'];
const docTypes = ['application/pdf'];

const uploadUserAvatar = createUploader(
    (req) => `uploads/users/${req.auth.id}`,
    imgTypes
);
const uploadUserResume = createUploader(
    (req) => `uploads/users/${req.auth.id}`,
    docTypes
);
const uploadBusinessAvatar = createUploader(
    (req) => `uploads/business/${req.auth.id}`,
    imgTypes
);
const uploadQualificationDoc = createUploader(
    (req) => `uploads/users/${req.auth.id}/qualifications`,
    docTypes
);

module.exports = {
    uploadUserAvatar,
    uploadUserResume,
    uploadBusinessAvatar,
    uploadQualificationDoc,
    uploadMiddleware
};
