mkdir backend & cd backend

npm init -y
npm install express mongoose dotenv cors
npm install -D nodemon

mkdir controllers routes models
type nul > app.js && type nul > .env && type nul > .gitignore
type nul > controllers\healthController.js && type nul > routes\healthRoutes.js