// schedule_controller.js

import { db } from '../configs/db.js';

// GET /api/schedules/me
export const getMySchedule = async (req, res) => {

}

// POST /api/schedules/personal
// For Students with schedules outside the system
export const createPersonalSchedule = async (req, res) => {

}

export const updatePersonalSchedule = async (req, res) => {
    
}

export const deletePersonalSchedule = async (req, res) => {

}


export const requestScheduleChange = async (req, res) => {

}

// POST /api/schedules/exceptions
export const logScheduleExceptions = async (req, res) => {

}




// For MONITOR and ADMIN only: Manually adjust schedules for students or teams in case of conflicts or special circumstances

// GET /api/schedules/venues/availability
export const getVenueAvailability = async (req, res) => {

}

// GET /api/schedules/events
export const getEvents = async (req, res) => {

}

// POST /api/schedules/events
export const createEvent = async (req, res) => {

}

// PUT /api/schedules/events/:id
export const updateEvent = async (req, res) => {

}


// just need a way to automatically put the ge schedules and team schedules into the master calendar and then students can see their personalized schedule based on their team and ge schedules.