import { useLocation } from 'react-router';

export const useLinkToken = () => useLocation().hash.slice(1);
