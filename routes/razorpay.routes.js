import express from "express";
import { createRazorpayOrder, VerifyPayments } from "../controllers/razorpay.controllers.js";
import { isAuthenticated } from "../middleware/auth.middleware.js";
import { validateCreateOrder, validatePaymentVerification } from "../middleware/validaton.middleware.js";

const router = express.Router()

router.post('/create-order',isAuthenticated,validateCreateOrder,createRazorpayOrder);
router.post('/verify-payment',isAuthenticated,validatePaymentVerification,VerifyPayments);

export default router;
