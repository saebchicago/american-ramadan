import { Link, useParams } from "wouter";
import { useGetInvite, getGetInviteQueryKey } from "@workspace/api-client-react";
import { t } from "@/i18n";
import { R } from "../lib";
import { Shell, Page, WelcomeCardView, CardSkeleton, EmptyState, ErrorState } from "../components";
import { Markdown } from "./guides";

function isGone(err: unknown) {
  const status = (err as { status?: number } | null)?.status;
  return status === 404 || status === 410;
}

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const q = useGetInvite(token, { query: { enabled: !!token, queryKey: getGetInviteQueryKey(token) } });
  return (
    <Shell>
      <Page>
        {q.isLoading ? <CardSkeleton /> : q.isError && !isGone(q.error) ? (
          <ErrorState asHeading title={t.invite.loadFailed} body="" onRetry={() => q.refetch()} />
        ) : q.isError || !q.data ? (
          <EmptyState asHeading title={t.invite.expiredNow} body={t.common.notFoundBody}><Link href={R("/find")} className="btn btn-primary">{t.nav.find}</Link></EmptyState>
        ) : (
          <>
            <header className="max-w-3xl reveal">
              <p className="kicker">{t.invite.kicker}</p>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold mt-3 leading-tight" data-testid="text-invite-from">{t.invite.from(q.data.invite.senderFirstName)}</h1>
              {q.data.invite.note && (
                <blockquote className="mt-5 font-display italic text-2xl border-s-4 border-[hsl(var(--madder))] ps-5 text-[hsl(var(--ink))]" data-testid="text-invite-note">{q.data.invite.note}</blockquote>
              )}
              <div className="rule-double mt-8" />
            </header>
            <div className="grid lg:grid-cols-[1.5fr_1fr] gap-8 mt-8 items-start">
              <div className="reveal reveal-1">
                <WelcomeCardView card={q.data.card} />
                <Link href={R(`/c/${q.data.card.slug}`)} className="btn btn-primary mt-4 w-full sm:w-auto" data-testid="link-open-card">{t.invite.openCard(t.brand.name)}</Link>
              </div>
              {q.data.guide && (
                <aside className="paper-card p-6 reveal reveal-2" aria-labelledby="guide">
                  <p className="kicker">{t.invite.guideTitle}</p>
                  <h2 id="guide" className="font-display text-2xl font-semibold mt-2">{q.data.guide.title}</h2>
                  <p className="text-[hsl(var(--muted-foreground))] mt-1">{q.data.guide.summary}</p>
                  <div className="mt-4"><Markdown src={q.data.guide.bodyMarkdown} /></div>
                </aside>
              )}
            </div>
          </>
        )}
      </Page>
    </Shell>
  );
}
