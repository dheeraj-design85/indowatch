import { Routes, Route } from 'react-router-dom'
import Dashboard  from './pages/Dashboard'
import MapPage    from './pages/MapPage'
import NewsPage   from './pages/NewsPage'
import StoryPage  from './pages/StoryPage'
import MarketsPage from './pages/MarketsPage'
import ResearchPage from './pages/ResearchPage'

export default function App() {
  return (
    <Routes>
      <Route path="/"          element={<Dashboard />} />
      <Route path="/map"       element={<MapPage />} />
      <Route path="/news"      element={<NewsPage />} />
      <Route path="/story/:id" element={<StoryPage />} />
      <Route path="/markets"   element={<MarketsPage />} />
      <Route path="/research"  element={<ResearchPage />} />
    </Routes>
  )
}