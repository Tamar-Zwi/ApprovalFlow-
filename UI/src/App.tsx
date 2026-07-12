import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { UserScreen } from './pages/UserScreen';
import { AdminScreen } from './pages/AdminScreen';
import { DashboardScreen } from './pages/DashboardScreen';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<UserScreen />} />
        <Route path="/admin" element={<AdminScreen />} />
        <Route path="/dashboard" element={<DashboardScreen />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
