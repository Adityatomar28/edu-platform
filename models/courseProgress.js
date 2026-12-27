import mongoose from "mongoose";

const lectureProgressSchema = new mongoose.Schema({
    lecture:{
    type:mongoose.Schema.Types.ObjectId,
    ref:'Lecture',
    required:[true,'Lecture reference is required']
    },
    isCompleted:{
    type:Boolean,
    default:false
    },
    watchTime:{
    type:Number,
    default:0,
    },
    lastWatched:{
    type:Date,
    default:Date.now
    }
})

const courseProgressSchema = new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:[true,"User refrence is required"],
    },
    //without this we cannot tell which course the progress belongs to
    course:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Course",
        required:[true,"Course reference is required"],
    },
    isCompleted:{
        type:Boolean,
        default:false
    },
    completionPercentage:{
        type:Number,
        default:0,
        min:0,
        max:100
    },
    //when you see this kind of array ->lot of docs going to be injected
    lectureProgress:[lectureProgressSchema],
    lastAccessed:{
        type:Date,
        default:Date.now

    }
},
{
    timestamps:true,
    toJSON:{virtuals:true},
    toObject:{virtuals:true},
}
);
//one progress document per user per course
courseProgressSchema.index({user:1,course:1},{unique:true});

//calcaualte course completion
courseProgressSchema.pre('save',function(){
    if(this.lectureProgress.length > 0){
        const completedLectures = this.lectureProgress.filter(lp => lp.isCompleted).length
        this.completionPercentage = Math.round((completedLectures/this.lectureProgress.length)*100)
        this.isCompleted = this.completionPercentage === 100
    }
})

//update last accessed
courseProgressSchema.methods.updateAccessed = function(){
    this.lastAccessed = Date.now()
    return this.save({validateBeforeSave:false})
}

export const CourseProgress = mongoose.model('CourseProgress',courseProgressSchema);

