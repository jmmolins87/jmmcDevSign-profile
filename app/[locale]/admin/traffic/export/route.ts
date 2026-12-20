import { clicksCsv, lastDays, parseRangeDays, trafficCsv } from "@/app/lib/analytics";
import { loadAnalytics } from "@/app/lib/analytics-server";
import { getEditorialAccess } from "@/app/lib/supabase/session";

async function csvResponse(kind: "traffic" | "clicks", request: Request) {
  const access = await getEditorialAccess().catch(() => null);
  if (!access || access.status !== "active" || access.role !== "admin") {
    return new Response("Forbidden", { status: 403 });
  }
  const days = parseRangeDays(new URL(request.url).searchParams.get("days") ?? undefined);
  const since = lastDays(days)[0];
  const analytics = await loadAnalytics(days);
  const body =
    kind === "traffic"
      ? trafficCsv(analytics.pageviews.filter((row) => row.day >= since))
      : clicksCsv(analytics.clicks.filter((row) => row.day >= since));
  return new Response(body, {
    headers: {
      "cache-control": "no-store",
      "content-disposition": `attachment; filename="jmmcdevsign-${kind}-${days}d.csv"`,
      "content-type": "text/csv; charset=utf-8",
    },
  });
}

export async function GET(request: Request) {
  return csvResponse("traffic", request);
}
