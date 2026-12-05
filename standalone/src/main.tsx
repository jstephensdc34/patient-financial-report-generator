import { createRoot } from 'react-dom/client';
import App from './App';
import { configurationError } from '@/integrations/supabase/client';
import './index.css';
const root = document.getElementById('root');
if (!root) throw new Error('Application root is missing.');
createRoot(root).render(configurationError ? <main className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 text-center"><h1 className="text-2xl font-display">Patient Financial Report Generator</h1><p className="text-muted-foreground">{configurationError}</p></main> : <App />);
