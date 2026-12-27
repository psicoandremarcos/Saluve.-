import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { VersionUpdateNotice } from './components/VersionUpdateNotice';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <>
    <App />
    <VersionUpdateNotice />
  </>,
);
