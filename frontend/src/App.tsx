import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { createContext, useContext, useEffect, useState } from 'react';
import Sidebar from './components/Sidebar';
import HomePage from './pages/HomePage';
import MethodologyPage from './pages/MethodologyPage';
import SampleAnalysisPage from './pages/SampleAnalysisPage';
import UploadPage from './pages/UploadPage';
import DatasetResultPage from './pages/DatasetResultPage';
import DatasetsListPage from './pages/DatasetsListPage';
import StatisticalGuidePage from './pages/StatisticalGuidePage';

type Theme = 'dark' | 'light';
const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void }>({
  theme: 'dark',
  toggleTheme: () => {},
});
export const useTheme = () => useContext(ThemeContext);

export default function App() {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem('theme') as Theme) || 'dark'
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <BrowserRouter>
        <div className="min-h-screen" style={{ background: 'var(--bg-primary)' }}>
          <Sidebar />
          <main>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/methodology" element={<MethodologyPage />} />
              <Route path="/comparison" element={<SampleAnalysisPage />} />
              <Route path="/upload" element={<UploadPage />} />
              <Route path="/datasets" element={<DatasetsListPage />} />
              <Route path="/datasets/:id" element={<DatasetResultPage />} />
              <Route path="/statistical-guide" element={<StatisticalGuidePage />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </ThemeContext.Provider>
  );
}