import { Routes, Route } from 'react-router-dom'
import { AppProvider } from './contexts/AppContext'
import Layout from './components/Layout'
import Dashboard from './components/Dashboard'
import InvoiceList from './components/InvoiceList'
import InvoiceDetail from './components/InvoiceDetail'
import StatisticsDashboard from './components/StatisticsDashboard'

function App() {
  return (
    <AppProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/invoices" element={<InvoiceList />} />
          <Route path="/invoices/:id" element={<InvoiceDetail />} />
          <Route path="/statistics" element={<StatisticsDashboard />} />
        </Routes>
      </Layout>
    </AppProvider>
  )
}

export default App