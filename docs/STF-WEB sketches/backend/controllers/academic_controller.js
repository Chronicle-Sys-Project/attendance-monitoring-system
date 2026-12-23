// academic_controller.js

import { db } from '../configs/db.js';


// GET /api/academic/semesters/current
export const getCurrentSemester = async (req, res) => {
    
}

// GET /api/academic/subjects
export const getAllSubjects = async (req, res) => {

}

// GET /api/academic/sections
export const getSectionsBySubject = async (req, res) => {

}

// POST /api/academic/sections/:id/enroll
// ADMIN only
export const assignStudentToSection = async (req, res) => {

}

// GET /api/academic/policies/:contextId
export const getGradingPolicy = async (req, res) => {

}

// POST /api/academic/policies
export const setGradingPolicy = async (req, res) => {

}


// PUT /api/academic/policies
// ADDED
export const updateGradingPolicy = async (req, res) => {

}

// POST /api/academic/scores/ge
// ADMIN only (do we need these following three endpoints?)
export const scoreStudentGE = async (req, res) => {

}

// POST /api/academic/scores/aevm
// ADMIN only 
export const scoreStudentAEVM = async (req, res) => {

}

// GET /api/academic/scores/final/:studentId
// For ADMINS only: 
export const getStudentGrades = async (req, res) => {

}

// GET /api/academic/records/students
export const getAllStudentsGrades = async (req, res) => {

}

// GET /api/academic/records/me
export const getMyRecords = async (req, res) => {

}

// GET /api/academic/grades/me
export const getMyGrades = async (req, res) => {

}


