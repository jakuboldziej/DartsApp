import { Navigate, Route, Routes } from 'react-router';
import { Layout } from '@/components/Layout';
import { HomePage } from '@/pages/HomePage';
import { PlayPage } from '@/pages/PlayPage';

export const App = () => (
  <Routes>
    <Route element={<Layout />}>
      <Route index element={<HomePage />} />
      <Route path='play' element={<PlayPage />} />
      <Route path='*' element={<Navigate to='/' replace />} />
    </Route>
  </Routes>
);
