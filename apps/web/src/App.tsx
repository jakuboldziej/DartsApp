import { Navigate, Route, Routes } from 'react-router';
import { Layout } from '@/components/Layout';
import { GamePage } from '@/pages/GamePage';
import { HomePage } from '@/pages/HomePage';
import { NewGamePage } from '@/pages/NewGamePage';

export const App = () => (
  <Routes>
    <Route path='game' element={<GamePage />} />
    <Route element={<Layout />}>
      <Route index element={<HomePage />} />
      <Route path='play' element={<NewGamePage />} />
      <Route path='*' element={<Navigate to='/' replace />} />
    </Route>
  </Routes>
);
