import { useEffect, useState } from 'react';
import { StoreProvider } from './context/StoreContext';
import { AdminPage } from './pages/AdminPage';
import { StorefrontPage } from './pages/StorefrontPage';

function isAdminPath(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

export default function App() {
  const [routeIsAdmin, setRouteIsAdmin] = useState<boolean>(() =>
    isAdminPath(window.location.pathname)
  );

  useEffect(() => {
    const handlePopState = () => {
      setRouteIsAdmin(isAdminPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: '/' | '/admin') => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRouteIsAdmin(path === '/admin');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <StoreProvider>
      {routeIsAdmin ? (
        <AdminPage onNavigateStorefront={() => navigateTo('/')} />
      ) : (
        <StorefrontPage onNavigateAdmin={() => navigateTo('/admin')} />
      )}
    </StoreProvider>
  );
}
