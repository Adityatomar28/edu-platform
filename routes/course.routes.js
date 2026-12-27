import express from "express";
import { createCourse, getPublishedCourses, publishCourse, updateCourse } from "../controllers/course.controllers.js";
import { isAuthenticated, restrictTo } from "../middleware/auth.middleware.js";
import { validateCreateCourse, validatePagination, validatePublishCourse, validateUpdateCourse } from "../middleware/validaton.middleware.js";

const router = express.Router()

//anyone can see published courses
router.get('/',validatePagination,getPublishedCourses);

//only instructors
router.post('/',isAuthenticated,restrictTo('instructor'),validateCreateCourse,createCourse);
router.patch('/:courseId',isAuthenticated,restrictTo('instructor'),validateUpdateCourse,updateCourse);
router.patch('/:courseId/publish',isAuthenticated,restrictTo('instructor'),validatePublishCourse,publishCourse);

export default router;
