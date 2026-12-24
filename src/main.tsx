import React from 'react';
import ReactDOM from 'react-dom/client';
import RootApp from './RootApp';
import './index.css';
import { useSolarStore } from './store/useSolarStore';
import { initProjectPersistence } from './store/projectPersistence';
import { startBanglaNumbers } from './i18n/banglaNumbers';
import { startTheme } from './store/startTheme';

// Restore the saved project before anything renders, so no default state can be saved over it.
initProjectPersistence(useSolarStore);
startBanglaNumbers(document.body);
startTheme(document.documentElement);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootApp />
  </React.StrictMode>
);
