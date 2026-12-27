//must be the first import: imports run before any other code in this file
import "dotenv/config"
import express from 'express'
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import hpp from 'hpp';
import cors from "cors";
import cookieParser from 'cookie-parser';
import connectDB from './database/db.js'
import healthRoutes from './routes/health.routes.js'
import userRoutes from './routes/user.routes.js'
import courseRoutes from './routes/course.routes.js'
import razorpayRoutes from './routes/razorpay.routes.js'

//step 1 create app from the express so that the all the functionality can be transfer to this app
const app = express();
const PORT = process.env.PORT || 8000

//Global rate limiting Security
const limiter = rateLimit({
    windowMs:15*60*1000, //15minutes
    limit:100, //limit each IP to 100 request per window
    message:"Too many request from this IP,please try later",
});

// logging middleware
if(process.env.NODE_ENV === "development"){
   app.use(morgan('dev'))
}

//security middleware
app.use(helmet());

//CORS Configuration
//before the limiter, so the browser can also read "too many requests" responses
app.use(cors({
    origin:process.env.CLIENT_URL || "http://localhost:5173",
    credentials:true,
    methods:["GET","POST","PUT","DELETE","PATCH","HEAD","OPTIONS"],
    allowedHeaders:[
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "device-remember-token",
        "Access-Control-Allow-Origin",
        "Origin",
        "Accept",

    ],
}))
app.use("/api",limiter);

//Body Parser middleware
app.use(express.json({limit:'10kb'}))
app.use(express.urlencoded({extended:true,limit:"10kb"}))
app.use(cookieParser())

//express 5 made req.query read only, hpp needs to change it, so make it writable first
app.use((req,res,next) => {
    Object.defineProperty(req,'query',{value:req.query,writable:true,configurable:true,enumerable:true})
    next()
})
//after the body parsers, because it also checks the form body
app.use(hpp());


//Api Routes
app.use("/health",healthRoutes);
app.use("/api/v1/user",userRoutes);
app.use("/api/v1/course",courseRoutes);
app.use("/api/v1/payment",razorpayRoutes);


//404 handler, after all the routes
app.use((req,res) => {
    res.status(404).json({
        status:"error",
        message:"Route not found !!",
    });
});

//Global Error Handler
//should be always at bottom, it only catches errors from things registered above it
app.use((err, req, res, next) => {
    console.error(err);

    res.status(err.statusCode || 500).json({
        status: 'error',
        message: err.message || 'Internal server error',
        ...(err.errors?.length && { errors: err.errors }),
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});


//connect to the database first, then listen on the port
try {
    await connectDB()
    app.listen(PORT,() =>{
        console.log(`Server is running at ${PORT} in ${process.env.NODE_ENV} mode`)
    })
} catch (error) {
    console.error(error.message)
    process.exit(1)
}
