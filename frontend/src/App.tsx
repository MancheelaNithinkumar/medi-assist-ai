import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Medicines from './pages/Medicines';
import AddMedicine from './pages/AddMedicine';
import EditMedicine from './pages/EditMedicine';
import MedicineDetails from './pages/MedicineDetails';
import ReminderHistory from './pages/ReminderHistory';
import ReminderDetails from './pages/ReminderDetails';
import AIChat from './pages/AIChat';
import AIMedicationAnalysis from './pages/AIMedicationAnalysis';
import { useNotifications } from './hooks/useNotifications';

const AppContent: React.FC = () => {
  // Activate browser notifications polling
  useNotifications();

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Authentication routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Medication tracking routes */}
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/medicines" 
          element={
            <ProtectedRoute>
              <Medicines />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/medicines/new" 
          element={
            <ProtectedRoute>
              <AddMedicine />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/medicines/:id" 
          element={
            <ProtectedRoute>
              <MedicineDetails />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/medicines/:id/edit" 
          element={
            <ProtectedRoute>
              <EditMedicine />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/reminders" 
          element={
            <ProtectedRoute>
              <ReminderHistory />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/reminders/:id" 
          element={
            <ProtectedRoute>
              <ReminderDetails />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/ai-assistant" 
          element={
            <ProtectedRoute>
              <AIChat />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/medicines/:id/analysis" 
          element={
            <ProtectedRoute>
              <AIMedicationAnalysis />
            </ProtectedRoute>
          } 
        />

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
