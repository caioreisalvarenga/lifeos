import { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from './store/auth';
import { AppLayout } from './layouts/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { FslPage } from './pages/FslPage';
import { FslEditorPage } from './pages/FslEditorPage';
import { TrelloPage } from './pages/TrelloPage';
import { TrelloBoardPage } from './pages/TrelloBoardPage';
import { PagesPage } from './pages/PagesPage';
import { PageEditorPage } from './pages/PageEditorPage';
import { NotesPage } from './pages/NotesPage';
import { NoteEditorPage } from './pages/NoteEditorPage';
import { GoalsPage } from './pages/GoalsPage';
import { GoalEditorPage } from './pages/GoalEditorPage';
import { SettingsPage } from './pages/SettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-indigo-600 text-accent-fg shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="7" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="2.4" fill="currentColor" />
        </svg>
      </span>
      <Loader2 className="h-4 w-4 animate-spin text-faint" />
    </div>
  );
}

function RequireAuth() {
  const token = useAuthStore((state) => state.token);
  const initializing = useAuthStore((state) => state.initializing);

  if (initializing) return <Splash />;
  if (!token) return <Navigate to="/login" replace />;

  return <Outlet />;
}

export default function App() {
  const initialize = useAuthStore((state) => state.initialize);
  const initializing = useAuthStore((state) => state.initializing);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    const handleUnauthorized = () => {
      useAuthStore.getState().logout();
    };

    window.addEventListener('lifeos:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('lifeos:unauthorized', handleUnauthorized);
  }, []);

  if (initializing) return <Splash />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="opportunities" element={<OpportunitiesPage />} />
            <Route path="trello" element={<TrelloPage />} />
            <Route path="trello/:boardId" element={<TrelloBoardPage />} />
            <Route path="pages" element={<PagesPage />} />
            <Route path="pages/:pageId" element={<PageEditorPage />} />
            <Route path="notes" element={<NotesPage />} />
            <Route path="notes/:noteId" element={<NoteEditorPage />} />
            <Route path="goals" element={<GoalsPage />} />
            <Route path="goals/:goalId" element={<GoalEditorPage />} />
            <Route path="fsl" element={<FslPage />} />
            <Route path="fsl/:itemId" element={<FslEditorPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
