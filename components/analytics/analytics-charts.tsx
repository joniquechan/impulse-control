"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CATEGORIES, TRIGGERS, type Currency } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import type { AnalyticsData } from "@/types/database";

const CHART_COLORS = ["#5B8A72", "#7BA08A", "#E8C872", "#C4A35A", "#4A6B5A", "#9BB5A4", "#D4B96A"];

export function AnalyticsCharts({
  data,
  currency,
}: {
  data: AnalyticsData;
  currency: Currency;
}) {
  const categoryData = data.byCategory.map((row) => ({
    ...row,
    label: CATEGORIES.find((c) => c.value === row.category)?.label ?? row.category,
  }));

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Insight
          label="Avg saved / active day"
          value={formatMoney(data.averagePerDayCents, currency)}
        />
        <Insight label="Longest streak" value={`${data.longestStreak} days`} />
        <Insight
          label="Top temptation"
          value={data.topTemptation?.name ?? "—"}
          hint={
            data.topTemptation
              ? `${data.topTemptation.count} times`
              : undefined
          }
        />
        <Insight
          label="Top trigger"
          value={
            data.topTrigger
              ? TRIGGERS.find((t) => t.value === data.topTrigger?.trigger)?.label ??
                data.topTrigger.trigger
              : "—"
          }
          hint={
            data.topTrigger ? `${data.topTrigger.count} times` : undefined
          }
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Savings over time</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.savingsOverTime}>
              <defs>
                <linearGradient id="savingsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5B8A72" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#5B8A72" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => formatMoney(v, currency, { compact: true })}
              />
              <Tooltip
                formatter={(value) => formatMoney(Number(value), currency)}
                labelFormatter={(label) => String(label)}
              />
              <Area
                type="monotone"
                dataKey="cumulativeCents"
                stroke="#5B8A72"
                fill="url(#savingsFill)"
                name="Cumulative"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">By category</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => formatMoney(v, currency, { compact: true })}
                />
                <Tooltip formatter={(value) => formatMoney(Number(value), currency)} />
                <Bar dataKey="amountCents" name="Saved" radius={[8, 8, 0, 0]}>
                  {categoryData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">By weekday</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byWeekday}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => formatMoney(v, currency, { compact: true })}
                />
                <Tooltip formatter={(value) => formatMoney(Number(value), currency)} />
                <Bar
                  dataKey="amountCents"
                  name="Saved"
                  fill="#7BA08A"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monthly savings</CardTitle>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.monthlySavings}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => formatMoney(v, currency, { compact: true })}
              />
              <Tooltip formatter={(value) => formatMoney(Number(value), currency)} />
              <Bar
                dataKey="amountCents"
                name="Saved"
                fill="#E8C872"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="sr-only">
        <h2>Analytics data tables</h2>
        <table>
          <caption>Savings by category</caption>
          <thead>
            <tr>
              <th>Category</th>
              <th>Amount</th>
              <th>Count</th>
            </tr>
          </thead>
          <tbody>
            {categoryData.map((row) => (
              <tr key={row.category}>
                <td>{row.label}</td>
                <td>{formatMoney(row.amountCents, currency)}</td>
                <td>{row.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table>
          <caption>Savings by weekday</caption>
          <thead>
            <tr>
              <th>Weekday</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.byWeekday.map((row) => (
              <tr key={row.weekday}>
                <td>{row.label}</td>
                <td>{formatMoney(row.amountCents, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table>
          <caption>Cumulative savings over time</caption>
          <thead>
            <tr>
              <th>Date</th>
              <th>Day total</th>
              <th>Cumulative</th>
            </tr>
          </thead>
          <tbody>
            {data.savingsOverTime.map((row) => (
              <tr key={row.date}>
                <td>{row.date}</td>
                <td>{formatMoney(row.amountCents, currency)}</td>
                <td>{formatMoney(row.cumulativeCents, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Insight({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card px-4 py-3 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 truncate text-lg font-semibold">{value}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
