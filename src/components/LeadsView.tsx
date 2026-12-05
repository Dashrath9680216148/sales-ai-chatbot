import { useMemo, useState } from 'react';
import { Check, Copy, Search, Trash2, X } from 'lucide-react';
import type { LeadRecord, LeadStage } from '../types/sales';

interface LeadsViewProps {
  leads: LeadRecord[];
  onUpdateStage: (id: string, stage: LeadStage) => void;
  onDeleteLead: (id: string) => void;
  onStartNewChat: () => void;
}

const STAGE_OPTIONS: Array<'All' | LeadStage> = [
  'All',
  'Demo Ready',
  'Qualified',
  'Discovery',
  'Unqualified',
];

function stageTextStyle(stage: LeadStage): string {
  switch (stage) {
    case 'Demo Ready':
      return 'text-emerald-700 font-semibold';
    case 'Qualified':
      return 'text-blue-700 font-semibold';
    case 'Discovery':
      return 'text-amber-700 font-medium';
    default:
      return 'text-slate-500 font-medium';
  }
}

export function LeadsView({
  leads,
  onUpdateStage,
  onDeleteLead,
  onStartNewChat,
}: LeadsViewProps) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | LeadStage>('All');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(
    leads[0]?.id ?? null,
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesStage = stageFilter === 'All' || lead.stage === stageFilter;
      const matchesSearch =
        !q ||
        lead.contactName.toLowerCase().includes(q) ||
        lead.company.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.recommendedPlan.toLowerCase().includes(q);
      return matchesStage && matchesSearch;
    });
  }, [leads, search, stageFilter]);

  const selectedLead =
    filteredLeads.find((l) => l.id === selectedLeadId) ??
    leads.find((l) => l.id === selectedLeadId) ??
    null;

  const totalAcv = useMemo(
    () => filteredLeads.reduce((acc, item) => acc + (item.estimatedAcv || 0), 0),
    [filteredLeads],
  );
  const demoReadyCount = useMemo(
    () => filteredLeads.filter((item) => item.stage === 'Demo Ready').length,
    [filteredLeads],
  );

  function copyDraft(lead: LeadRecord) {
    navigator.clipboard.writeText(lead.followUpEmailDraft);
    setCopiedId(lead.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-slate-50">
        {/* Metrics & Filters Header */}
        <div className="border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex flex-wrap items-center gap-8">
              <div>
                <p className="text-xs text-slate-500">Tracked Leads</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  {filteredLeads.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Demo Ready</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-emerald-700 tabular-nums">
                  {demoReadyCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Pipeline ACV</p>
                <p className="mt-0.5 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                  ${totalAcv.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by contact, company, or plan…"
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              {STAGE_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStageFilter(option)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    stageFilter === option
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* High-Density Table */}
        <div className="flex-1 overflow-auto">
          {filteredLeads.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-16 text-center">
              <p className="text-sm font-semibold text-slate-900">
                No matching qualified leads
              </p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                Run a conversation in Live Chat and save the AI qualification summary, or
                clear your active filters.
              </p>
              <button
                type="button"
                onClick={onStartNewChat}
                className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800"
              >
                Open Live Chat
              </button>
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-6 py-3">Contact</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Recommended Tier</th>
                  <th className="px-4 py-3 text-right">Est. ACV</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-6 py-3 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredLeads.map((lead) => {
                  const isSelected = selectedLead?.id === lead.id;
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => setSelectedLeadId(lead.id)}
                      className={`h-11 cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-6 py-2.5 font-medium text-slate-900 whitespace-nowrap">
                        {lead.contactName}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                        {lead.company}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                        {lead.recommendedPlan}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-900 tabular-nums whitespace-nowrap">
                        {lead.estimatedAcv > 0
                          ? `$${lead.estimatedAcv.toLocaleString()}`
                          : '—'}
                      </td>
                      <td className={`px-4 py-2.5 whitespace-nowrap ${stageTextStyle(lead.stage)}`}>
                        {lead.stage}
                      </td>
                      <td className="px-6 py-2.5 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {lead.updatedAt}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Lead Inspector Drawer */}
      {selectedLead && (
        <aside className="flex w-full shrink-0 flex-col border-t border-slate-200 bg-white lg:w-[400px] lg:border-t-0 lg:border-l">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-slate-900">
                {selectedLead.contactName}
              </h3>
              <p className="truncate text-xs text-slate-500">
                {selectedLead.company} <span aria-hidden="true">·</span> {selectedLead.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLeadId(null)}
              aria-label="Close lead details"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <div>
              <label
                htmlFor="lead-stage-select"
                className="block text-xs font-medium text-slate-500"
              >
                Pipeline Stage
              </label>
              <select
                id="lead-stage-select"
                value={selectedLead.stage}
                onChange={(e) =>
                  onUpdateStage(selectedLead.id, e.target.value as LeadStage)
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="Demo Ready">Demo Ready</option>
                <option value="Qualified">Qualified</option>
                <option value="Discovery">Discovery</option>
                <option value="Unqualified">Unqualified</option>
              </select>
            </div>

            <dl className="divide-y divide-slate-100 text-sm">
              <div className="py-2.5">
                <dt className="text-xs text-slate-500">Pain Point</dt>
                <dd className="mt-1 text-slate-700 leading-relaxed">
                  {selectedLead.painPoint}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-3 py-2.5">
                <div>
                  <dt className="text-xs text-slate-500">Budget</dt>
                  <dd className="mt-0.5 text-xs font-medium text-slate-800">
                    {selectedLead.budgetSignal}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Timeline</dt>
                  <dd className="mt-0.5 text-xs font-medium text-slate-800">
                    {selectedLead.timeline}
                  </dd>
                </div>
              </div>
              <div className="py-2.5">
                <dt className="text-xs text-slate-500">Next Best Action</dt>
                <dd className="mt-1 text-slate-800">{selectedLead.nextBestAction}</dd>
              </div>
            </dl>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">
                  Follow-Up Email Draft
                </span>
                <button
                  type="button"
                  onClick={() => copyDraft(selectedLead)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                >
                  {copiedId === selectedLead.id ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-700">
                {selectedLead.followUpEmailDraft}
              </pre>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-700">
                Conversation Transcript ({selectedLead.transcript.length})
              </p>
              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                {selectedLead.transcript.map((m) => (
                  <div key={m.id} className="text-xs leading-relaxed">
                    <span className="font-semibold text-slate-800">
                      {m.role === 'user' ? selectedLead.contactName : 'Sales Advisor'}
                    </span>{' '}
                    <span className="font-mono text-slate-400 tabular-nums">
                      {m.timestamp}
                    </span>
                    <p className="mt-0.5 text-slate-600">{m.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 p-4">
            <button
              type="button"
              onClick={() => {
                onDeleteLead(selectedLead.id);
                setSelectedLeadId(null);
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove Lead
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}
