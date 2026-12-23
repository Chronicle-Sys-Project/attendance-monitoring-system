export type Role = "guest" | "student" | "leader" | "admin" | "superadmin";

export const ROLES: { id: Role; label: string }[] = [
  { id: "guest", label: "Guest" },
  { id: "student", label: "Student" },
  { id: "leader", label: "Student Leader" },
  { id: "admin", label: "Admin" },
  { id: "superadmin", label: "Super Admin" },
];

export const DEPARTMENTS = [
  "Accountancy", "Agriculture", "Arts and Sciences", "Business Administration",
  "Communication", "Computer Studies", "Criminology", "Education",
  "Engineering and Architecture", "International Relations", "Law",
  "Medical Technology", "Medicine", "Midwifery", "Music", "Nursing",
  "Physical Therapy", "Respiratory Therapy",
];

export const PANATA_GROUPS = [
  "CAS1-CCR","CAS2","CAS3","CAS4","CBA1","CBA2","CEA1","CEA2","CEA3","CED-COM",
  "CICS1","CICS2","CICS3","CICS4","CICS5","CMT1","CMT2","CMT3",
  "COA1","COA2","COA3","COC1","COC2","CON-CRT-CPT-CMW","SOIR",
];

export const STF_TEAMS = [
  { id: "music", icon: "🎵", name: "Music Team", desc: "Worship leading, choir, and instrumental coordination across services and concerts." },
  { id: "livestream", icon: "📡", name: "Livestream Team", desc: "Audio/video broadcast of services, conferences, and STF-NEU institutional events." },
  { id: "video", icon: "🎥", name: "Video Team", desc: "Documentation, highlights, recap reels and post-production of campus activities." },
  { id: "photo", icon: "📸", name: "Photography Team", desc: "Event photography, profiling, and visual archive of STF-NEU history." },
  { id: "writers", icon: "✍️", name: "Writers Team", desc: "Chronicles articles, devotionals, scripts, and editorial coverage." },
  { id: "dga", icon: "🎨", name: "DGA (Digital Graphics & Animations)", desc: "Posters, motion graphics, and digital identity for STF-NEU campaigns." },
];

export const RECENT_EVENTS = [
  { title: "STF Choir Concert Batch 3", date: "Nov 22, 2025", venue: "NEU Cathedral of Faith", img: "🎼" },
  { title: "CBI Peer Counseling Seminar", date: "Nov 15, 2025", venue: "Tanchoco Hall", img: "🧑‍🤝‍🧑" },
  { title: "STF Photo Profiling", date: "Nov 09, 2025", venue: "M-Building Lobby", img: "📷" },
  { title: "Research Field Work", date: "Oct 28, 2025", venue: "Bulacan Outreach Site", img: "🔬" },
];

export type ScheduleCategory =
  | "major" | "ge" | "panata" | "stf" | "personal" | "event";

export interface ScheduleItem {
  day: string;
  start: string;
  end: string;
  title: string;
  venue: string;
  category: ScheduleCategory;
  locked?: boolean;
}

export const CATEGORY_META: Record<ScheduleCategory, { label: string; color: string; bg: string }> = {
  major:    { label: "Major Subject",    color: "var(--teal-dark)",       bg: "color-mix(in oklab, var(--teal-dark) 14%, white)" },
  ge:       { label: "GE / Minor",       color: "var(--teal-medium)",     bg: "color-mix(in oklab, var(--teal-medium) 14%, white)" },
  panata:   { label: "Panata",           color: "var(--gold)",            bg: "color-mix(in oklab, var(--gold) 22%, white)" },
  stf:      { label: "STF Team",         color: "var(--slate-secondary)", bg: "color-mix(in oklab, var(--slate-secondary) 14%, white)" },
  personal: { label: "Personal",         color: "#6B7280",                bg: "#F1F2F4" },
  event:    { label: "Institutional",    color: "var(--warning-amber)",   bg: "color-mix(in oklab, var(--warning-amber) 18%, white)" },
};

export const WEEK_SCHEDULE: ScheduleItem[] = [
  { day: "Mon", start: "10:00", end: "13:00", title: "MS Lab", venue: "M415 A", category: "major", locked: true },
  { day: "Mon", start: "16:00", end: "16:30", title: "Komiti", venue: "Sagana Condo Bldg 1", category: "stf", locked: true },
  { day: "Mon", start: "19:00", end: "21:00", title: "MS Lecture", venue: "M415 A", category: "major", locked: true },
  { day: "Tue", start: "11:30", end: "13:00", title: "Art Appreciation", venue: "M414 B", category: "ge", locked: true },
  { day: "Wed", start: "19:00", end: "21:00", title: "OOP Lecture", venue: "M411 A", category: "major", locked: true },
  { day: "Thu", start: "07:00", end: "10:00", title: "Advanced Statistics", venue: "M413 B", category: "major", locked: true },
  { day: "Thu", start: "10:00", end: "13:00", title: "OOP Lab", venue: "M102", category: "major", locked: true },
  { day: "Thu", start: "13:30", end: "15:00", title: "Sosyedad at Literatura", venue: "IS 233 B", category: "ge", locked: true },
  { day: "Fri", start: "15:00", end: "17:00", title: "PE4", venue: "IS 234 B", category: "ge", locked: true },
  { day: "Sat", start: "07:00", end: "10:00", title: "Networking Concepts Lab", venue: "M106", category: "major", locked: true },
  { day: "Sat", start: "10:00", end: "11:30", title: "DAA", venue: "M414 B", category: "major", locked: true },
  { day: "Sat", start: "17:30", end: "19:00", title: "DGA Multimedia Training", venue: "M411 A", category: "stf", locked: true },
  { day: "Sat", start: "19:00", end: "21:00", title: "Networking Concepts Lecture", venue: "M413 A", category: "major", locked: true },
  { day: "Sun", start: "06:45", end: "10:00", title: "Tupad", venue: "Sagana Homes 1", category: "panata", locked: true },
  { day: "Sun", start: "14:30", end: "15:00", title: "Pulong Panata", venue: "Church", category: "panata", locked: true },
];

export const TASKS = [
  { title: "Submit OOP Lab Activity 6", target: "BSCS-3A · OOP",         deadline: "Dec 04, 2025 11:59 PM", assignedBy: "Prof. R. Castillo", priority: "High",   status: "Pending"   },
  { title: "DGA Poster — Choir Concert Batch 4", target: "STF DGA Team", deadline: "Dec 02, 2025 06:00 PM", assignedBy: "Ate M. Sandoval",   priority: "High",   status: "Pending"   },
  { title: "Panata Reflection Paper Week 12", target: "CICS3 Panata",     deadline: "Dec 01, 2025 10:00 PM", assignedBy: "Kuya J. Ramirez",   priority: "Medium", status: "Submitted" },
  { title: "Networking Concepts Quiz Reviewer", target: "BSCS-3A",       deadline: "Nov 30, 2025 11:59 PM", assignedBy: "Prof. L. Domingo",  priority: "Medium", status: "Submitted" },
  { title: "Art Appreciation Museum Visit Writeup", target: "GE Section M414B", deadline: "Nov 28, 2025 08:00 AM", assignedBy: "Prof. C. Velasco", priority: "Low", status: "Graded" },
  { title: "Sosyedad at Literatura Reaction Paper", target: "GE Section IS233B", deadline: "Nov 25, 2025 11:59 PM", assignedBy: "Prof. F. Bautista", priority: "Medium", status: "Missing" },
  { title: "Komiti Weekly Minutes", target: "STF Komiti",                deadline: "Nov 24, 2025 09:00 PM", assignedBy: "Ptr. D. Aquino",   priority: "Low",    status: "Overdue"   },
];

export const ANNOUNCEMENTS = [
  { tab: "Team",          badge: "DGA Team",     title: "DGA Training moved to 5:30 PM Saturday", body: "Please bring your laptops and a copy of the Choir Concert assets folder. Snacks will be provided.", postedBy: "Ate M. Sandoval", audience: "DGA Team Members" },
  { tab: "Panata",        badge: "CICS3 Panata", title: "Pulong Panata this Sunday is in-person", body: "Tupad starts 6:45 AM in Sagana Homes 1. Pulong Panata follows at 2:30 PM at the main Church.", postedBy: "Kuya J. Ramirez", audience: "CICS3 Panata Group" },
  { tab: "GE Subjects",   badge: "Art Apprec.",  title: "Museum visit rescheduled to Dec 6",      body: "We will meet at NEU East Gate 7:00 AM sharp. Bring student ID and PHP 80 for entrance.", postedBy: "Prof. C. Velasco", audience: "M414 B Section" },
  { tab: "Institutional", badge: "STF-NEU",      title: "Evangelical Mission Rally — Dec 14",    body: "All STF teams report 1:00 PM at the Cathedral of Faith. Livestream and Video teams ingress at 11 AM.", postedBy: "STF Operations", audience: "All STF Members" },
  { tab: "Team",          badge: "Video Team",   title: "Choir Concert Batch 3 recap deadline",  body: "Final cut due Wednesday 9 PM. Color grading template is in the shared drive.", postedBy: "Kuya R. Lim", audience: "Video Team" },
];

export const ATTENDANCE_LOGS = [
  { session: "Pulong Panata",          category: "Panata",     date: "Nov 23, 2025", status: "Present", remarks: "—" },
  { session: "DGA Multimedia Training", category: "STF Teams", date: "Nov 22, 2025", status: "Late",    remarks: "Arrived 5:52 PM" },
  { session: "Art Appreciation",        category: "GE Subjects", date: "Nov 18, 2025", status: "Present", remarks: "—" },
  { session: "Komiti",                  category: "STF Teams", date: "Nov 17, 2025", status: "Excused", remarks: "Family obligation" },
  { session: "STF Choir Concert Batch 3", category: "Events",  date: "Nov 22, 2025", status: "Present", remarks: "Ushering" },
  { session: "Sosyedad at Literatura",  category: "GE Subjects", date: "Nov 13, 2025", status: "Absent",  remarks: "Unfiled" },
  { session: "Tupad",                   category: "Panata",    date: "Nov 16, 2025", status: "Present", remarks: "—" },
];

export const GROUP_MEMBERS = [
  { name: "Allyssa Mae Reyes",   id: "21-0431", course: "BS Computer Science", year: 3, attendance: 96, tasks: 92, status: "Active" },
  { name: "Jerico Tan",          id: "21-0518", course: "BS Computer Science", year: 3, attendance: 88, tasks: 78, status: "Active" },
  { name: "Krisha Mae Valdez",   id: "22-0214", course: "BS Information Tech",  year: 2, attendance: 100,tasks: 95, status: "Active" },
  { name: "Mark Vincent Diaz",   id: "21-0902", course: "BSEMC Game Dev",       year: 3, attendance: 74, tasks: 65, status: "Watchlist" },
  { name: "Patricia Anne Lim",   id: "23-0156", course: "BS Information Sys",   year: 1, attendance: 91, tasks: 88, status: "Active" },
  { name: "Ruzelle Anne Cruz",   id: "22-0671", course: "BSEMC Digital Anim",   year: 2, attendance: 82, tasks: 80, status: "Active" },
  { name: "Sean Patrick Garcia", id: "20-0312", course: "BS Computer Science", year: 4, attendance: 68, tasks: 70, status: "Watchlist" },
  { name: "Trisha Mae Santos",   id: "22-0489", course: "BS Information Tech",  year: 2, attendance: 94, tasks: 90, status: "Active" },
];

export const INSTITUTIONAL_EVENTS = [
  { date: "Dec 14, 2025", title: "Evangelical Mission Rally",   venue: "Cathedral of Faith", audience: "All STF Teams", lead: "STF Operations" },
  { date: "Dec 09, 2025", title: "STF Choir Orientation Batch 4", venue: "Music Hall",       audience: "Music Team",    lead: "Ptr. D. Aquino" },
  { date: "Dec 06, 2025", title: "Art Appreciation Museum Visit", venue: "Nat'l Museum",     audience: "GE M414 B",     lead: "Prof. C. Velasco" },
  { date: "Dec 03, 2025", title: "Snapseed Seminar",              venue: "M411 A",           audience: "Photo + DGA",   lead: "Ate M. Sandoval" },
  { date: "Nov 30, 2025", title: "Research Field Work",           venue: "Bulacan Site",     audience: "CAS3 Researchers", lead: "Prof. R. Mendoza" },
  { date: "Nov 27, 2025", title: "General Orientation",           venue: "Tanchoco Hall",    audience: "All 1st Years", lead: "OSAS" },
  { date: "Nov 24, 2025", title: "CBI Peer Counseling Seminar",   venue: "Tanchoco Hall",    audience: "Selected Leaders", lead: "Guidance Office" },
];

export const SESSION_OPTIONS = [
  "Video Team Practice", "Panata Session", "GE Attendance Check", "DGA Training", "Choir Orientation",
];

export const TEMPLATE_LIBRARY = {
  announcement: [
    { title: "Weekly Panata Reminder",        desc: "Standard pre-Sunday reminder with Tupad + Pulong Panata details.", creator: "Kuya J. Ramirez", lastUsed: "Nov 22, 2025" },
    { title: "STF Training Reschedule",       desc: "Notice template for shifted training times with venue change.",     creator: "Ate M. Sandoval", lastUsed: "Nov 18, 2025" },
    { title: "GE Section Make-up Class",      desc: "Make-up class announcement with attendance reminder.",              creator: "Prof. C. Velasco", lastUsed: "Nov 10, 2025" },
  ],
  task: [
    { title: "Reflection Paper Submission",   desc: "Panata weekly reflection paper task with rubric attached.",         creator: "Kuya J. Ramirez", lastUsed: "Nov 22, 2025" },
    { title: "Poster Brief — Event",          desc: "DGA poster task with specs, deadline, and approval workflow.",      creator: "Ate M. Sandoval", lastUsed: "Nov 19, 2025" },
    { title: "Recap Reel Assignment",         desc: "Video Team recap reel task template (90-second cut).",              creator: "Kuya R. Lim",      lastUsed: "Nov 15, 2025" },
  ],
  survey: [
    { title: "Event Feedback — Concert",      desc: "Post-event feedback survey for choir concerts.",                    creator: "STF Operations",  lastUsed: "Nov 23, 2025" },
    { title: "Team Availability Check",       desc: "Weekly availability survey for STF team scheduling.",               creator: "Ate M. Sandoval", lastUsed: "Nov 20, 2025" },
    { title: "GE Class Sentiment Pulse",      desc: "Mid-term sentiment pulse for GE sections.",                         creator: "Prof. C. Velasco", lastUsed: "Nov 08, 2025" },
  ],
};

export const GE_SUBJECTS = [
  "Art Appreciation","Contemporary World","Dalumat sa Filipino","Ethics","Filipino sa Iba't ibang Disiplina",
  "Kontekstwalisadong Filipino","Mathematics in the Modern World","NSTP","People and the Earth's Ecosystem",
  "Philippine Indigenous Communities","Philippine Literature","Purposive Communication","Reading in Philippine History",
  "Rizal","Science Technology and Society","Sinesoyedad at Pelikula","Sosyedad at Literatura","Understanding the Self",
  "PE1","PE2","PE3","PE4",
];

export const DAYS = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
export const HEATMAP_HOURS = ["7AM","9AM","11AM","1PM","3PM","5PM","7PM","9PM"];

export function makeHeatmap(seed = 1) {
  // deterministic-ish pseudo random
  const rows: number[][] = [];
  let s = seed;
  for (let d = 0; d < DAYS.length; d++) {
    const row: number[] = [];
    for (let h = 0; h < HEATMAP_HOURS.length; h++) {
      s = (s * 9301 + 49297) % 233280;
      row.push(Math.round((s / 233280) * 100));
    }
    rows.push(row);
  }
  return rows;
}