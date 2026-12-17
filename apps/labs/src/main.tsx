import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { TooltipScope } from './ui/Tooltip/TooltipScope';
import './styles/tokens.css';
import './styles/lab.css';

const root = document.getElementById('root');
if (root) createRoot(root).render(<StrictMode><TooltipScope><App /></TooltipScope></StrictMode>);
