
import type { ReactNode } from 'react';
import { BrowserRouter } from 'react-router-dom';

interface AppRouterProps {
  children: ReactNode;
}

function AppRouter({
  children,
}: AppRouterProps) {
  return (
    <BrowserRouter>
      {children}
    </BrowserRouter>
  );
}

export default AppRouter;
