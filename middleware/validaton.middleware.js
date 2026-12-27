import { body, param, query, validationResult } from 'express-validator';
import { ApiError } from './error.middleware.js';

export const validate = (validations) => {
    return async (req, res, next) => {
        // Run all validations
        await Promise.all(validations.map(validation => validation.run(req)));

        const errors = validationResult(req);
        if (errors.isEmpty()) {
            return next();
        }

        const extractedErrors = errors.array().map(err => ({
            field: err.path,
            message: err.msg
        }));

        throw new ApiError('Validation failed', 400, extractedErrors);
    };
};

// Common validation chains
export const commonValidations = {
    pagination: [
        query('page')
            .optional()
            .isInt({ min: 1 })
            .withMessage('Page must be a positive integer'),
        query('limit')
            .optional()
            .isInt({ min: 1, max: 100 })
            .withMessage('Limit must be between 1 and 100')
    ],
    
    objectId: (field) => 
        param(field)
            .isMongoId()
            .withMessage(`Invalid ${field} ID format`),

    email: 
        body('email')
            .isEmail()
            .normalizeEmail()
            .withMessage('Please provide a valid email'),

    password: 
        body('password')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters long')
            .matches(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*])/)
            .withMessage('Password must contain at least one number, one uppercase letter, one lowercase letter, and one special character'),

    name:
        body('name')
            .trim()
            .isLength({ min: 2, max: 50 })
            .withMessage('Name must be between 2 and 50 characters')
            .matches(/^[a-zA-Z\s]*$/)
            .withMessage('Name can only contain letters and spaces'),

    price:
        body('price')
            .isFloat({ min: 0 })
            .withMessage('Price must be a positive number'),

    url:
        body('url')
            .isURL()
            .withMessage('Please provide a valid URL')
};

// User validation chains
export const validateSignup = validate([
    commonValidations.name,
    commonValidations.email,
    commonValidations.password
]);

export const validateSignin = validate([
    commonValidations.email,
    body('password')
        .notEmpty()
        .withMessage('Password is required')
]);

// Course validation chains
const courseText = (field, max) =>
    body(field)
        .isString()
        .trim()
        .isLength({ min: 1, max })
        .withMessage(`${field} must be between 1 and ${max} characters`);

const courseThumbnail = () =>
    body('thumbnail').isURL().withMessage('Thumbnail must be a valid URL');

const coursePrice = () =>
    body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number');

const optionalCourseFields = () => [
    courseText('subtitle', 200).optional(),
    courseText('description', 5000).optional(),
    body('level')
        .optional()
        .isIn(['beginner', 'intermediate', 'advanced'])
        .withMessage('Please select a valid course level')
];

export const validateCreateCourse = validate([
    courseText('title', 100),
    courseText('category', 100),
    coursePrice(),
    courseThumbnail(),
    ...optionalCourseFields()
]);

export const validateUpdateCourse = validate([
    commonValidations.objectId('courseId'),
    courseText('title', 100).optional(),
    courseText('category', 100).optional(),
    coursePrice().optional(),
    courseThumbnail().optional(),
    ...optionalCourseFields()
]);

export const validatePublishCourse = validate([
    commonValidations.objectId('courseId'),
    body('isPublished')
        .isBoolean({ strict: true })
        .withMessage('isPublished must be true or false')
]);

export const validatePagination = validate(commonValidations.pagination);

export const validateCreateOrder = validate([
    body('courseId')
        .isMongoId()
        .withMessage('Please provide a valid course ID')
]);

export const validatePaymentVerification = validate([
    body(['razorpay_order_id', 'razorpay_payment_id', 'razorpay_signature'])
        .isString()
        .notEmpty()
        .withMessage('Payment details are required')
]);

export const validatePasswordChange = validate([
    body('currentPassword')
        .notEmpty()
        .withMessage('Current password is required'),
    body('newPassword')
        .notEmpty()
        .withMessage('New password is required')
        .custom((value, { req }) => {
            if (value === req.body.currentPassword) {
                throw new Error('New password must be different from current password');
            }
            return true;
        })
        .matches(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*])/)
        .withMessage('Password must contain at least one number, one uppercase letter, one lowercase letter, and one special character')
]);