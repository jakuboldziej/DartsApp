import { Navigate, Route, Routes } from 'react-router';
import { Layout } from '@/components/Layout';
import { RequireAdmin } from '@/components/RequireAdmin';
import { RequireAuth } from '@/components/RequireAuth';
import { ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from '@/pages/AccountLinkPages';
import { AccountPage } from '@/pages/AccountPage';
import { AdminPage } from '@/pages/AdminPage';
import { AuthPage } from '@/pages/AuthPage';
import { GameDetailsPage } from '@/pages/GameDetailsPage';
import { GamePage } from '@/pages/GamePage';
import { GuestGamesPage } from '@/pages/GuestGamesPage';
import { HomePage } from '@/pages/HomePage';
import { NewGamePage } from '@/pages/NewGamePage';
import { RoomPage } from '@/pages/RoomPage';
import { StatsPage } from '@/pages/StatsPage';
import { TvConnectPage } from '@/pages/TvConnectPage';
import { TvPage } from '@/pages/TvPage';
import { TvWaitPage } from '@/pages/TvWaitPage';

export const App = () => (
  <Routes>
    <Route path='game' element={<GamePage />} />
    <Route path='room/:code' element={<RoomPage />} />
    <Route path='watch/:code' element={<RoomPage isWatching />} />
    <Route path='tv' element={<TvWaitPage />} />
    <Route path='tv/:code' element={<TvPage />} />
    <Route element={<Layout />}>
      <Route index element={<HomePage />} />
      <Route path='play' element={<NewGamePage />} />
      <Route path='tv/connect/:token' element={<TvConnectPage />} />
      <Route path='login' element={<AuthPage mode='login' />} />
      <Route path='register' element={<AuthPage mode='register' />} />
      <Route path='forgot-password' element={<ForgotPasswordPage />} />
      <Route path='reset-password' element={<ResetPasswordPage />} />
      <Route path='guest-games' element={<GuestGamesPage />} />
      <Route path='verify-email' element={<VerifyEmailPage />} />
      <Route
        path='stats'
        element={<RequireAuth>{(user) => <StatsPage user={user} />}</RequireAuth>}
      />
      <Route path='shared/:id' element={<GameDetailsPage source='shared' />} />
      <Route path='stats/:id' element={<RequireAuth>{() => <GameDetailsPage />}</RequireAuth>} />
      <Route
        path='account'
        element={<RequireAuth>{(user) => <AccountPage user={user} />}</RequireAuth>}
      />
      <Route path='admin' element={<RequireAdmin />}>
        <Route index element={<AdminPage view='users' />} />
        <Route path='games' element={<AdminPage view='games' />} />
        <Route path='games/:id' element={<GameDetailsPage source='admin' />} />
        <Route path='reports' element={<AdminPage view='reports' />} />
      </Route>
      <Route path='*' element={<Navigate to='/' replace />} />
    </Route>
  </Routes>
);
