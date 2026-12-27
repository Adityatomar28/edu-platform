import express from "express";
import { authenticateUser, createUserAccount, getCurrentUserProfile, signOutUser } from "../controllers/user.controllers.js";
import { isAuthenticated } from "../middleware/auth.middleware.js";
import { validateSignin, validateSignup } from "../middleware/validaton.middleware.js";

const router = express.Router()

router.post('/signup',validateSignup,createUserAccount);
router.post('/signin',validateSignin,authenticateUser);
router.post('/signout',signOutUser);
router.get('/profile',isAuthenticated,getCurrentUserProfile);

export default router;
