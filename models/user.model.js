import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";



const UserSchema = new mongoose.Schema({
    //here u see objects 
    name:{
    type:String,
    required:[true,'Name is required'],
    trim:true,
    maxLength:[50,'Name cannot exceed 50 character']
    },
    email:{
    type:String,
    required:[true,'Email is required'],
    trim:true,
    unique:true,
    lowercase:true,
    //Regexr
    match: [/^[\w\-.+]+@([\w-]+\.)+[\w-]{2,}$/, "Please provide a valid email"],
    },
    password:{
    type:String,
    required:[true,'password is required'],
    minLength:[8,'Password must be at least 8 character'],
    select:false
    },
    role:{
        type:String,
        //it is like option that we are booking seat in bus we have options of selecting side,upper,middle
        enum:{
            values:['student','instructor','admin'],
            message:'Please select a valid role'
        },
        default:'student'

    },
    avatar:{
        type:String,
        default:'default-avatar.png'
    },
    bio:{
        type:String,
        maxLength:[200,'Bio cannot exceed 200 character']
    },
    enrolledCourses:[{
        //what course you are enrolled in refer one of the course
        course:{
            type:mongoose.Schema.Types.ObjectId,
            ref:'Course'
        },
        enrolledAt:{
            type:Date,
            default:Date.now
        }
    }],
    createdCourses:[{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Course'
    }],
    resetPasswordToken:String,
    resetPasswordExpiry:Date,
    lastActive:{
        type:Date,
        default:Date.now
    }
},{
    timestamps:true,
    toJSON:{
        virtuals:true,
        //runs whenever a user is sent as JSON, so secrets can never leak in a response
        transform:(doc,ret) => {
            delete ret.password
            delete ret.resetPasswordToken
            delete ret.resetPasswordExpiry
            return ret
        }
    },
    toObject:{virtuals:true}

});
//hashing the Password
//use async because when you hash your password it goes to multiple round of cryptography takes little time 
//use function not arrow function beacuse they need to know the context
UserSchema.pre('save',async function(){
    //without this check the hash would be hashed again on every save
    if(!this.isModified('password')){
        return;
    }
    //mongoose 9 does not pass next to async hooks, returning is enough
    this.password = await bcrypt.hash(this.password,12)
});
//compare password when user log in it check from hashed password 
UserSchema.methods.comparePassword = async function(enterPassword){
    return await bcrypt.compare(enterPassword,this.password)
}
UserSchema.methods.getResetPasswordToken = function(){
    const resetToken = crypto.randomBytes(20).toString('hex')
    this.resetPasswordToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex')
        this.resetPasswordExpiry = Date.now() + 10*60*1000 //10min
        return resetToken

        // one token is sent to te database and one token is sent to user 
}
UserSchema.methods.updateLastActive = function(){
    this.lastActive = Date.now()
    return this.save({validateBeforeSave:false});
}

//Virtuals ->calacualative filed suppose i want to find how mnay course you are enrolled in ?
UserSchema.virtual('totalEnrolledCourses').get(function(){
    //enrolledCourses can be missing if the query did not select it
    return this.enrolledCourses?.length ?? 0
})


//in this User is a standard way to call user and in database all got converted in lowercase
export const User = mongoose.model('User',UserSchema)
