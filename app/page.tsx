"use client";

import React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Database,
  FlaskConical,
  Loader2,
  Shield,
  Sparkles,
  Table2,
  Terminal,
  TriangleAlert
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import type { ExecutionPreview, ExecutionResult, ParsedAction } from "@/types/contracts";

async function request<T>(path: string, init: RequestInit, appPassword?: string): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(appPassword ? { "x-app-password": appPassword } : {}),
      ...(init.headers ?? {})
    }
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(body.error ?? "Request failed");
  }

  return response.json();
}

function JsonBlock({ value, title }: { value: unknown; title: string }) {
  return (
    <div className="space-y-2">
      <div className="font-[var(--font-mono)] text-[11px] uppercase tracking-[0.16em] text-muted-foreground">{title}</div>
      <pre className="max-h-64 overflow-auto rounded-md border border-border/80 bg-slate-950 p-3 font-[var(--font-mono)] text-xs text-slate-100">
        {JSON.stringify(value, null, 2)}
      </pre>
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }: { icon: React.ComponentType<{ className?: string }>; title: string; description: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border/80 bg-muted/30 p-6 text-center">
      <Icon className="mx-auto h-5 w-5 text-muted-foreground" />
      <p className="mt-3 text-sm font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

export default function Home() {
  const [tables, setTables] = useState<string[]>([]);
  const [table, setTable] = useState("");
  const [prompt, setPrompt] = useState("");
  const [appPassword, setAppPassword] = useState("");
  const [allowBulkWrite, setAllowBulkWrite] = useState(false);
  const [parsedAction, setParsedAction] = useState<ParsedAction | null>(null);
  const [preview, setPreview] = useState<ExecutionPreview | null>(null);
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [isLoadingTables, setIsLoadingTables] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  const hasRows = (result?.rows.length ?? 0) > 0;

  const headers = useMemo(() => {
    if (!hasRows) {
      return [];
    }
    return Object.keys(result?.rows[0] ?? {});
  }, [hasRows, result?.rows]);

  async function loadTables() {
    setError(null);
    setIsLoadingTables(true);
    try {
      const data = await request<{ tables: string[] }>(
        "/api/schema/tables",
        {
          method: "GET"
        },
        appPassword
      );
      setTables(data.tables);
      if (!table && data.tables[0]) {
        setTable(data.tables[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tables");
    } finally {
      setIsLoadingTables(false);
    }
  }

  useEffect(() => {
    void loadTables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function parseAndPreview() {
    if (!table || !prompt.trim()) {
      setError("Select a table and enter a request");
      return;
    }

    setIsWorking(true);
    setError(null);
    setResult(null);

    try {
      const action = await request<ParsedAction>(
        "/api/nl/parse",
        {
          method: "POST",
          body: JSON.stringify({ table, prompt, mode: "preview" })
        },
        appPassword
      );
      setParsedAction(action);

      const previewResult = await request<ExecutionPreview>(
        "/api/crud/preview",
        {
          method: "POST",
          body: JSON.stringify({ action, allowBulkWrite })
        },
        appPassword
      );
      setPreview(previewResult);

      if (action.operation === "read") {
        await execute(action, true);
      } else {
        setShowConfirm(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse request");
    } finally {
      setIsWorking(false);
    }
  }

  async function execute(action = parsedAction, confirmed = false) {
    if (!action) {
      return;
    }

    setIsWorking(true);
    setError(null);

    try {
      const execution = await request<ExecutionResult>(
        "/api/crud/execute",
        {
          method: "POST",
          body: JSON.stringify({
            action,
            allowBulkWrite,
            confirmed
          })
        },
        appPassword
      );
      setResult(execution);
      setShowConfirm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Execution failed");
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1600px] p-4 pb-6 pt-6 md:p-8">
      <section className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="rounded-md bg-primary/15 px-2 py-1 font-[var(--font-mono)] text-[11px] tracking-wide text-primary">
              v1 sandbox
            </Badge>
            <Badge className="rounded-md bg-secondary px-2 py-1 font-[var(--font-mono)] text-[11px] tracking-wide text-secondary-foreground">
              single-table mode
            </Badge>
          </div>
          <h1 className="mt-3 font-[var(--font-mono)] text-3xl font-semibold tracking-tight md:text-4xl">Turso NL CRUD Explorer</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Natural-language actions with strict preview, parameterized execution, and write confirmation.
          </p>
        </div>

        <div className="w-full max-w-sm">
          <label className="mb-1.5 block font-[var(--font-mono)] text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            App Password (optional)
          </label>
          <Input
            type="password"
            value={appPassword}
            onChange={(event) => setAppPassword(event.target.value)}
            placeholder="x-app-password"
            className="bg-card/90"
          />
        </div>
      </section>

      {error ? (
        <div className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <div className="flex items-center gap-2">
            <TriangleAlert className="h-4 w-4" />
            {error}
          </div>
        </div>
      ) : null}

      <section className="space-y-4">
        <Card className="h-full border-border/80 bg-card/90">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Table2 className="h-5 w-5" />
              Execution Result
            </CardTitle>
            <CardDescription>Result stays visible while you iterate on prompts.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {result ? (
              <>
                <div className="rounded-md border border-border/80 bg-muted/35 p-3 text-sm">
                  <div className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    {result.message}
                  </div>
                  <div className="mt-1 font-[var(--font-mono)] text-xs text-muted-foreground">Latency: {result.latencyMs}ms</div>
                </div>

                {hasRows ? (
                  <div className="overflow-auto rounded-md border border-border/80">
                    <div className="min-w-[960px]">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            {headers.map((header) => (
                              <TableHead key={header} className="font-[var(--font-mono)] text-[11px] uppercase tracking-[0.12em]">
                                {header}
                              </TableHead>
                            ))}
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {result.rows.map((row, index) => (
                            <TableRow key={`row-${index}`}>
                              {headers.map((header) => (
                                <TableCell key={`${index}-${header}`} className="max-w-[420px] truncate font-[var(--font-mono)] text-xs">
                                  {String(row[header] ?? "")}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                ) : (
                  <EmptyState icon={Table2} title="No rows returned" description="Execution succeeded but the result set is empty." />
                )}
              </>
            ) : (
              <EmptyState
                icon={Table2}
                title="No execution result yet"
                description="Results will appear here after reads or confirmed write operations."
              />
            )}
          </CardContent>
        </Card>

        <div className="grid gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
          <Card className="h-full border-border/80 bg-card/90 xl:sticky xl:top-4">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Database className="h-5 w-5" />
              Command Input
            </CardTitle>
            <CardDescription>Prompt in natural language and choose your table scope.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-1.5 block font-[var(--font-mono)] text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Active Table
              </label>
              <div className="flex gap-2">
                <select
                  className="h-10 w-full rounded-lg border border-input bg-background/90 px-3 py-2 text-sm"
                  value={table}
                  onChange={(event) => setTable(event.target.value)}
                >
                  <option value="">Select table</option>
                  {tables.map((entry) => (
                    <option key={entry} value={entry}>
                      {entry}
                    </option>
                  ))}
                </select>
                <Button variant="outline" onClick={loadTables} disabled={isLoadingTables || isWorking}>
                  {isLoadingTables ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
                </Button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-[var(--font-mono)] text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Natural Language Request
              </label>
              <Textarea
                placeholder="e.g. update status to shipped where id is 42"
                className="min-h-36 resize-y bg-background/90"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
              />
            </div>

            <label className="flex items-start gap-2 rounded-md border border-border/80 bg-muted/25 p-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-input"
                checked={allowBulkWrite}
                onChange={(event) => setAllowBulkWrite(event.target.checked)}
              />
              <span>
                Allow bulk `UPDATE`/`DELETE` without filters
                <span className="mt-1 block text-xs text-muted-foreground">Disabled by default for safety.</span>
              </span>
            </label>

            <Button onClick={parseAndPreview} disabled={isWorking} className="w-full">
              {isWorking ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              Parse and run
            </Button>

            <div className="rounded-md border border-border/80 bg-muted/25 p-3 text-xs text-muted-foreground">
              <div className="mb-1 flex items-center gap-2 font-[var(--font-mono)] uppercase tracking-[0.12em]">
                <Shield className="h-3.5 w-3.5" />
                Guardrails
              </div>
              Writes require confirmation and are parameterized before execution.
            </div>
          </CardContent>
        </Card>

        <Card className="h-full border-border/80 bg-card/90">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Terminal className="h-5 w-5" />
              Parsed Intent
            </CardTitle>
            <CardDescription>Inspect interpretation, confidence, and SQL preview before applying writes.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {parsedAction ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="rounded-md bg-primary/15 font-[var(--font-mono)] text-[11px] tracking-wide text-primary">
                    {parsedAction.operation.toUpperCase()}
                  </Badge>
                  <Badge className="rounded-md bg-secondary font-[var(--font-mono)] text-[11px] tracking-wide text-secondary-foreground">
                    table: {parsedAction.table}
                  </Badge>
                  <Badge className="rounded-md bg-accent font-[var(--font-mono)] text-[11px] tracking-wide text-accent-foreground">
                    confidence: {parsedAction.confidence.toFixed(2)}
                  </Badge>
                </div>

                {parsedAction.clarificationNeeded ? (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                    Clarification: {parsedAction.clarificationNeeded}
                  </div>
                ) : null}

                <JsonBlock value={parsedAction} title="Parsed Action JSON" />
                {preview ? <JsonBlock value={preview} title="Execution Preview JSON" /> : null}
              </>
            ) : (
              <EmptyState
                icon={FlaskConical}
                title="No parsed action yet"
                description="Run a prompt to generate a structured action and SQL preview."
              />
            )}
          </CardContent>
          </Card>
        </div>
      </section>

      <Dialog
        open={showConfirm}
        title="Confirm write operation"
        description="Create, update, and delete operations require confirmation before execution."
        footer={
          <>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => execute(parsedAction, true)} disabled={isWorking}>
              Confirm and execute
            </Button>
          </>
        }
      >
        {preview ? <JsonBlock value={preview} title="Execution Preview JSON" /> : <p className="text-sm text-muted-foreground">No preview available.</p>}
      </Dialog>
    </main>
  );
}
