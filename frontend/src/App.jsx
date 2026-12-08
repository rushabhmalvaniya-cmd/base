import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import HealthStatus from './HealthStatus';
import Login from './pages/Login';
// import Items from './page/Items';

function App() {
  return (
    <BrowserRouter>
      <main>
        <HealthStatus />
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          {/* <Route path="/items" element={<Items />} /> */}
        </Routes>
      </main>
    </BrowserRouter>
  );
}

export default App;