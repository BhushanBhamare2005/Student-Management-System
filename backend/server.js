const { connectDatabase } = require('./config/db');
require('dotenv').config();
require('dotenv').config({ path: '.env.local' });
const app = require('./app');

const port = Number(process.env.PORT) || 5000;
app.listen(port, () => console.log(`Student Management running at http://localhost:${port}`));
connectDatabase().catch((error) => console.error(`Database connection failed: ${error.message}`));

module.exports = app;