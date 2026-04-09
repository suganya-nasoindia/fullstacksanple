const express = require('express');
const router = express.Router();
const authCtrl = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');
const { authRateLimiter } = require('../middleware/rateLimit.middleware');
const { validate, signupSchema, loginSchema } = require('../utils/validators');

router.post('/signup', authRateLimiter, validate(signupSchema), authCtrl.signup);
router.post('/login',  authRateLimiter, validate(loginSchema),  authCtrl.login);
router.post('/refresh', authCtrl.refresh);
router.post('/logout',  protect, authCtrl.logout);
router.post('/logout-all', protect, authCtrl.logoutAll);
router.get('/me', protect, authCtrl.getMe);

module.exports = router;
