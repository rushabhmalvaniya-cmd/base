<!-- commands for creating a backend folder & its structure. -->
mkdir backend
cd backend
npm init -y
mkdir controllers routes models
type nul > app.js
type nul > .env
type nul > .gitignore

<!-- library installed -->
npm install express dotenv cors mongoose morgan
npm install --save-dev nodemon