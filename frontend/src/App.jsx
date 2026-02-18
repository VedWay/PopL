import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

// Components
import ProtectedRoute from './components/ProtectedRoute';
import Navigation from './components/Navigation';

// Pages
import LandingPage from './LandingPage';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import GroupChatPage from './pages/GroupChatPage';
import TrendingPage from './pages/TrendingPage';
import AdminPage from './pages/AdminPage';

function App() {
  return (
    <BrowserRouter
      future={{ 
        v7_startTransition: true,
        v7_relativeSplatPath: true 
      }}
    >
      <AuthProvider>
        <SocketProvider>
          <Toaster position="top-right" />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/home" element={<ProtectedRoute><Navigation /><HomePage /></ProtectedRoute>} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/app" element={<LandingPage />} />
            <Route path="/group/:id" element={<ProtectedRoute><Navigation /><GroupChatPage /></ProtectedRoute>} />
            <Route path="/trending" element={<ProtectedRoute><Navigation /><TrendingPage /></ProtectedRoute>} />
            <Route path="/admin" element={<ProtectedRoute><Navigation /><AdminPage /></ProtectedRoute>} />
          </Routes>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
