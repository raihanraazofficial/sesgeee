import React, { Component, lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import Layout from './components/Layout';
import { Loading } from './components/common';
import Home from './pages/Home';

// Public pages are fetched in the background once the first page is quiet, so later clicks open at once.
const loaders = [];
const page = (load) => { loaders.push(load); return lazy(load); };

const People = page(() => import('./pages/People'));
const ResearchAreas = page(() => import('./pages/ResearchAreas'));
const ResearchAreaDetail = page(() => import('./pages/ResearchAreaDetail'));
const Publications = page(() => import('./pages/Publications'));
const Projects = page(() => import('./pages/Projects'));
const Achievements = page(() => import('./pages/Achievements'));
const News = page(() => import('./pages/News'));
const NewsDetail = lazy(() => import('./pages/NewsDetail'));
const Contact = page(() => import('./pages/Contact'));
const PhotoGallery = page(() => import('./pages/PhotoGallery'));
const Join = page(() => import('./pages/Join'));
const Verify = page(() => import('./pages/Verify'));
const Notes = page(() => import('./pages/Notes'));
const NoteDetail = lazy(() => import('./pages/NoteDetail'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminApp = lazy(() => import('./pages/admin/AdminApp'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (navigator.connection?.saveData) return undefined;
    const queue = [...loaders];
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    const next = () => { const load = queue.shift(); if (load) idle(() => load().catch(() => {}).then(() => setTimeout(next, 250))); };
    const timer = setTimeout(next, 3000);
    return () => { clearTimeout(timer); queue.length = 0; };
  }, []);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}

class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center p-6 text-center">
        <div>
          <h1 className="text-2xl font-bold">This page stopped working</h1>
          <p className="mb-6 mt-2">Reloading usually fixes it.</p>
          <button className="btn-primary" onClick={() => window.location.reload()}>Reload the page</button>
        </div>
      </div>
    );
  }
}

function Protected({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading text="Checking your sign-in..." />;
  return isAuthenticated ? children : <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
}

const NotFound = () => (
  <div className="grid min-h-screen place-items-center px-4 pt-20 text-center">
    <div>
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mb-6 mt-2">There is nothing at this address.</p>
      <Link to="/" className="btn-primary">Go to the home page</Link>
    </div>
  </div>
);

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AuthProvider>
          <DataProvider>
            <BrowserRouter>
              <ScrollToTop />
              <ToastContainer position="top-center" autoClose={3500} />
              <Suspense fallback={<div className="min-h-screen pt-24"><Loading /></div>}>
                <Routes>
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin/*" element={<Protected><AdminApp /></Protected>} />
                  <Route element={<Layout />}>
                    <Route index element={<Home />} />
                    <Route path="people" element={<People />} />
                    <Route path="research" element={<ResearchAreas />} />
                    <Route path="research/:areaId" element={<ResearchAreaDetail />} />
                    <Route path="publications" element={<Publications />} />
                    <Route path="projects" element={<Projects />} />
                    <Route path="achievements" element={<Achievements />} />
                    <Route path="news" element={<News />} />
                    <Route path="news/:slug" element={<NewsDetail />} />
                    <Route path="events/:slug" element={<NewsDetail />} />
                    <Route path="upcoming-events/:slug" element={<NewsDetail />} />
                    <Route path="contact" element={<Contact />} />
                    <Route path="gallery" element={<PhotoGallery />} />
                    <Route path="join" element={<Join />} />
                    <Route path="verify" element={<Verify />} />
                    <Route path="verify/:number" element={<Verify />} />
                    <Route path="notes" element={<Notes />} />
                    <Route path="notes/:noteId" element={<NoteDetail />} />
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </DataProvider>
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
