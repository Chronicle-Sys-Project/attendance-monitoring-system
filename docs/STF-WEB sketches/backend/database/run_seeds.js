import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

// ES Module fix for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// The exact chronological order of the simulation
const timeline = [
    'seeds/1_y1_sem1.js',   // The Big Bang (1000 users)
    'seeds/2_y1_sem2.js',   // The Shift & Mid-year Transferees
    'seeds/3_y1_summer.js', // Summer Sparsity (3rd Years & Irregulars)
    'seeds/4_y1_event.js',  // The Collision Test (Midterms + Events)
    'seeds/5_y2_sem1.js',   // The Rollover (Promotions, Graduations, Suspensions, New Freshmen)
    'seeds/6_y2_sem2.js',   // The Return (Appeals/Reinstatements, More Transferees)
    'seeds/7_y2_summer.js', // The Remediation (Demotions & Heavy OJT Blocks)
    'seeds/8_y2_event.js'   // The Ghost Test (Massive Event Filtering)
];

console.log('🚀 INITIATING MASTER SEED SEQUENCE...');
console.log('⏳ Simulating 2 full academic years of user mutations...\n');

const runTimelines = () => {
    for (const file of timeline) {
        const filePath = path.join(__dirname, file);
        console.log(`===================================================`);
        console.log(`▶️ EXECUTING TIMELINE: ${file}`);
        
        try {
            // execSync blocks the thread until the script finishes, ensuring perfect order.
            // stdio: 'inherit' pipes the console.logs from the child scripts directly into your main terminal.
            execSync(`node ${filePath}`, { stdio: 'inherit' });
        } catch (error) {
            console.error(`\n❌ FATAL ERROR: Timeline execution failed at ${file}.`);
            console.error(`🛑 Master sequence halted to prevent database corruption.`);
            process.exit(1); 
        }
    }

    console.log(`===================================================`);
    console.log(`🎉 MASTER SEQUENCE COMPLETE!`);
    console.log(`🌍 The database has successfully simulated 2 years of temporal mutations.`);
    process.exit(0);
};

runTimelines();