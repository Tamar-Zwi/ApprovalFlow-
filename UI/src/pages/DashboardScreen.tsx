import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import fixtureData from '../../../sample-invoices.json';

type DashboardRoute = 'auto_approved' | 'human_review' | 'rejected';
type RouteFilter = 'all' | DashboardRoute;

interface FixtureInvoice {
  id: string;
  date?: string;
  department: string;
  category: string;
  vendor: string;
  total: number;
  currency?: string;
  invoiceNumber?: string;
  expected?: {
    route?: string;
    violations?: Array<{ rule_id?: string; note?: string }>;
    reason?: string;
  };
}

interface DashboardInvoice {
  trackingId: string;
  correlationId: string;
  status: string;
  vendor: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  category: string;
  department: string;
  receivedAt?: string;
  reason?: string;
  duplicateOfTrackingId?: string;
  route: DashboardRoute;
  source: 'fixture' | 'backend';
}

interface BudgetSummary {
  department: string;
  totalBudget: number;
  spent: number;
  remaining: number;
}

const routeLabelMap: Record<RouteFilter, string> = {
  all: 'All',
  auto_approved: 'Auto-approved',
  human_review: 'Human review',
  rejected: 'Rejected',
};

const sampleInvoices = fixtureData as { budgets?: Record<string, number>; fixtures?: FixtureInvoice[] };
const budgetMap = sampleInvoices.budgets ?? {};

const fixtureInvoices: DashboardInvoice[] = Array.isArray(sampleInvoices.fixtures)
  ? sampleInvoices.fixtures.map((invoice) => ({
      trackingId: invoice.id,
      correlationId: `fixture-${invoice.id}`,
      status: invoice.expected?.route ?? 'rejected',
      vendor: invoice.vendor,
      invoiceNumber: invoice.invoiceNumber ?? invoice.id,
      total: invoice.total,
      currency: invoice.currency ?? 'USD',
      category: invoice.category,
      department: invoice.department,
      receivedAt: invoice.date,
      reason: invoice.expected?.reason,
      route: normalizeRoute(invoice.expected?.route),
      source: 'fixture',
    }))
  : [];

function normalizeRoute(route?: string): DashboardRoute {
  if (route === 'auto_approve' || route === 'auto-approved') {
    return 'auto_approved';
  }
  if (route === 'human_review' || route === 'human-review') {
    return 'human_review';
  }
  return 'rejected';
}

function inferRouteFromBackendStatus(status: string): DashboardRoute {
  if (status === 'auto_approved' || status === 'approved' || status === 'paid' || status === 'paying') {
    return 'auto_approved';
  }
  if (status === 'pending_review' || status === 'received' || status === 'checking' || status === 'info_requested') {
    return 'human_review';
  }
  return 'rejected';
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
}

function formatDate(value?: string): string {
  if (!value) {
    return '—';
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toISOString().slice(0, 10);
}

export function DashboardScreen() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<RouteFilter>('all');
  const [backendInvoices, setBackendInvoices] = useState<DashboardInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadInvoices() {
      try {
        const response = await fetch('/api/dashboard');
        if (!response.ok) {
          throw new Error(`Dashboard request failed: ${response.status}`);
        }

        const payload = await response.json();
        if (isMounted) {
          const normalizedBackendInvoices: DashboardInvoice[] = Array.isArray(payload)
            ? payload.map((invoice: Record<string, unknown>) => ({
                trackingId: String(invoice.trackingId ?? ''),
                correlationId: String(invoice.correlationId ?? ''),
                status: String(invoice.status ?? 'received'),
                vendor: String(invoice.vendor ?? 'Unknown vendor'),
                invoiceNumber: String(invoice.invoiceNumber ?? '—'),
                total: Number(invoice.total ?? 0),
                currency: String(invoice.currency ?? 'USD'),
                category: String(invoice.category ?? 'uncategorized'),
                department: String(invoice.department ?? 'unknown'),
                receivedAt: typeof invoice.receivedAt === 'string' ? invoice.receivedAt : undefined,
                reason: typeof invoice.reason === 'string' ? invoice.reason : undefined,
                duplicateOfTrackingId: typeof invoice.duplicateOfTrackingId === 'string' ? invoice.duplicateOfTrackingId : undefined,
                route: inferRouteFromBackendStatus(String(invoice.status ?? 'received')),
                source: 'backend',
              }))
            : [];
          setBackendInvoices(normalizedBackendInvoices);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Unexpected dashboard error');
          setBackendInvoices([]);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    void loadInvoices();
    return () => {
      isMounted = false;
    };
  }, []);

  const visibleInvoices = useMemo(() => {
    const combined = [...fixtureInvoices, ...backendInvoices];
    const unique = new Map<string, DashboardInvoice>();
    combined.forEach((invoice) => {
      if (!unique.has(invoice.trackingId)) {
        unique.set(invoice.trackingId, invoice);
      }
    });

    return Array.from(unique.values());
  }, [backendInvoices]);

  const filteredInvoices = useMemo(() => {
    if (filter === 'all') {
      return visibleInvoices;
    }
    return visibleInvoices.filter((invoice) => invoice.route === filter);
  }, [filter, visibleInvoices]);

  const summary = useMemo(() => {
    const counts: Record<DashboardRoute, number> = { auto_approved: 0, human_review: 0, rejected: 0 };
    let autoApprovedAmount = 0;
    let humanReviewAmount = 0;
    let rejectedAmount = 0;
    let totalAmount = 0;

    for (const invoice of visibleInvoices) {
      const route = invoice.route;
      counts[route] = (counts[route] ?? 0) + 1;
      totalAmount += invoice.total;

      if (route === 'auto_approved') {
        autoApprovedAmount += invoice.total;
      } else if (route === 'human_review') {
        humanReviewAmount += invoice.total;
      } else {
        rejectedAmount += invoice.total;
      }
    }

    const budgetSummaries: BudgetSummary[] = Object.entries(budgetMap).map(([department, totalBudget]) => {
      const spent = visibleInvoices
        .filter((invoice) => invoice.department === department)
        .reduce((sum, invoice) => sum + invoice.total, 0);

      return {
        department: department.replace(/-2026Q2/g, '').replace(/^./, (char) => char.toUpperCase()),
        totalBudget,
        spent,
        remaining: totalBudget - spent,
      };
    });

    const categoryMap = new Map<string, { count: number; amount: number }>();
    for (const invoice of visibleInvoices) {
      const existing = categoryMap.get(invoice.category) ?? { count: 0, amount: 0 };
      existing.count += 1;
      existing.amount += invoice.total;
      categoryMap.set(invoice.category, existing);
    }

    const categories = [...categoryMap.entries()]
      .map(([label, value]) => ({ label: label.charAt(0).toUpperCase() + label.slice(1), count: value.count, amount: value.amount }))
      .sort((a, b) => b.amount - a.amount);

    const totalStatusCount = visibleInvoices.length || 1;
    const pieSegments = [
      { label: 'Auto-approved', value: counts.auto_approved, color: '#10b981' },
      { label: 'Human review', value: counts.human_review, color: '#f59e0b' },
      { label: 'Rejected', value: counts.rejected, color: '#ef4444' },
    ].filter((segment) => segment.value > 0);

    let currentAngle = 0;
    const pieBackground = pieSegments
      .map((segment) => {
        const span = (segment.value / totalStatusCount) * 360;
        const start = currentAngle;
        currentAngle += span;
        return `${segment.color} ${start}deg ${currentAngle}deg`;
      })
      .join(', ');

    return {
      counts,
      autoApprovedAmount,
      humanReviewAmount,
      rejectedAmount,
      totalAmount,
      budgetSummaries,
      categories,
      pieBackground,
    };
  }, [visibleInvoices]);

  const filterButtons: Array<{ key: RouteFilter; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'auto_approved', label: 'Auto-approved' },
    { key: 'human_review', label: 'Human review' },
    { key: 'rejected', label: 'Rejected' },
  ];

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-600">ApprovalFlow</p>
              <h1 className="text-2xl font-semibold text-slate-900">Invoice dashboard</h1>
              <p className="mt-1 text-sm text-slate-600">All invoices from the Dapr state store, including fixture data and live submissions.</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => navigate('/admin')}
                className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Back to admin
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap gap-2">
              {filterButtons.map((button) => (
                <button
                  key={button.key}
                  onClick={() => setFilter(button.key)}
                  className={`rounded-full px-3 py-1 text-sm font-medium ${filter === button.key ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                >
                  {button.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl bg-emerald-50 p-4">
                <p className="text-sm text-emerald-700">Auto-approved</p>
                <p className="mt-2 text-2xl font-semibold text-emerald-900">{summary.counts.auto_approved}</p>
                <p className="mt-1 text-sm text-emerald-700">{formatCurrency(summary.autoApprovedAmount)}</p>
              </div>
              <div className="rounded-xl bg-amber-50 p-4">
                <p className="text-sm text-amber-700">Human review</p>
                <p className="mt-2 text-2xl font-semibold text-amber-900">{summary.counts.human_review}</p>
                <p className="mt-1 text-sm text-amber-700">{formatCurrency(summary.humanReviewAmount)}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-4">
                <p className="text-sm text-rose-700">Rejected</p>
                <p className="mt-2 text-2xl font-semibold text-rose-900">{summary.counts.rejected}</p>
                <p className="mt-1 text-sm text-rose-700">{formatCurrency(summary.rejectedAmount)}</p>
              </div>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full text-left text-sm text-slate-600">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-4">Tracking ID</th>
                    <th className="py-2 pr-4">Vendor</th>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Department</th>
                    <th className="py-2 pr-4">Route</th>
                    <th className="py-2 pr-4">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-sm text-slate-500">Loading invoices…</td>
                    </tr>
                  )}
                  {!loading && error && (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-sm text-rose-600">{error}</td>
                    </tr>
                  )}
                  {!loading && !error && filteredInvoices.map((invoice) => (
                    <tr key={invoice.trackingId} className="border-b border-slate-100">
                      <td className="py-2 pr-4 font-mono text-xs text-slate-700">{invoice.trackingId}</td>
                      <td className="py-2 pr-4 text-slate-700">{invoice.vendor}</td>
                      <td className="py-2 pr-4">{formatDate(invoice.receivedAt)}</td>
                      <td className="py-2 pr-4">{invoice.department}</td>
                      <td className="py-2 pr-4">{routeLabelMap[invoice.route] ?? invoice.route}</td>
                      <td className="py-2 pr-4">{formatCurrency(invoice.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Route distribution</h2>
              <div className="mt-4 flex items-center gap-4">
                <div
                  className="h-28 w-28 rounded-full border-8 border-slate-200"
                  style={{ background: `conic-gradient(${summary.pieBackground})` }}
                />
                <div className="space-y-2 text-sm text-slate-600">
                  {Object.entries(summary.counts).map(([route, count]) => (
                    <div key={route} className="flex items-center justify-between gap-4">
                      <span>{routeLabelMap[route as DashboardRoute] ?? route}</span>
                      <span className="font-semibold">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Categories</h2>
              <div className="mt-4 space-y-3">
                {summary.categories.map((category) => (
                  <div key={category.label}>
                    <div className="mb-1 flex items-center justify-between text-sm text-slate-600">
                      <span>{category.label}</span>
                      <span>{formatCurrency(category.amount)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${Math.min(100, category.count * 18)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Budget remaining by department</h2>
              <div className="mt-4 space-y-3">
                {summary.budgetSummaries.length === 0 && (
                  <p className="text-sm text-slate-500">No department data yet.</p>
                )}
                {summary.budgetSummaries.map((item) => (
                  <div key={item.department}>
                    <div className="mb-1 flex items-center justify-between text-sm text-slate-600">
                      <span>{item.department}</span>
                      <span className="font-medium text-slate-700">{formatCurrency(item.remaining)} left</span>
                    </div>
                    <div className="mb-1 text-xs text-slate-500">
                      Budget: {formatCurrency(item.totalBudget)} · Spent: {formatCurrency(item.spent)}
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className="h-2 rounded-full bg-cyan-500" style={{ width: `${Math.min(100, (item.spent / item.totalBudget) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
