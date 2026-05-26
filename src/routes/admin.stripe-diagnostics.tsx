import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { checkAdminSession } from "@/lib/admin-auth.functions";
import {
  adminCheckStripePrices,
  type StripePriceCheck,
} from "@/lib/stripe-diagnostics.functions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CheckCircle2, XCircle, AlertCircle, RefreshCw, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/admin/stripe-diagnostics")({
  component: StripeDiagnosticsPage,
  head: () => ({
    meta: [{ title: "Stripe Diagnostics | Admin" }, { name: "robots", content: "noindex" }],
  }),
});

type Env = "sandbox" | "live";

function formatAmount(amount: number | null | undefined, currency: string | undefined): string {
  if (amount == null || !currency) return "—";
  return `${(amount / 100).toFixed(2)} ${currency.toUpperCase()}`;
}

function StripeDiagnosticsPage() {
  const navigate = useNavigate();
  const check = useServerFn(checkAdminSession);
  const run = useServerFn(adminCheckStripePrices);

  const [authChecked, setAuthChecked] = useState(false);
  const [env, setEnv] = useState<Env>("sandbox");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<StripePriceCheck[] | null>(null);
  const [missing, setMissing] = useState<string[]>([]);

  useEffect(() => {
    check().then((res) => {
      if (!res.ok) {
        navigate({ to: "/admin" });
        return;
      }
      setAuthChecked(true);
    });
  }, [check, navigate]);

  const runCheck = async (next: Env) => {
    setLoading(true);
    try {
      const data = await run({ data: { environment: next } });
      setResults(data.results);
      setMissing(data.missing);
      if (data.missing.length === 0) {
        toast.success(`All ${data.results.length} prices configured in ${next}`);
      } else {
        toast.warning(`${data.missing.length} price(s) missing in ${next}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to check prices";
      toast.error(msg);
      setResults(null);
      setMissing([]);
    } finally {
      setLoading(false);
    }
  };

  if (!authChecked) {
    return (
      <div className="container mx-auto p-8 text-muted-foreground">Checking admin session…</div>
    );
  }

  return (
    <div className="container mx-auto max-w-5xl p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Back to admin
          </Link>
          <h1 className="text-2xl font-semibold mt-2">Stripe Diagnostics</h1>
          <p className="text-sm text-muted-foreground">
            Verifies every <code>lookup_key</code> the app expects exists in Stripe.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={env === "sandbox" ? "default" : "outline"}
            onClick={() => {
              setEnv("sandbox");
              runCheck("sandbox");
            }}
            disabled={loading}
          >
            {loading && env === "sandbox" ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : null}
            Check sandbox
          </Button>
          <Button
            variant={env === "live" ? "default" : "outline"}
            onClick={() => {
              setEnv("live");
              runCheck("live");
            }}
            disabled={loading}
          >
            {loading && env === "live" ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : null}
            Check live
          </Button>
        </div>
      </div>

      {missing.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Missing {missing.length} price(s) in {env}</AlertTitle>
          <AlertDescription>
            <code>{missing.join(", ")}</code>
            <div className="mt-1 text-xs">
              Create these in Stripe with a matching <code>lookup_key</code>, or the related
              checkout flow will throw "Price not found".
            </div>
          </AlertDescription>
        </Alert>
      )}

      {results === null ? (
        <Card>
          <CardContent className="p-6 text-sm text-muted-foreground">
            Pick an environment above to run a check.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Results — {env}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                ({results.filter((r) => r.found).length}/{results.length} found)
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="px-4 py-2">Status</th>
                    <th className="px-4 py-2">Lookup key</th>
                    <th className="px-4 py-2">Amount</th>
                    <th className="px-4 py-2">Recurring</th>
                    <th className="px-4 py-2">Active</th>
                    <th className="px-4 py-2">Price ID</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.lookup_key} className="border-t">
                      <td className="px-4 py-2">
                        {r.found ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-destructive" />
                        )}
                      </td>
                      <td className="px-4 py-2 font-mono">{r.lookup_key}</td>
                      <td className="px-4 py-2">{formatAmount(r.unit_amount, r.currency)}</td>
                      <td className="px-4 py-2">{r.recurring ?? "one-time"}</td>
                      <td className="px-4 py-2">
                        {r.found ? (r.active ? "yes" : "no") : "—"}
                      </td>
                      <td className="px-4 py-2 font-mono text-xs text-muted-foreground">
                        {r.price_id ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
