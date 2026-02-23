import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import Sidebar from './components/Sidebar.jsx'
import Navbar from './components/Navbar.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ProjectList from './pages/ProjectList.jsx'
import ProjectBoard from './pages/ProjectBoard.jsx'
import Settings from './pages/Settings.jsx'
import './styles/components.css'
import './styles/views.css'

function ProtectedLayout() {
    return (
        <div className="app-layout">
            <Sidebar />
            <div className="main-area">
                <Navbar />
                <div className="page-content">
                    <Routes>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/projects" element={<ProjectList />} />
                        <Route path="/projects/:id" element={<ProjectBoard />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="*" element={<Navigate to="/dashboard" />} />
                    </Routes>
                </div>
            </div>
        </div>
    )
}

export default function App() {
    const { user, loading } = useAuth()

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="loading-spinner"></div>
            </div>
        )
    }

    return (
        <Routes>
            <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login mode="login" />} />
            <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Login mode="register" />} />
            <Route path="/*" element={user ? <ProtectedLayout /> : <Navigate to="/login" />} />
        </Routes>
    )
}
