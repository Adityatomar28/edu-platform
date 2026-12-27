//users cannot choose their own role, so the project owner sets it from the terminal
//usage: node scripts/setRole.js teacher@example.com instructor
import "dotenv/config"
import mongoose from "mongoose";
import { User } from "../models/user.model.js";

const [email,role] = process.argv.slice(2)
try {
    if(!email || !role) throw new Error("Usage: node scripts/setRole.js <email> <role>")
    if(!process.env.MONGO_URI) throw new Error("MONGO_URI is not defined")
    await mongoose.connect(process.env.MONGO_URI)
    const user = await User.findOneAndUpdate({email:email.toLowerCase()},{role},{runValidators:true})
    if(!user) throw new Error("User not found")
    console.log(`${email} is now ${role}`)
} catch (error) {
    console.error(error.message)
    process.exitCode = 1
} finally {
    await mongoose.disconnect()
}
