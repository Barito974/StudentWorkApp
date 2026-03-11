import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import { ToastProvider } from './components/Toast'
import Dashboard from './pages/Dashboard'
import Planning from './pages/Planning'
import Notes from './pages/Notes'
import Travaux from './pages/Travaux'
import Ressources from './pages/Ressources'
import Settings from './pages/Settings'
import Welcome from './pages/Welcome'
import { getPreferences } from './utils/storage'

export default function App() {
    const [isOnboarded, setIsOnboarded] = useState(() => {
        const prefs = getPreferences()
        return !!prefs.onboarded
    })

    if (!isOnboarded) {
        return (
            <ToastProvider>
                <Welcome onComplete={() => setIsOnboarded(true)} />
            </ToastProvider>
        )
    }

    return (
        <BrowserRouter>
            <ToastProvider>
                <div className="app-layout">
                    <Sidebar />
                    <main className="main-content">
                        <Routes>
                            <Route path="/" element={<Dashboard />} />
                            <Route path="/planning" element={<Planning />} />
                            <Route path="/notes" element={<Notes />} />
                            <Route path="/travaux" element={<Travaux />} />
                            <Route path="/ressources" element={<Ressources />} />
                            <Route path="/settings" element={<Settings />} />
                            <Route path="*" element={<Navigate to="/" replace />} />
                        </Routes>
                    </main>
                </div>
            </ToastProvider>
        </BrowserRouter>
    )
}
