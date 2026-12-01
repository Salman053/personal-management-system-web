"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { TrendingUp, FileText, Plus, Tag, Users } from "lucide-react";
import type { EmailTemplate, TemplateStats } from "@/types";
import { TemplateService } from "@/services/templates";
import { TemplateUtils } from "@/lib/template-utils";
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { TemplateQuickPreview } from "./template-quick-preview";

interface TemplateDashboardProps {
  onCreateNew?: () => void;
  onEditTemplate?: (template: EmailTemplate) => void;
  onPreviewTemplate?: (template: EmailTemplate) => void;
  className?: string;
}

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];
const tooltipStyle = { background: "var(--popover)", color: "var(--popover-foreground)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 };

export function TemplateDashboard({ onCreateNew, onEditTemplate, onPreviewTemplate, className = "" }: TemplateDashboardProps) {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<TemplateStats | null>(null);

  useEffect(() => { if (user) loadDashboardData(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadDashboardData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const userTemplates = await TemplateService.getUserTemplates(user.uid);
      setTemplates(userTemplates);
      setStats(TemplateUtils.calculateStats(userTemplates));
    } catch (error) {
      console.error("Error loading dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>;
  }

  if (!stats) return null;

  const recentTemplates = [...templates].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 6);
  const categoryData = Object.entries(stats.templatesByCategory).map(([category, count]) => ({ name: category, value: count }));
  const chartData = Object.entries(stats.templatesByCategory).map(([category, count]) => ({ category: category.length > 10 ? `${category.slice(0, 10)}...` : category, count }));

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total templates" value={stats.totalTemplates} icon={<FileText className="h-4 w-4" />} />
        <StatCard label="Categories" value={Object.keys(stats.templatesByCategory).length} icon={<Tag className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
        <StatCard label="Placeholders" value={stats.mostUsedPlaceholders.length} icon={<Users className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
        <StatCard label="Recent activity" value={stats.recentlyUsed.length} icon={<TrendingUp className="h-4 w-4" />} tone="bg-chart-3/10 text-chart-3" />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Templates by category</CardTitle><CardDescription>Distribution across categories.</CardDescription></CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="category" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Category distribution</CardTitle><CardDescription>Share of templates by category.</CardDescription></CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" outerRadius={90} innerRadius={55} paddingAngle={3} dataKey="value" stroke="var(--card)" strokeWidth={3} label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}>
                    {categoryData.map((_, index) => <Cell key={index} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {stats.mostUsedPlaceholders.length > 0 && (
        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Most used placeholders</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {stats.mostUsedPlaceholders.slice(0, 10).map((placeholder, index) => (
                <div key={placeholder} className="rounded-lg border border-border/60 p-3 text-center">
                  <div className="text-xs text-muted-foreground">#{index + 1}</div>
                  <p className="mt-1 truncate text-sm font-medium">{placeholder}</p>
                  <p className="text-xs text-muted-foreground">{templates.filter((t) => t.placeholders.includes(placeholder)).length} templates</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Recent templates</CardTitle><CardDescription>Recently updated templates.</CardDescription></CardHeader>
        <CardContent>
          {recentTemplates.length === 0 ? (
            <EmptyState icon={<FileText className="h-6 w-6" />} title="No templates yet" description="Create your first email template to get started." action={onCreateNew ? <Button onClick={onCreateNew}><Plus className="h-4 w-4" />Create template</Button> : undefined} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {recentTemplates.map((template) => (
                <TemplateQuickPreview key={template.id} template={template} onPreview={onPreviewTemplate} onEdit={onEditTemplate} className="h-full" />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}