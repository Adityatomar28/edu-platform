import { Course } from "../models/course.model.js";
import { ApiError, catchAsync } from "../middleware/error.middleware.js";

//only these fields can come from the client
//Instructor, isPublished and enrolledStudent must never be set directly from the body
const EDITABLE_FIELDS = ['title','subtitle','description','category','level','price','thumbnail']

const pickEditableFields = (body) => {
    const fields = {}
    for(const key of EDITABLE_FIELDS){
        if(body[key] !== undefined) fields[key] = body[key]
    }
    return fields
}

//being an instructor is not enough, the course must belong to this instructor
const findOwnCourse = async (courseId,userId) => {
    const course = await Course.findById(courseId)
    if(!course) throw new ApiError("Course not found",404)
    if(!course.Instructor.equals(userId)){
        throw new ApiError("You can only change your own courses",403)
    }
    return course
}

export const createCourse = catchAsync(async(req,res) => {
    //isPublished is false by default, so a new course starts as a draft
    const course = await Course.create({
        ...pickEditableFields(req.body),
        Instructor:req.id, //comes from the login token, not from the client
    })
    res.status(201).json({success:true,course})
})

export const updateCourse = catchAsync(async(req,res) => {
    const course = await findOwnCourse(req.params.courseId,req.id)
    course.set(pickEditableFields(req.body))
    await course.save()
    res.status(200).json({success:true,course})
})

export const publishCourse = catchAsync(async(req,res) => {
    const course = await findOwnCourse(req.params.courseId,req.id)
    course.isPublished = req.body.isPublished
    await course.save()
    res.status(200).json({success:true,course})
})

//public, so drafts and the list of enrolled students are never sent
export const getPublishedCourses = catchAsync(async(req,res) => {
    const page = Number(req.query.page) || 1
    const limit = Number(req.query.limit) || 10
    const filter = {isPublished:true}

    const [courses,total] = await Promise.all([
        Course.find(filter)
            .select('-enrolledStudent')
            .sort({createdAt:-1,_id:-1}) //_id keeps the order fixed when dates are equal
            .skip((page-1)*limit)
            .limit(limit)
            .populate({path:'Instructor',select:'name avatar'}),
        Course.countDocuments(filter),
    ])
    res.status(200).json({
        success:true,
        page,
        totalPages:Math.ceil(total/limit),
        total,
        courses,
    })
})
