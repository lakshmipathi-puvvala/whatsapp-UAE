import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Show } from '@clerk/react'
import { AppProvider } from './context/AppContext'
import Layout from './modules/layout/Layout'
import Dashboard from './modules/dashboard/Dashboard'
import Chats from './modules/chats/Chats'
import Contacts from './modules/contacts/Contacts'
import Campaigns from './modules/campaigns/Campaigns'
import Settings from './modules/settings/Settings'
import AiAgent from './modules/ai-agent/AiAgent'
import LandingPage from './modules/landing/LandingPage'

export default function App() {
  return (
    <BrowserRouter>
      {/* ── Signed IN → Full dashboard ── */}
      <Show when="signed-in">
        <AppProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/chats" element={<Chats />} />
              <Route path="/contacts" element={<Contacts />} />
              <Route path="/ai-agent" element={<AiAgent />} />
              <Route path="/campaigns" element={<Campaigns />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </Layout>
        </AppProvider>
      </Show>

      {/* ── Signed OUT → Landing page (sign-in modal opens on button click) ── */}
      <Show when="signed-out">
        <LandingPage />
      </Show>
    </BrowserRouter>
  )
}
