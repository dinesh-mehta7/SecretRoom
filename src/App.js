import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { RoomProvider } from './contexts/RoomContext';
import HomePage from './pages/HomePage';
import ChatPage from './pages/ChatPage';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import ToastContainer from './components/Toast';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <RoomProvider>
            <Router>
              <div className="min-h-screen bg-slate-950 text-slate-100 transition-colors duration-300 font-sans selection:bg-emerald-500 selection:text-slate-950">
                <Routes>
                  {/* User Routes */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/chat/:roomId" element={<ChatPage />} />
                  
                  {/* Admin Routes */}
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/rooms" element={<AdminDashboard tab="rooms" />} />
                  <Route path="/admin/room/:id" element={<AdminDashboard tab="room-detail" />} />
                  
                  {/* Fallback */}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                <ToastContainer />
              </div>
            </Router>
          </RoomProvider>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}