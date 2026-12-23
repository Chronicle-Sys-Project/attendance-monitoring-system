// task_controller.js
import { db } from '../configs/db.js';


// GET /api/tasks
export const getTasks = async (req, res) => {

}

// POST /api/tasks
// For TEAM LEAD and ADMIN only: Send targeted notifications to students or teams based on engagement metrics or schedule changes
export const createTask = async (req, res) => {

}

// PUT /api/tasks/:id
export const updateTask = async (req, res) => {

}

// DELETE /api/tasks/:id
export const deleteTask = async (req, res) => {

}

// PUT /api/tasks/:id/record
// For STUDENT only: Update task completion status, log time spent, and provide feedback on task difficulty or relevance to help improve future task assignments and scheduling (Energy drain score)
export const updateTaskRecord = async (req, res) => {

}


// REMOVE
// POST /api/tasks/:id/urgency
export const determineUrgency = async (req, res) => {

}
