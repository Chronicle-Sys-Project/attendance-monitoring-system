import fs from 'fs';
import { fileURLToPath } from 'url';
import { db } from '../configs/db.js';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const initSchema = async () => {
    const filesToRun = [
        'init.sql',
        'views_and_functions.sql',
        'init_values.sql'
    ];

    try {
        console.log('Starting Database Initialization...');

        for (const file of filesToRun) {
            const filePath = path.join(__dirname, file);

            console.log(`\nReading ${file}...`);
            const sql = fs.readFileSync(filePath, 'utf-8');

            console.log(`Executing ${file}...`);
            await db.query(sql);
            console.log(`${file} executed successfully.`);
        }

        console.log('\nDatabase initialization completed successfully.');
    } catch (error) {
        console.error('Error during database initialization:', error);  

        if (error.position) {
            console.error(`Error at position ${error.position}: ${error.message}`);
        }
    } finally {
        await db.end(); 
        process.exit(0); 
    }
};

initSchema();
