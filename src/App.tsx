import { useEffect, useState } from 'react';
import {
  BookOpen,
  Download,
  Menu,
  MessageSquare,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import {
  createInitialSession,
  DEFAULT_BOT_CONFIG,
  DEFAULT_CATALOG,
  DEFAULT_OBJECTIONS,
  INITIAL_LEADS,
} from './data/defaults';
import type {
  ChatMessage,
  ConversationSession,
  LeadQualification,
  LeadRecord,
  LeadStage,
  ObjectionHandler,
  ProductTier,
  SalesBotConfig,
  WorkspaceTab,
} from './types/sales';
import { LiveChatView } from './components/LiveChatView';
import { LeadsView } from './components/LeadsView';
import { CatalogView } from './components/CatalogView';
import { SetupView } from './components/SetupView';

const STORAGE_KEYS = {
  config: 'meridian_sales_config_v1',
  catalog: 'meridian_sales_catalog_v1',
  objections: 'meridian_sales_objections_v1',
  leads: 'meridian_sales_leads_v1',
  sessions: 'meridian_sales_sessions_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: typeof MessageSquare;
}> = [
  { id: 'chat', label: 'Live Chat', icon: MessageSquare },
  { id: 'leads', label: 'Leads', icon: Users },
  { id: 'catalog', label: 'Catalog', icon: BookOpen },
  { id: 'setup', label: 'Setup', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [config, setConfig] = useState<SalesBotConfig>(() =>
    readStorage(STORAGE_KEYS.config, DEFAULT_BOT_CONFIG),
  );
  const [catalog, setCatalog] = useState<ProductTier[]>(() =>
    readStorage(STORAGE_KEYS.catalog, DEFAULT_CATALOG),
  );
  const [objections, setObjections] = useState<ObjectionHandler[]>(() =>
    readStorage(STORAGE_KEYS.objections, DEFAULT_OBJECTIONS),
  );
  const [leads, setLeads] = useState<LeadRecord[]>(() =>
    readStorage(STORAGE_KEYS.leads, INITIAL_LEADS),
  );
  const [sessions, setSessions] = useState<ConversationSession[]>(() => {
    const saved = readStorage<ConversationSession[]>(STORAGE_KEYS.sessions, []);
    return saved.length > 0
      ? saved
      : [createInitialSession(DEFAULT_BOT_CONFIG.greeting)];
  });
  const [activeSessionId, setActiveSessionId] = useState<string>(
    () => sessions[0]?.id ?? '',
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.catalog, JSON.stringify(catalog));
  }, [catalog]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.objections, JSON.stringify(objections));
  }, [objections]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.leads, JSON.stringify(leads));
  }, [leads]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify(sessions));
  }, [sessions]);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  function handleCreateNewSession() {
    const fresh = createInitialSession(config.greeting);
    setSessions((prev) => [fresh, ...prev].slice(0, 12));
    setActiveSessionId(fresh.id);
    setActiveTab('chat');
    setMobileMenuOpen(false);
  }

  function handleUpdateSession(updated: ConversationSession) {
    setSessions((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s)),
    );
  }

  function handleSaveLead(
    qualification: LeadQualification,
    transcript: ChatMessage[],
  ) {
    const now = new Date();
    const updatedAt = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;

    setLeads((prev) => {
      const existingIndex = prev.findIndex(
        (l) =>
          qualification.email !== 'Not shared yet' &&
          l.email.toLowerCase() === qualification.email.toLowerCase(),
      );
      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          ...qualification,
          updatedAt,
          transcript,
        };
        return next;
      }
      const created: LeadRecord = {
        ...qualification,
        id: `lead-${Date.now()}`,
        updatedAt,
        transcript,
      };
      return [created, ...prev];
    });
  }

  function handleUpdateLeadStage(id: string, stage: LeadStage) {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage } : l)));
  }

  function handleDeleteLead(id: string) {
    setLeads((prev) => prev.filter((l) => l.id !== id));
  }

  function handleExportCsv() {
    const headers = [
      'Contact Name',
      'Company',
      'Email',
      'Stage',
      'Recommended Plan',
      'Estimated ACV',
      'Timeline',
      'Updated',
    ];
    const rows = leads.map((l) => [
      l.contactName,
      l.company,
      l.email,
      l.stage,
      l.recommendedPlan,
      String(l.estimatedAcv),
      l.timeline,
      l.updatedAt,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'meridian-qualified-leads.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  const currentPageLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'Live Chat';

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* Left Sidebar (256px) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-150 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('chat');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Meridian
          </a>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'leads' && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isActive ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {leads.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-2 flex min-h-0 flex-1 flex-col border-t border-slate-200 px-3 pt-4 pb-3">
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-xs font-medium text-slate-500">
              Recent Chats
            </span>
            <button
              type="button"
              onClick={handleCreateNewSession}
              aria-label="Start new chat"
              className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto">
            {sessions.map((s) => {
              const selected = activeTab === 'chat' && s.id === activeSession?.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveSessionId(s.id);
                    setActiveTab('chat');
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                    selected
                      ? 'bg-slate-100 font-medium text-slate-900'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="truncate">{s.title}</span>
                  <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                    {s.createdAt}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb on left + Single primary action on right */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 whitespace-nowrap">Workspace</span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-semibold text-slate-900">
                {currentPageLabel}
              </h1>
            </div>
          </div>

          <div className="shrink-0">
            {activeTab === 'leads' ? (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCreateNewSession}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                New Chat
              </button>
            )}
          </div>
        </header>

        {/* Active View */}
        <main className="min-h-0 flex-1">
          {activeTab === 'chat' && activeSession && (
            <LiveChatView
              session={activeSession}
              config={config}
              catalog={catalog}
              objections={objections}
              onUpdateSession={handleUpdateSession}
              onSaveLead={handleSaveLead}
            />
          )}
          {activeTab === 'leads' && (
            <LeadsView
              leads={leads}
              onUpdateStage={handleUpdateLeadStage}
              onDeleteLead={handleDeleteLead}
              onStartNewChat={handleCreateNewSession}
            />
          )}
          {activeTab === 'catalog' && (
            <CatalogView
              catalog={catalog}
              objections={objections}
              onChangeCatalog={setCatalog}
              onChangeObjections={setObjections}
            />
          )}
          {activeTab === 'setup' && (
            <SetupView
              config={config}
              onChangeConfig={setConfig}
              onResetDefaults={() => setConfig(DEFAULT_BOT_CONFIG)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
