"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Filter, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FinanceRecord } from "@/types/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

interface AdvancedFiltersProps {
  filters: any;
  onFiltersChange: (filters: any) => void;
  transactions: FinanceRecord[];
}

export function AdvancedFilters({ filters, onFiltersChange, transactions }: AdvancedFiltersProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const categories = Array.from(new Set(transactions.map((t) => t.category))).filter(Boolean);
  const mediums = Array.from(new Set(transactions.map((t) => t.medium))).filter(Boolean);
  const years = Array.from(new Set(transactions.map((t) => new Date(t.date).getFullYear())))
    .filter((y) => !Number.isNaN(y))
    .sort((a, b) => b - a);

  const updateFilters = (updates: Partial<any>) => {
    onFiltersChange({ ...filters, ...updates });
  };

  const clearFilters = () => {
    onFiltersChange({
      search: "",
      type: "all",
      category: "all",
      medium: "all",
      dateFilter: { from: null, to: null, year: null },
    });
  };

  const hasActiveFilters =
    filters.search ||
    filters.type !== "all" ||
    filters.category !== "all" ||
    filters.medium !== "all" ||
    filters.dateFilter.from ||
    filters.dateFilter.to ||
    filters.dateFilter.year;

  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Filter className="h-4 w-4 text-muted-foreground" />
            Filters
          </CardTitle>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4" />
                Clear
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setIsExpanded(!isExpanded)}>
              {isExpanded ? "Hide filters" : "More filters"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 md:grid-cols-[1fr_180px]">
          <div className="space-y-2">
            <Label htmlFor="finance-search">Search</Label>
            <Input
              id="finance-search"
              placeholder="Search description, category, or counterparty..."
              value={filters.search}
              onChange={(e) => updateFilters({ search: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Type</Label>
            <Select value={filters.type} onValueChange={(value) => updateFilters({ type: value })}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="Income">Income</SelectItem>
                <SelectItem value="Expense">Expense</SelectItem>
                <SelectItem value="Borrowed">Borrowed</SelectItem>
                <SelectItem value="Lent">Lent</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isExpanded && (
          <div className="grid gap-4 border-t border-border/60 pt-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={filters.category} onValueChange={(value) => updateFilters({ category: value })}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>{category}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Payment medium</Label>
              <Select value={filters.medium} onValueChange={(value) => updateFilters({ medium: value })}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All mediums" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All mediums</SelectItem>
                  {mediums.map((medium) => (
                    <SelectItem key={medium} value={medium}>{medium}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Year</Label>
              <Select
                value={filters.dateFilter.year?.toString() || "all"}
                onValueChange={(value) =>
                  updateFilters({
                    dateFilter: { ...filters.dateFilter, year: value === "all" ? null : parseInt(value) },
                  })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All years" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All years</SelectItem>
                  {years.map((year) => (
                    <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 sm:col-span-2 xl:col-span-1">
              <Label>Date range</Label>
              <div className="grid grid-cols-2 gap-2">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("justify-start px-3 font-normal", !filters.dateFilter.from && "text-muted-foreground")}>
                      <CalendarIcon className="h-4 w-4" />
                      {filters.dateFilter.from ? format(filters.dateFilter.from, "MMM d") : "From"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={filters.dateFilter.from || undefined}
                      onSelect={(date) => updateFilters({ dateFilter: { ...filters.dateFilter, from: date || null } })}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("justify-start px-3 font-normal", !filters.dateFilter.to && "text-muted-foreground")}>
                      <CalendarIcon className="h-4 w-4" />
                      {filters.dateFilter.to ? format(filters.dateFilter.to, "MMM d") : "To"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={filters.dateFilter.to || undefined}
                      onSelect={(date) => updateFilters({ dateFilter: { ...filters.dateFilter, to: date || null } })}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
