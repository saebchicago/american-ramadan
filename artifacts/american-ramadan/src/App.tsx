import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import HomePage from '@/ramadan/pages/home';
import CreatePage from '@/ramadan/pages/create';
import EditPage from '@/ramadan/pages/edit';
import CardPage from '@/ramadan/pages/card';
import { FlyerPage, DoorSignPage } from '@/ramadan/pages/print';
import InvitePage from '@/ramadan/pages/invite';
import FindPage from '@/ramadan/pages/find';
import MapPage from '@/ramadan/pages/map';
import PlanPage from '@/ramadan/pages/plan';
import { GuidesPage, GuidePage } from '@/ramadan/pages/guides';
import { HostPage, DashboardPage } from '@/ramadan/pages/host';
import EmbedPage from '@/ramadan/pages/embed';
import HistoryPage from '@/ramadan/pages/history';
import RootsPage from '@/ramadan/pages/roots';
import AtlasPage from '@/ramadan/pages/atlas';
import LearnPage from '@/ramadan/pages/learn';
import { PrivacyPage, LimitationsPage, DataSourcesPage, DevelopersPage, MethodsPage, JudgesPage, NotFoundPage } from '@/ramadan/pages/static';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

function Router() {
  return (
    <RoutedErrorBoundary>
      <Switch>
        <Route path="/"><Redirect to="/ramadan" /></Route>
        <Route path="/judges" component={JudgesPage} />
        <Route path="/ramadan" component={HomePage} />
        <Route path="/ramadan/create" component={CreatePage} />
        <Route path="/ramadan/c/:slug/flyer" component={FlyerPage} />
        <Route path="/ramadan/c/:slug/door-sign" component={DoorSignPage} />
        <Route path="/ramadan/c/:slug" component={CardPage} />
        <Route path="/ramadan/invite/:token" component={InvitePage} />
        <Route path="/ramadan/find" component={FindPage} />
        <Route path="/ramadan/map" component={MapPage} />
        <Route path="/ramadan/plan" component={PlanPage} />
        <Route path="/ramadan/guides" component={GuidesPage} />
        <Route path="/ramadan/guides/:slug" component={GuidePage} />
        <Route path="/ramadan/host" component={HostPage} />
        <Route path="/ramadan/host/dashboard" component={DashboardPage} />
        <Route path="/ramadan/host/cards/:id/edit" component={EditPage} />
        <Route path="/ramadan/embed/host/:hostSlug" component={EmbedPage} />
        <Route path="/ramadan/developers" component={DevelopersPage} />
        <Route path="/ramadan/learn" component={LearnPage} />
        <Route path="/ramadan/history" component={HistoryPage} />
        <Route path="/ramadan/roots" component={RootsPage} />
        <Route path="/ramadan/field-guide" component={AtlasPage} />
        <Route path="/ramadan/atlas" component={AtlasPage} />
        <Route path="/ramadan/methods" component={MethodsPage} />
        <Route path="/ramadan/privacy" component={PrivacyPage} />
        <Route path="/ramadan/limitations" component={LimitationsPage} />
        <Route path="/ramadan/data-sources" component={DataSourcesPage} />
        <Route component={NotFoundPage} />
      </Switch>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
