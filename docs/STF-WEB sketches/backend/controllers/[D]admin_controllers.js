import { db } from '../configs/db.js';

//GET /students
//Query users joining with user_teams and teams. Use a query param: /api/admin/students?team=music
export const getStudents = async (res, req) => {

}

// GET /students/filter: 
// The "Admin Workflow" endpoint. Allows filtering by team, year_level, and course.
export const getStudentsFilter = async (res, req) => {

}


// POST /api/announcements 
// (Admin posts a new notice).
export const announcements = async (res, req) => {

}

// GET /availability/summary
// A query that counts how many STUDENTS are "Busy" vs "Free" in 1-hour blocks for a specific day.
export const getStudentAvailability = async (res, req) => {

}

export const status = async (res, req) => {

}


// GET /admin/manpower-report (Admin)
// This is the "Centralized Dashboard" job. It should return:
// Total Active Manpower: (Users online + users not currently in class).
// Conflict Alerts: Students whose "Major" subjects have moved and now clash with "Duties."

