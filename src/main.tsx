import React from 'react';
import ReactDOM from 'react-dom/client';
import RootApp from './RootApp';
import './index.css';
import { useSolarStore } from './store/useSolarStore';
import { initProjectPersistence } from './store/projectPersistence';

// Restore the saved project before anything renders, so no default state can be saved over it.
initProjectPersistence(useSolarStore);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RootApp />
  </React.StrictMode>
);
