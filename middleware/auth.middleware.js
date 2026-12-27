import { ApiError, catchAsync } from "./error.middleware.js";
import jwt from 'jsonwebtoken'
import { User } from "../models/user.model.js";

export const isAuthenticated = catchAsync(async(req,res,next) => {
    const token = req.cookies.token

    if(!token){
        throw new ApiError("You are not logged in",401);
    }
    try {
        const decoded = jwt.verify(token,process.env.SECRET_KEY);
        req.id = decoded.userId;
    } catch (error) {
        throw new ApiError("JWT Token error",401);
    }
    next()
})

//use after isAuthenticated, for example restrictTo('instructor')
//401 means we do not know who you are, 403 means we know you but you are not allowed
export const restrictTo = (...roles) => catchAsync(async(req,res,next) => {
    //role is read from the database and not from the token, so a role change works immediately
    const user = await User.findById(req.id).select('role')
    if(!user){
        throw new ApiError("User not found",401);
    }
    if(!roles.includes(user.role)){
        throw new ApiError("You are not allowed to do this",403);
    }
    next()
})
