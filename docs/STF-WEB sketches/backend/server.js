// server.js

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { db } from './configs/db.js';

// Import our new Resource Routes
import router from './routes/1_test_route.js';
// import authRoutes from './routes/auth_route.js';
// import academicRoutes from './routes/academic_route.js';
// import teamRoutes from './routes/team_route.js';
// import scheduleRoutes from './routes/schedule_route.js';
// ... other routes

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());  
app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

// for testing only, can be commented out later
// app.listen(PORT, () => {
//     console.log(`Server is running on http://localhost:${PORT}`);
// });

app.get('/', (req, res) => {
    res.send('Hello, Brother!');
    console.log('Hello, Brother!');
});
app.get('/test', (req, res) => {
    res.send('Hello, Test!');
    console.log('Hello, Test!');
});

app.use('/api/test', router);


// Initialize database (testing only, can be removed later)
// TODO: Make user, post, comment tables and relations

// app.use('/api/auth', authRoutes);
// app.use('/api/academic', academicRoutes);
// app.use('/api/teams', teamRoutes);
// app.use('/api/schedules', scheduleRoutes);

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});