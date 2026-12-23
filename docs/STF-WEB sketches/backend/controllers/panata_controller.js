// panata_controller.js
import { db } from '../configs/db.js';

// --- PANATA GROUPS (for ADMIN) ---

// GET /api/panata
// For MONITOR and ADMIN only: Update team details (name, description)
export const getAllPanataGroups = async (req, res) => {

}

// ADDED
// GET /api/panata/:id/members
// For MONITOR and ADMIN only: Get members of a specific Panata group to manage assignments and monitor engagement
export const getPanataGroupMembers = async (req, res) => {

}

// POST /api/panata
// For ADMIN only: Create a new team if slots are full in all groups
export const createPanataGroup = async (req, res) => {

}

// DELETE /api/panata/:id
// For ADMIN only: Delete a team if it has no members or reassign members to other groups
export const deletePanataGroup = async (req, res) => {

}

//  POST /api/panata/:id/members
// For MONITOR and ADMIN only: Assign a student to a Panata group based on their preferences and available slots
export const assignStudentToPanataGroup = async (req, res) => {

}
