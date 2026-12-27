//i want to create a method that will create a user account
import {User} from "../models/user.model.js";
import { ApiError, catchAsync } from "../middleware/error.middleware.js";
import { cookieOptions, generateToken } from "../utils/generateToken.js";

export const createUserAccount = catchAsync(async(req,res) => {
    //role is not read from the body, otherwise anyone could sign up as admin
    const {name,email,password} = req.body

    //validations are done in the route by validateSignup
    const existingUser = await User.findOne({email:email.toLowerCase()})

    if(existingUser){
        throw new ApiError('User already exist',400);
    }
    const user = await User.create({
        name,
        email:email.toLowerCase(),
        password,
    })
    await user.updateLastActive();
    generateToken(res,user,'Account created Successfully')
});

export const authenticateUser = catchAsync(async(req,res) => {
    const {email,password} = req.body

    //password has select:false in the schema so we have to ask for it
    const user = await User.findOne({email:email.toLowerCase()}).select('+password')

    if(!user || !(await user.comparePassword(password))){
        throw new ApiError("Invalid email or password",401);
    }
    await user.updateLastActive()
    generateToken(res,user,`Welcome back ${user.name}`);
});


export const signOutUser = catchAsync(async(_,res) => {
    res.clearCookie('token',cookieOptions())
    res.status(200).json({
        success:true,
        message:"Signed out successfully",
    });
});

//req.id is set by isAuthenticated
export const getCurrentUserProfile = catchAsync(async(req,res) => {
    const user = await User.findById(req.id)
      .populate({
        path: "enrolledCourses.course",
        select: 'title thumbnail description'
      });
    if(!user){
        throw new ApiError("User not found",404);
    }
    //toJSON already includes the totalEnrolledCourses virtual
    res.status(200).json({
        success:true,
        data:user,
    });
});
