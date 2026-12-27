import Razorpay from "razorpay";
import crypto from "crypto"
import {Course} from "../models/course.model.js";
import { CoursePurchase } from "../models/coursePurchase.model.js";
import { User } from "../models/user.model.js";
import { ApiError, catchAsync } from "../middleware/error.middleware.js";

//created on first use, so the rest of the app can run without razorpay keys
let razorpay;
const getRazorpay = () => {
    if(!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET){
        throw new ApiError("Payments are not configured",503)
    }
    razorpay ??= new Razorpay({
        key_id:process.env.RAZORPAY_KEY_ID,
        key_secret:process.env.RAZORPAY_KEY_SECRET,
    });
    return razorpay;
}

export const createRazorpayOrder = catchAsync(async(req,res) =>{
    //user logged in hai ki nhi ise pta pd jayega 
    const userId = req.id
    const {courseId} = req.body

    const course = await Course.findOne({_id:courseId,isPublished:true}) //drafts cannot be bought
    if(!course) throw new ApiError("Course not found",404)

    const client = getRazorpay()
    let order;
    try {
        order = await client.orders.create({
            //price comes from our database, never from the client
            amount:Math.round(course.price*100), //amount in paise, must be a whole number
            currency:"INR",
            receipt: `course_${courseId}`,
            notes:{courseId,userId}
        })
    } catch (error) {
        console.error("Razorpay order failed",error)
        throw new ApiError("Could not create payment order",502)
    }

    await CoursePurchase.create({
        course:courseId,
        user:userId,
        amount:course.price,
        currency:"INR",
        status:"pending",
        paymentMethod:"razorpay",
        paymentId:order.id,
    })

    res.status(200).json({
        success:true,
        order,
        course:{
            name:course.title,
            description:course.description,
        }
    })
})

export const VerifyPayments = catchAsync(async(req,res) =>{
    const{razorpay_order_id,razorpay_payment_id,razorpay_signature} = req.body;

    if(!process.env.RAZORPAY_KEY_SECRET){
        throw new ApiError("Payments are not configured",503)
    }
    //razorpay signs "order_id|payment_id" with our secret, we do the same and compare
    const expected = Buffer.from(
        crypto
        .createHmac("sha256",process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex')
    )
    const received = Buffer.from(razorpay_signature)

    //timingSafeEqual throws if lengths differ so check the length first
    const isAuthentic = expected.length === received.length
        && crypto.timingSafeEqual(expected,received)
    if(!isAuthentic) throw new ApiError("Payment verification failed",400)

    //user:req.id makes sure nobody can claim another user's order
    const purchase = await CoursePurchase.findOne({paymentId:razorpay_order_id,user:req.id})
    if(!purchase) throw new ApiError("Purchase not found",404)

    if(purchase.status === "pending"){
        //both updates are safe to repeat, and status changes last,
        //so if something fails in between the client can simply try again
        await User.updateOne(
            {_id:req.id,"enrolledCourses.course":{$ne:purchase.course}},
            {$push:{enrolledCourses:{course:purchase.course}}}
        )
        await Course.updateOne(
            {_id:purchase.course},
            {$addToSet:{enrolledStudent:req.id}}
        )
        purchase.status = "completed"
        await purchase.save()
    }

    res.status(200).json({
        success:true,
        message:"Payment verified, you are enrolled",
        courseId:purchase.course,
    })
})
