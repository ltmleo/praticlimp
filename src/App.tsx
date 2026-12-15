import Home from './pages/Home';
import Privacy from './pages/Privacy';
import NotFound from './pages/NotFound';

export type Page = 'home' | 'privacy' | 'notFound';

export default function App({ page = 'home' }: { page?: Page }) {
  if (page === 'privacy') return <Privacy />;
  if (page === 'notFound') return <NotFound />;
  return <Home />;
}
