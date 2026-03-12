import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { RoamApiProvider } from './context/RoamApiContext';
import { ThemeProvider } from './context/ThemeContext';
import { JoinPage } from './pages/join/[slug]';
import { AppShell } from './components/AppShell';
import { LoginScreen } from './screens/LoginScreen';
import { OnboardScreen } from './screens/OnboardScreen';
import { HomeScreen } from './screens/HomeScreen';
import { PlansScreen } from './screens/PlansScreen';
import { InboxScreen } from './screens/InboxScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { NewPlanScreen } from './screens/NewPlanScreen';
import { IdeaDetailScreen } from './screens/IdeaDetailScreen';
import { ScheduleScreen } from './screens/ScheduleScreen';
import { ShareScreen } from './screens/ShareScreen';
import { MapScreen } from './screens/MapScreen';
import { IngestScreen } from './screens/IngestScreen';

function DocumentTitle() {
  const location = useLocation();
  useEffect(() => {
    const base = 'Roam';
    if (location.pathname.startsWith('/join/')) {
      document.title = `Join – ${base}`;
    } else {
      document.title = base;
    }
  }, [location.pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <RoamApiProvider>
          <DocumentTitle />
        <Routes>
          <Route path="/join/:slug" element={<JoinPageBySlug />} />
          <Route path="/" element={<AppShell />}>
            <Route index element={<Navigate to="/login" replace />} />
            <Route path="login" element={<LoginScreen />} />
            <Route path="onboard" element={<OnboardScreen />} />
            <Route path="home" element={<HomeScreen />} />
            <Route path="plans" element={<PlansScreen />} />
            <Route path="inbox" element={<InboxScreen />} />
            <Route path="profile" element={<ProfileScreen />} />
            <Route path="ideas/new" element={<NewPlanScreen />} />
            <Route path="ideas/:id" element={<IdeaDetailScreen />} />
            <Route path="ideas/:id/schedule" element={<ScheduleScreen />} />
            <Route path="ideas/:id/share" element={<ShareScreen />} />
            <Route path="ingest" element={<IngestScreen />} />
            <Route path="map" element={<MapScreen />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </RoamApiProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

function JoinPageBySlug() {
  const { slug } = useParams<{ slug: string }>();
  if (!slug) return <Navigate to="/" replace />;
  return <JoinPage slug={slug} />;
}
