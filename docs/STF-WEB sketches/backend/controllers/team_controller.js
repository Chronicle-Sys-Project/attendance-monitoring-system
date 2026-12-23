// team_controller.js
import { db } from '../configs/db.js';

//--- TEAM LOGIC ---

// GET /api/teams
export const getAllTeams = async (req, res) => {

}

// POST /api/teams
// For ADMINS only in case if they are going to add new team
export const addTeam = async (req, res) => {

}

// DELETE /api/teams/:id
// For ADMINS only in case if they are going to remove a team
export const deleteTeam = async (req, res) => {

}

// PUT /api/teams/:id
export const updateTeamDetails = async (req, res) => {

}

// GET /api/teams/:id/members
// For TEAM LEADERS only: Get members of a specific team
export const getTeamMembers = async (req, res) => {

}

// POST /api/teams/:id/members
// For TEAM LEADERS only: Add a member to the team
export const addTeamMember = async (req, res) => {

}

// DELETE /api/teams/:id/members/:studentId
// For TEAM LEADERS only: Remove a member from the team
export const removeTeamMember = async (req, res) => {

}



