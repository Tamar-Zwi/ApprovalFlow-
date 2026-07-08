import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { UserScreen } from './pages/UserScreen';
import { AdminScreen } from './pages/AdminScreen';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<UserScreen />} />
        <Route path="/admin" element={<AdminScreen />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
