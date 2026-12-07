import { hydrateRoot, createRoot } from 'react-dom/client';
import App, { type Page } from './App';
import './styles/global.css';
import './styles/glass.css';
const root = document.getElementById('root')!;
// 404.html é servido em qualquer endereço; o pré-render marca a página no #root.
const page: Page = root.dataset.page === 'not-found' ? 'notFound'
  : /\/privacidade\/?$/.test(window.location.pathname) ? 'privacy' : 'home';
const app = <App page={page} />;
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
