import { lazy, Suspense, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import HomePage from '@/ramadan/pages/home';

const CreatePage = lazy(() => import('@/ramadan/pages/create'));
const EditPage = lazy(() => import('@/ramadan/pages/edit'));
const CardPage = lazy(() => import('@/ramadan/pages/card'));
const FlyerPage = lazy(() => import('@/ramadan/pages/print').then((m) => ({ default: m.FlyerPage })));
const DoorSignPage = lazy(() => import('@/ramadan/pages/print').then((m) => ({ default: m.DoorSignPage })));
const InvitePage = lazy(() => import('@/ramadan/pages/invite'));
const FindPage = lazy(() => import('@/ramadan/pages/find'));
const MapPage = lazy(() => import('@/ramadan/pages/map'));
const PlanPage = lazy(() => import('@/ramadan/pages/plan'));
const GuidesPage = lazy(() => import('@/ramadan/pages/guides').then((m) => ({ default: m.GuidesPage })));
const GuidePage = lazy(() => import('@/ramadan/pages/guides').then((m) => ({ default: m.GuidePage })));
const HostPage = lazy(() => import('@/ramadan/pages/host').then((m) => ({ default: m.HostPage })));
const DashboardPage = lazy(() => import('@/ramadan/pages/host').then((m) => ({ default: m.DashboardPage })));
const SuggestionsPage = lazy(() => import('@/ramadan/pages/suggestions'));
const EmbedPage = lazy(() => import('@/ramadan/pages/embed'));
const HistoryPage = lazy(() => import('@/ramadan/pages/history'));
const RootsPage = lazy(() => import('@/ramadan/pages/roots'));
const AtlasPage = lazy(() => import('@/ramadan/pages/atlas'));
const NumbersPage = lazy(() => import('@/ramadan/pages/numbers'));
const LearnPage = lazy(() => import('@/ramadan/pages/learn'));
const PrivacyPage = lazy(() => import('@/ramadan/pages/static').then((m) => ({ default: m.PrivacyPage })));
const LimitationsPage = lazy(() => import('@/ramadan/pages/static').then((m) => ({ default: m.LimitationsPage })));
const DataSourcesPage = lazy(() => import('@/ramadan/pages/static').then((m) => ({ default: m.DataSourcesPage })));
const DevelopersPage = lazy(() => import('@/ramadan/pages/static').then((m) => ({ default: m.DevelopersPage })));
const MethodsPage = lazy(() => import('@/ramadan/pages/static').then((m) => ({ default: m.MethodsPage })));
const JudgesPage = lazy(() => import('@/ramadan/pages/static').then((m) => ({ default: m.JudgesPage })));
const NotFoundPage = lazy(() => import('@/ramadan/pages/static').then((m) => ({ default: m.NotFoundPage })));

const queryClient = new QueryClient({ defaultOptions: { queries: {
  // A missing card is final; anything else gets one more try.
  retry: (failures, error) => (error as { status?: number } | null)?.status !== 404 && failures < 1,
  refetchOnWindowFocus: false,
} } });

function Router() {
  return (
    <RoutedErrorBoundary>
      <Suspense fallback={<div role="status" aria-live="polite" className="min-h-screen"><span className="sr-only">Loading</span></div>}>
      <Switch>
        <Route path="/"><Redirect to="/ramadan" /></Route>
        <Route path="/judges" component={JudgesPage} />
        <Route path="/ramadan/tour" component={JudgesPage} />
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
        <Route path="/ramadan/host/suggestions" component={SuggestionsPage} />
        <Route path="/ramadan/host/cards/:id/edit" component={EditPage} />
        <Route path="/ramadan/embed/host/:hostSlug" component={EmbedPage} />
        <Route path="/ramadan/developers" component={DevelopersPage} />
        <Route path="/ramadan/learn" component={LearnPage} />
        <Route path="/ramadan/history" component={HistoryPage} />
        <Route path="/ramadan/roots" component={RootsPage} />
        <Route path="/ramadan/numbers" component={NumbersPage} />
        <Route path="/ramadan/field-guide" component={AtlasPage} />
        <Route path="/ramadan/atlas" component={AtlasPage} />
        <Route path="/ramadan/methods" component={MethodsPage} />
        <Route path="/ramadan/privacy" component={PrivacyPage} />
        <Route path="/ramadan/limitations" component={LimitationsPage} />
        <Route path="/ramadan/data-sources" component={DataSourcesPage} />
        <Route component={NotFoundPage} />
      </Switch>
      </Suspense>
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
