# Frontend Initialization (Vite)
mkdir frontend
cd frontend
npm create vite@latest .
npm install
npm run dev

<!-- set a proxy -->
npm config set proxy http://192.168.10.253:808
npm config set https-proxy http://192.168.10.253:808

# Set policy for current user permanently
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned

# OR bypass policy for current session only
Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process

<!-- after base install axios -->
npm install axios