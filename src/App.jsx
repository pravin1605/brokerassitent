import { Routes, Route } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ComingSoon from './pages/ComingSoon.jsx'

import RecordPage from './pages/RecordPage.jsx'
import Profile from './pages/Profile.jsx'
import Submissions from './pages/Submissions.jsx'
import PublicForm from './pages/PublicForm.jsx'

import Matches from './pages/Matches.jsx'
import Templates from './pages/Templates.jsx'

import Reports from './pages/Reports.jsx'
import Documents from './pages/Documents.jsx'
import Settings from './pages/Settings.jsx'

import QuickAdd from './pages/QuickAdd.jsx'

import Kyc from './pages/Kyc.jsx'
import Showcase from './pages/Showcase.jsx'

import PropertyDetail from './pages/PropertyDetail.jsx'

import Pending from './pages/Pending.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="f/:token" element={<PublicForm />} />
      <Route element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="customers" element={<RecordPage key="customers" table="customers" />} />
        <Route path="properties" element={<RecordPage key="properties" table="properties" />} />
        <Route path="requirements" element={<RecordPage key="requirements" table="requirements" />} />
        <Route path="leads" element={<RecordPage key="leads" table="leads" />} />
        <Route path="follow-ups" element={<RecordPage key="followUps" table="followUps" />} />
        <Route path="customers/:id" element={<Profile />} />
        <Route path="visits" element={<RecordPage key="appointments" table="appointments" />} />
        <Route path="matches" element={<Matches />} />
        <Route path="templates" element={<Templates />} />
        <Route path="deals" element={<RecordPage key="deals" table="deals" />} />
        <Route path="payments" element={<RecordPage key="payments" table="payments" />} />
        <Route path="expenses" element={<RecordPage key="expenses" table="expenses" />} />
        <Route path="reports" element={<Reports />} />
        <Route path="documents" element={<Documents />} />
        <Route path="settings" element={<Settings />} />
        <Route path="quick-add" element={<QuickAdd />} />
        <Route path="customers/:id/documents" element={<Kyc />} />
        <Route path="showcase" element={<Showcase />} />
        <Route path="properties/:id" element={<PropertyDetail />} />
        <Route path="pending" element={<Pending />} />
        <Route path="submissions" element={<Submissions />} />
        <Route path="*" element={<ComingSoon title="Page not found" />} />
      </Route>
    </Routes>
  )
}
