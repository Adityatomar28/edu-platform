import jwt from "jsonwebtoken";

//signout must use the same options, otherwise the browser may not clear the cookie
export const cookieOptions = () => ({
    httpOnly:true, //javascript in the browser cannot read it (XSS)
    sameSite:"strict", //not sent on requests coming from other sites (CSRF)
    secure:process.env.NODE_ENV === "production", //https only in production
});

//i can pass to the login signup
export const generateToken = (res,user,message)=>{
    //create a token
    //this user is from mongoose
    const token = jwt.sign({userId:user._id},process.env.SECRET_KEY,{
        expiresIn:"1d"
    }); 
    //token goes only in the cookie, sending it in the body would defeat httpOnly
    return res
    .status(200)
    .cookie("token",token,{
        ...cookieOptions(),
        maxAge:24*60*60*1000 //1 day
    }).json({
        success:true,
        message,
        user,
    })
}
