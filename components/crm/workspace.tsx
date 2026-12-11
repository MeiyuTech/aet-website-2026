'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, Calculator, CheckCheck, CircleCheck, ChevronDown, ChevronLeft, ChevronRight, Clock3, CreditCard, Ellipsis, FileCheck2, FileText, FlaskConical, FolderOpen, Globe, GraduationCap, LayoutDashboard, LayoutGrid, LogOut, Mail,  PanelLeftClose, PanelLeftOpen, PanelRight, Plus, RotateCcw, Search, SlidersHorizontal, Truck, Upload, X } from 'lucide-react';
import { WORKSPACE_PAGE_SIZE, date, label, money, officeCodes, purposeLabel, type CaseReference, type WorkspaceFilter, type WorkspaceRow, type WorkspaceSnapshot, type WorkspaceView } from '@/lib/crm/contracts';
import { Badge, OfficeBadge, WorkspaceDialog, WorkspaceError, errorMessage, request } from './ui';
import IntakeDrawer from './intake-drawer';
import CaseDrawer from './case-drawer';
import CompletionProgress from './completion-progress';
import RecordsSkeleton from './records-skeleton';
import LiveCaseDrawer from './live-case-drawer';
import { usePreviewDocumentCounts } from './document-counts';
import { documentCountLabel } from '@/lib/crm/document-counts';
import { GlassButton } from '@/components/liquid-glass/glass-button';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import {
  GlassMenu, GlassMenuContent, GlassMenuGroup, GlassMenuItem, GlassMenuLabel,
  GlassMenuRadioGroup, GlassMenuRadioItem, GlassMenuSeparator, GlassMenuTrigger,
} from '@/components/liquid-glass/glass-menu';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { NavigationButton } from './case-navigation';
import { GlassTabs } from '@/components/liquid-glass/glass-tabs';
import './glass-utilities.css';
import s from './crm.module.css';

const statusFilters = [
  { value: 'all', label: 'All', icon: LayoutGrid },
  { value: 'paid', label: 'Paid', icon: CreditCard },
  { value: 'completed', label: 'Completed', icon: CircleCheck },
] as const;
const sortOptions = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Name A–Z' },
];

const names: Record<WorkspaceView, string> = { applications: 'Applications', formal: 'FCE', equivalency: 'Pre-Evaluation', payments: 'Payment Links', documents: 'Documents' };
const descriptions: Partial<Record<WorkspaceView, string>> = { formal: 'Review applications, confirm quotes and release completed reports.', equivalency: 'Review preliminary assessments before the next step in a client’s journey.', payments: 'Keep payments and their linked applications in one place.', documents: 'Find supporting documents and completed reports.' };
// Temporarily simplify the workspace while keeping these views available by URL.
const hiddenNavigationViews: WorkspaceView[] = ['formal', 'payments'];
const showOverviewCards = false;
const sidebarPreferenceKey = 'aet.crm.sidebar-collapsed';
type Modal = 'payment' | 'import' | null;

function mobileUpdatedDate(value: string) {
  const day = date(value);
  if (day === 'Not recorded') return day;
  return new Date(value).toLocaleDateString('en-US', {
    timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric',
    year: day.slice(0, 4) === date(new Date().toISOString()).slice(0, 4) ? undefined : 'numeric',
  });
}

function DetailTrigger({ row, section, onOpen, compact = false }: { compact?: boolean; row: WorkspaceRow; section: 'education' | 'service'; onOpen: () => void }) {
  const title = section === 'education' ? row.educations[0]?.degree || 'Not provided' : row.service;
  const hint = section === 'education' ? row.educations[0]?.school || 'No education records' : purposeLabel(row.purpose);
  if (section === 'education' && !row.educations.length) return <div className={s.detailCellEmpty}><span className={s.cellTitle}>{title}</span>{!compact && <small className={s.cellHint}>{hint}</small>}</div>;
  return <button type="button" className={s.detailCell} aria-label={`View ${section} for ${row.name}`} aria-haspopup="dialog" onClick={onOpen}>
    <span className={s.cellTitle}>
      {!compact && <PanelRight size={14} aria-hidden="true" />}
      <span>{title}{section==='service'&&row.mailDelivery&&<span className={s.mailIcon} title="Need to mail hard copy" role="img" aria-label="Mail delivery requested"><Truck size={17}/></span>}</span>
    </span>
    {(!compact || (section === 'education' && row.educations[0]?.school)) && <small className={s.cellHint}>{hint}</small>}
  </button>;
}

function PaymentTrigger({ row, liveData, onOpen, compact = false }: { compact?: boolean; row: WorkspaceRow; liveData?: boolean; onOpen: () => void }) {
  return <button type="button" className={`${s.detailCell} ${s.paymentTrigger}`} aria-label={`View payment for ${row.name}`} aria-haspopup="dialog" onClick={onOpen}>
    <span className={s.cellTitle}>{!compact && <PanelRight size={14} aria-hidden="true" />}<span className={s.amount}>{(liveData || row.historical) && row.amount === null ? 'Not recorded' : money(row.amount)}</span></span>
    <small className={row.payment_status === 'paid' ? s.paymentPaid : s.paymentPending}>{!compact && row.payment_status === 'paid' && <CheckCheck size={12} />}{label(row.payment_status)}</small>
  </button>;
}

export default function CRMWorkspace({ emailPreviewEnabled=false, preview=false, initialView = 'applications', initialCase = null }: { emailPreviewEnabled?:boolean; preview?:boolean; initialView?: WorkspaceView; initialCase?: CaseReference | null }) {
  const [view, setView] = useState(initialView), [filter, setFilter] = useState<WorkspaceFilter>('all');
  const [search, setSearch] = useState(''), [office, setOffice] = useState('all'), [sort, setSort] = useState('newest'), [page, setPage] = useState(1);
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot | null>(null), [loading, setLoading] = useState(true), [error, setError] = useState(''), [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<CaseReference | null>(initialCase), [detailTab, setDetailTab] = useState('overview');
  const [modal, setModal] = useState<Modal>(null), [menuOpen, setMenuOpen] = useState(false), [toast, setToast] = useState(''), [exporting, setExporting] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (searchOpen) searchInput.current?.focus({ preventScroll: true });
  }, [searchOpen]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null), menuRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    try { setSidebarCollapsed(localStorage.getItem(sidebarPreferenceKey) === 'true'); }
    catch { /* The sidebar still works when browser storage is unavailable. */ }
  }, []);
  function toggleSidebar() {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try { localStorage.setItem(sidebarPreferenceKey, String(next)); }
    catch { /* Remembering the preference is optional. */ }
  }
  const query = new URLSearchParams({ ...(preview?{source:'preview'}:{}), view, filter, office, q: search, sort, page: String(page) }).toString();
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError('');
    const timer = setTimeout(() => request<WorkspaceSnapshot>('/api/staff-workspace?' + query, undefined, controller.signal).then(value => { setSnapshot(value); setLoading(false); }).catch(e => {
      if (e.name === 'AbortError') return;
      setSnapshot(null); setLoading(false); setError(errorMessage(e));
      if (e instanceof WorkspaceError && e.status === 401) location.assign('/admin/login');
    }), 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, revision]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 5000); return () => clearTimeout(timer); }, [toast]);
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const buttons = () => Array.from(sidebarRef.current?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled)') || []);
    buttons()[0]?.focus();
    function key(event: KeyboardEvent) { const elements = buttons(), first = elements[0], last = elements[elements.length - 1]; if (event.key === 'Escape') setMenuOpen(false); if (event.key === 'Tab' && event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); } else if (event.key === 'Tab' && !event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); } }
    document.addEventListener('keydown', key); return () => { document.body.style.overflow = previous; document.removeEventListener('keydown', key); menuRef.current?.focus(); };
  }, [menuOpen]);
  const refresh = () => setRevision(value => value + 1);
  const changeView = (value: WorkspaceView) => { setView(value); setSearchOpen(false); setFilter('all'); setSearch(''); setPage(1); setMenuOpen(false); };
  const open = (row: CaseReference, tab = 'overview') => { setSelected({ id: row.id, kind: row.kind, historical: row.historical }); setDetailTab(tab); };
  const openModal = (value: Modal) => { setMenuOpen(false); setModal(value); };
  const rows = loading ? [] : snapshot?.rows || [], stats = snapshot?.stats;
  const total = snapshot?.total || 0, visiblePage = snapshot?.page || 1, pageSize = snapshot?.pageSize || WORKSPACE_PAGE_SIZE, pages = Math.max(1, Math.ceil(total / pageSize));
  const pageNumbers = Array.from({ length: Math.min(5, pages) }, (_, i) => Math.max(1, Math.min(visiblePage - 2, pages - 4)) + i);
  const isList = ['applications', 'formal', 'equivalency'].includes(view);
  const documentCounts = usePreviewDocumentCounts(loading ? null : snapshot, preview && isList);
  const historicalSelection = selected?.historical ? snapshot?.rows.find(row => row.historical && row.kind === selected.kind && row.id === selected.id) : undefined;
  const documentHint = (row: WorkspaceRow) => row.historical ? 'Legacy · Read only' : documentCountLabel(preview && row.intakeVersion === 2 ? documentCounts[row.id] : row.files.filter(file => file.kind === 'document').length);
  function closeSearch() {
    setSearchOpen(false);
    setSearch('');
    setPage(1);
    searchButton.current?.focus();
  }
  async function exportRows() {
    setExporting(true);
    try { const response = await fetch('/api/staff-workspace?' + query + '&export=csv', { cache: 'no-store' }); if (!response.ok) throw new WorkspaceError((await response.json()).error, response.status); const url = URL.createObjectURL(await response.blob()); const link = document.createElement('a'); link.href = url; link.download = 'aet-applications.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); setToast('Exported applications matching your filters.'); } catch (e) { setToast(errorMessage(e)); } finally { setExporting(false); }
  }
  async function signOut() {
    try { await request('/api/staff-auth/logout', {}); location.assign('/admin/login'); } catch (e) { setToast(errorMessage(e)); }
  }
  const officeOptions = [
    { value: 'all', label: 'All' },
    ...(snapshot?.staff.offices ?? []).map(name => ({ value: name, label: name })),
    ...(snapshot?.staff.includeUnassigned ? [{ value: 'unassigned', label: 'Unassigned' }] : []),
  ];
  const officeLabel = officeOptions.find(option => option.value === office)?.label ?? office;
  const sortLabel = sortOptions.find(option => option.value === sort)?.label;
  const changeOffice = (value: string | null) => { setOffice(value ?? 'all'); setPage(1); };
  const changeSort = (value: string | null) => { setSort(value ?? 'newest'); setPage(1); };
  const headingActions = (
    <div className={s.headingActions} data-crm-glass-ui="">
      <GlassButton size="lg" className={s.glassAction} icon={<Upload />} iconPosition="start"
        aria-label="Import orders" title="Import orders" onClick={() => openModal('import')}>
        <span className={s.actionLabel}>Import orders</span>
      </GlassButton>
      {view === 'payments' ? (
        <GlassButton material="tinted" size="lg" className={s.glassPrimary} icon={<Plus />}
          iconPosition="start" onClick={() => openModal('payment')}>New payment request</GlassButton>
      ) : (
        <GlassButton asChild material="tinted" size="lg" className={s.glassPrimary} icon={<Plus />} iconPosition="start">
          <a href="/application" aria-label="New application" title="New application"><span className={s.actionLabel}>New application</span></a>
        </GlassButton>
      )}
    </div>
  );
  const navigation = [{ id: 'applications', icon: LayoutDashboard }, { id: 'formal', icon: FileCheck2 }, { id: 'equivalency', icon: GraduationCap }, { id: 'payments', icon: CreditCard }] as const;
  return <div className={s.workspace + (sidebarCollapsed ? ' ' + s.workspaceCollapsed : '')} lang="en">
    <a className={s.skipLink} href="#crm-main">Skip to workspace</a>
    {menuOpen && <button className={s.menuBackdrop} aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <aside ref={sidebarRef} id="crm-navigation" className={s.sidebar + (menuOpen ? ' ' + s.sidebarOpen : '')}>
      <a className={s.brand} href="/" aria-label="AET website"><img className={s.brandWordmark} src="/brand/aet-logo-header.svg" width="190" height="44" alt="American Education and Translation Services,CORP (AET)" /><img className={s.brandEmblem} src="/brand/aet-icon-192.png" width="40" height="40" alt="" /></a>
      <div className={s.workspaceLabel}>
        <button type="button" className={s.sidebarToggle} onClick={toggleSidebar} aria-expanded={!sidebarCollapsed} aria-controls="crm-navigation" aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{sidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}</button>
        <span className={s.workspaceMark + ' ' + s.mobileWorkspaceMark}><LayoutDashboard size={17} /></span><div>AET Workspace<small>Client services</small></div><span className={s.liveDot} />
      </div>
      <p className={s.navLabel}>WORKSPACE</p><nav aria-label="CRM navigation" className={s.nav}>{navigation.filter(item => !hiddenNavigationViews.includes(item.id)).map(item => preview ? <a key={item.id} href={'/admin/CRM?view='+item.id} aria-label={names[item.id]} title={sidebarCollapsed ? names[item.id] : undefined}><item.icon size={19} strokeWidth={1.7}/><span>{names[item.id]}</span></a> : <button key={item.id} onClick={() => changeView(item.id)} className={view === item.id ? s.navActive : ''} aria-current={view === item.id ? 'page' : undefined} aria-label={names[item.id]} title={sidebarCollapsed ? names[item.id] : undefined}><item.icon size={19} strokeWidth={1.7} /><span>{names[item.id]}</span></button>)}
        <a href="/admin/CRM?source=preview" className={preview ? s.navActive : undefined}
          aria-current={preview ? 'page' : undefined} aria-label="Test" title={sidebarCollapsed ? 'Test' : undefined}>
          <FlaskConical size={19} strokeWidth={1.7} /><span>Test</span>
        </a>
      </nav>
      <p className={s.navLabel}>TOOLS</p><nav className={s.nav} aria-label="CRM tools"><a href="/admin/CRM/gpa-calculator" target="_blank" rel="noopener noreferrer" aria-label="GPA calculator (opens in a new tab)" title={sidebarCollapsed ? 'GPA calculator (opens in a new tab)' : undefined}><Calculator size={18} /><span>GPA calculator</span></a>{emailPreviewEnabled && <a href="/admin/email-preview" aria-label="Email Templates" title={sidebarCollapsed ? 'Email Templates' : undefined}><Mail size={18} /><span>Email Templates</span></a>}</nav>
      <div className={s.sidebarBottom}>
        <button type="button" className={s.refreshButton} onClick={refresh} disabled={loading} aria-label="Refresh" title={sidebarCollapsed ? 'Refresh' : undefined}>
          <RotateCcw size={17} aria-hidden="true" /><span>Refresh</span>
        </button>
        <a className={s.websiteLink} href="/" aria-label="Visit AET website" title={sidebarCollapsed ? 'Visit AET website' : undefined}><Globe size={18} /><span>Visit AET website</span></a>
        <div className={s.profile}><span title={snapshot?.staff.email}>AT</span><div>AET team<small title={snapshot?.staff.email}>{snapshot?.staff.email || 'Loading…'}</small></div><button className={s.iconButton} aria-label="Sign out" title={sidebarCollapsed ? 'Sign out' : undefined} onClick={signOut}><LogOut size={16} /></button></div>
      </div>
    </aside>
    <div className={s.mainShell} inert={menuOpen}>
      <main id="crm-main" className={isList ? `${s.main} ${s.listMain}` : s.main}>
        <div className={s.pageHeading}><div><div className={s.headingIntro} data-crm-glass-ui=""><NavigationButton buttonRef={menuRef} open={menuOpen} onOpen={() => setMenuOpen(true)} /><div className={s.eyebrow}>AET CLIENT SERVICES</div></div><h1>{preview?'Test Applications':names[view]}<span className={s.headingDot}>.</span></h1>{descriptions[view] && <p>{descriptions[view]}</p>}</div>{isList ? (
            <div className={s.headerMenus} data-crm-glass-ui="">
              <GlassMenu>
                <GlassMenuTrigger className={s.optionsTrigger} aria-label={`List options, office: ${officeLabel}, sort: ${sortLabel}`} title="List options">
                  <SlidersHorizontal aria-hidden="true" />
                  <span className={s.officeSummary}>{officeLabel}</span>
                  <span className={s.sortSummary}>{sortLabel}</span>
                  <ChevronDown aria-hidden="true" />
                </GlassMenuTrigger>
                <GlassMenuContent align="end" className={s.optionsMenu} aria-label="List options">
                  <GlassMenuGroup>
                    <GlassMenuLabel>Office</GlassMenuLabel>
                    <GlassMenuRadioGroup value={office} onValueChange={changeOffice} aria-label="Office">
                      {officeOptions.map(option => <GlassMenuRadioItem key={option.value} value={option.value}>{option.label}</GlassMenuRadioItem>)}
                    </GlassMenuRadioGroup>
                  </GlassMenuGroup>
                  <GlassMenuSeparator />
                  <GlassMenuGroup>
                    <GlassMenuLabel>Sort applications</GlassMenuLabel>
                    <GlassMenuRadioGroup value={sort} onValueChange={changeSort} aria-label="Sort applications">
                      {sortOptions.map(option => <GlassMenuRadioItem key={option.value} value={option.value}>{option.label}</GlassMenuRadioItem>)}
                    </GlassMenuRadioGroup>
                  </GlassMenuGroup>
                </GlassMenuContent>
              </GlassMenu>
              <GlassMenu>
                <GlassMenuTrigger className={s.toolsTrigger} aria-label="More" title="More">
                  <Ellipsis aria-hidden="true" />
                </GlassMenuTrigger>
                <GlassMenuContent align="end" className={s.toolsMenu}>
                  <GlassMenuItem onSelect={() => openModal('import')}><Upload aria-hidden="true" />Import orders</GlassMenuItem>
                  <GlassMenuItem onSelect={() => location.assign('/application')}><Plus aria-hidden="true" />New application</GlassMenuItem>
                  <GlassMenuItem disabled={loading || exporting || !total} onSelect={exportRows}><ArrowDownToLine aria-hidden="true" />Export</GlassMenuItem>
                </GlassMenuContent>
              </GlassMenu>
            </div>
          ) : headingActions}
        </div>
        {showOverviewCards && <section className={s.stats} aria-label="Application overview">
          <button className={s.stat} onClick={() => changeView('applications')}><div className={s.statTop}>Total applications<LayoutDashboard size={17} /></div><div className={s.statValue}>{stats?.total ?? '—'}<span>{office === 'all' ? 'Across your permitted offices' : office === 'unassigned' ? 'Unassigned applications' : office}</span></div><div className={s.statBottom}><span className={s.tinyDot} />Workspace overview</div></button>
          <button className={s.stat + ' ' + s.attentionStat} onClick={() => { changeView('applications'); setFilter('attention'); }}><div className={s.statTop}>Needs attention<Clock3 size={17} /></div><div className={s.statValue}>{stats?.attention ?? '—'}<span>Ready for your next step</span></div><div className={s.statBottom}>View applications<ArrowRight size={14} /></div></button>
          <button className={s.stat} onClick={() => { changeView('applications'); setFilter('processing'); }}><div className={s.statTop}>In progress<FileCheck2 size={17} /></div><div className={s.statValue}>{stats?.processing ?? '—'}<span>Moving toward completion</span></div><div className={s.statBottom}><span className={s.tinyDot + ' ' + s.greenDot} />{stats?.completed ?? '—'} completed applications</div></button>
          <button className={s.stat} onClick={() => changeView('payments')}><div className={s.statTop}>Awaiting payment<CreditCard size={17} /></div><div className={s.statValue}>{stats ? money(stats.outstanding) : '—'}<span>{stats?.unpaid ?? '—'} unpaid applications{stats?.unquoted ? ` · ${stats.unquoted} without a recorded amount` : ''}</span></div><div className={s.statBottom}>View payments<ArrowRight size={14} /></div></button>
        </section>}
        <section className={s.tablePanel} aria-label={names[view] + ' list'} aria-busy={loading}>
          {!isList && <div className={s.listToolbar} data-crm-glass-ui="">
            <h2 className={s.toolbarTitle}>{view === 'payments' ? 'Application Payments' : 'Client Documents'} <span>{loading ? '—' : total}{view === 'documents' ? ' applications' : ''}</span></h2>
            <GlassButton
              size="lg" material="tinted" className={s.toolbarExport}
              aria-label={exporting ? 'Exporting…' : 'Export'} title="Export"
              icon={<ArrowDownToLine aria-hidden="true" />} iconPosition="start"
              disabled={loading || exporting || !total} onClick={exportRows}
            >
              <span className={s.exportLabel}>{exporting ? 'Exporting…' : 'Export'}</span>
            </GlassButton>
            <div className={s.queryField}>
              <label htmlFor="crm-list-search">Search applications</label>
              <GlassInput size="lg" start={<Search aria-hidden="true" />}
                id="crm-list-search" clearLabel="Clear search"
                value={search} maxLength={100} placeholder="Search name, ID, or service…"
                onValueChange={value => { setSearch(value); setPage(1); }} />
            </div>
            <GlassSelect label="Office" value={office} className={s.officeField}
                options={officeOptions} onValueChange={changeOffice} />
            <GlassSelect label="Sort applications" value={sort} className={s.sortField}
                options={sortOptions} onValueChange={changeSort} />
          </div>}
          {loading ? <RecordsSkeleton label={'Loading ' + names[view].toLowerCase()} /> : error ? <div className={s.empty} role="alert"><p>{error}</p><button className={s.secondaryButton} onClick={refresh}>Try again</button></div> : <>
            {isList && rows.length > 0 && <><div className={s.tableWrap} role="region" aria-label="Application records" tabIndex={0}><table className={s.table}><thead><tr><th scope="col"><span aria-hidden="true">#</span><span className={s.srOnly}>Row number</span></th><th scope="col">UPDATED AT</th><th>EVALUEE NAME</th><th>EDUCATION</th><th>SERVICE</th><th>PAYMENT</th><th>STATUS</th></tr></thead><tbody>{rows.map((row, index) => <tr key={row.kind + row.id} className={s.clickableRow} tabIndex={0} aria-label={'View '+row.name} aria-haspopup="dialog" onClick={e=>{if(!(e.target as Element).closest('button,a,input,select,textarea'))open(row);}} onKeyDown={e=>{if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open(row);}}}><td className={s.rowNumber}>{(visiblePage - 1) * pageSize + index + 1}</td><td className={s.updated}><time dateTime={row.updated_at}>{date(row.updated_at)}</time></td><td><button className={s.clientCell} onClick={() => open(row)}><OfficeBadge office={row.office} /><span><strong>{row.name}</strong><small title={row.id}>{row.id}</small></span></button></td><td><DetailTrigger row={row} section="education" onOpen={() => open(row, 'education')} /></td><td><DetailTrigger row={row} section="service" onOpen={() => open(row, 'service')} /></td><td><PaymentTrigger row={row} liveData={snapshot?.liveData} onOpen={() => open(row, 'payment')} /></td><td><Badge tone={row.status === 'completed' ? 'green' : row.status === 'processing' ? 'blue' : 'neutral'}><span className={s.statusDot} />{label(row.status)}</Badge><CompletionProgress value={row.completion}/>{!snapshot?.liveData && <small className={s.cellHint}>{documentHint(row)}</small>}</td></tr>)}</tbody></table></div>
              <div className={s.mobileCards}>
                {rows.map(row => (
                  <article key={row.kind + row.id} className={s.recordSummary}
                    onClick={event => { if (!(event.target as Element).closest('button,a')) open(row); }}>
                    <header className={s.recordHeader}>
                      <button type="button" className={s.recordName} aria-label={'View ' + row.name}
                        aria-haspopup="dialog" onClick={() => open(row)}>{row.name}</button>
                      <Badge tone={row.status === 'completed' ? 'green' : row.status === 'processing' ? 'blue' : 'neutral'}>{label(row.status)}</Badge>
                      <div className={s.recordId}>
                        {row.office && officeCodes[row.office] ? <OfficeBadge office={row.office} /> : <span>{row.office || 'Unassigned'}</span>}
                        <span>{row.id}</span>
                      </div>
                      <time dateTime={row.updated_at} title={date(row.updated_at)}>Updated {mobileUpdatedDate(row.updated_at)}</time>
                    </header>
                    <dl className={s.recordDetails}>
                      <dt>Service</dt><dd><DetailTrigger compact row={row} section="service" onOpen={() => open(row, 'service')} /></dd>
                      <dt>Education</dt><dd><DetailTrigger compact row={row} section="education" onOpen={() => open(row, 'education')} /></dd>
                    </dl>
                    <footer className={s.recordFooter}>
                      <PaymentTrigger compact row={row} liveData={snapshot?.liveData} onOpen={() => open(row, 'payment')} />
                      {!snapshot?.liveData && <small>{row.historical ? 'Read only' : documentHint(row)}</small>}
                    </footer>
                    <CompletionProgress value={row.completion} />
                  </article>
                ))}
              </div></>}
            {view === 'payments' && <div className={s.alternateList}>{rows.map(row => <button key={row.kind + row.id} className={s.paymentRow} onClick={() => open(row, 'payment')}><span className={s.fileIcon}><CreditCard size={20} /></span><span className={s.paymentClient}><strong>{row.name}</strong><small>{row.service} · {row.office || 'Unassigned'}</small></span><Badge tone={row.payment_status === 'paid' ? 'green' : 'amber'}>{label(row.payment_status)}</Badge><strong className={s.paymentAmount}>{(snapshot?.liveData || row.historical) && row.amount === null ? 'Not recorded' : money(row.amount)}</strong></button>)}</div>}
            {view === 'documents' && <div className={s.alternateList}>{rows.map(row => <div className={s.documentGroup} key={row.kind + row.id}><div className={s.documentHeading}><button onClick={() => open(row, 'documents')}>{row.name}</button><span>{row.service} · {row.office || 'Unassigned'}</span></div><div className={s.documentItems}>{row.files.map(file => <button className={s.documentItem} key={file.id} onClick={() => open(row, 'documents')}><FileText size={20} /><span>{file.name}</span><Badge tone="blue">{file.kind === 'report' ? 'Report' : 'Document'}</Badge></button>)}</div></div>)}</div>}
            {!rows.length && snapshot?.liveData && view==='documents' ? <div className={s.empty}><FolderOpen size={30}/><h3>Documents remain in the previous workspace</h3><p>Existing files have not been indexed here. No files were moved or deleted.</p></div> : !rows.length && <div className={s.empty}><Search size={30} /><h3>No {view === 'documents' ? 'documents' : 'applications'} found</h3><p>Try a different name, office, or status.</p><button className={s.secondaryButton} onClick={() => { setSearch(''); setOffice('all'); setFilter('all'); setPage(1); }}>Clear filters</button></div>}
            <div className={s.pagination}><span>Showing <strong>{total ? (visiblePage - 1) * pageSize + 1 : 0}–{Math.min(visiblePage * pageSize, total)}</strong> of <strong>{total}</strong> applications</span><div><button aria-label="Previous page" disabled={visiblePage === 1} onClick={() => setPage(visiblePage - 1)}><ChevronLeft size={16} /></button>{pageNumbers.map(n => <button key={n} className={visiblePage === n ? s.pageActive : ''} aria-label={'Page ' + n} aria-current={visiblePage === n ? 'page' : undefined} onClick={() => setPage(n)}>{n}</button>)}<button aria-label="Next page" disabled={visiblePage === pages} onClick={() => setPage(visiblePage + 1)}><ChevronRight size={16} /></button></div></div>
          </>}
        </section><footer className={s.pageFooter}><span>AET Workspace <span> / </span> Client services</span><span>{snapshot?.liveData ? 'Read-only historical records' : snapshot?.cloudPreview ? 'Isolated test applications' : 'Assigned offices only'}</span></footer>
      </main>
      {isList && (
        <div className={s.dockViewport}>
          <div className={s.dock} data-crm-glass-ui="" data-search-open={searchOpen} role="group" aria-label="Application list tools"
            onKeyDown={event => {
              if (searchOpen && event.key === 'Escape' && !event.nativeEvent.isComposing) {
                event.preventDefault();
                closeSearch();
              }
            }}>
            <GlassTabs<WorkspaceFilter>
              aria-label="Application filter" size="md" className={s.dockTabs + ' ' + s.crmTabTrack}
              highlightClassName={s.crmTabLens}
              value={filter} onValueChange={value => { setFilter(value); setPage(1); }}
              options={statusFilters.map(({ value, label, icon: Icon }) => ({
                value, label, icon: <Icon className={s.dockTabIcon} aria-hidden="true" />,
              }))}
            />
            <div className={s.dockField} id="crm-dock-search" inert={!searchOpen}>
              <GlassInput ref={searchInput} size="lg" embedded aria-label="Search applications" clearLabel="Clear search"
                maxLength={100} placeholder="Search name, ID, or service…" value={search}
                onValueChange={value => { setSearch(value); setPage(1); }} />
            </div>
            <GlassButton ref={searchButton} size="lg" className={s.dockSearchButton}
              aria-label={searchOpen ? 'Close search' : 'Search applications'} aria-expanded={searchOpen}
              aria-controls="crm-dock-search"
              title={searchOpen ? 'Close search' : 'Search applications'}
              icon={searchOpen ? <ChevronDown aria-hidden="true" /> : <Search aria-hidden="true" />}
              onClick={() => searchOpen ? closeSearch() : setSearchOpen(true)} />
          </div>
        </div>
      )}
    </div>
    {selected?.historical ? (historicalSelection &&
      <LiveCaseDrawer key={selected.kind+selected.id} target={selected} initial={historicalSelection} initialTab={detailTab} onClose={()=>setSelected(null)}/>) : selected && preview && snapshot && selected.kind==='formal' && (snapshot.rows.find(row=>row.id===selected.id)?.intakeVersion===2 || !snapshot.rows.some(row=>row.id===selected.id)) ? <IntakeDrawer key={selected.id} id={selected.id} initial={snapshot.rows.find(row=>row.id===selected.id)} initialTab={detailTab} onClose={()=>setSelected(null)} onSaved={refresh}/> : selected && snapshot?.liveData ? <LiveCaseDrawer key={selected.kind+selected.id} target={selected} initialTab={detailTab} onClose={()=>setSelected(null)}/> : selected && snapshot && <CaseDrawer key={selected.kind + selected.id} target={selected} initial={snapshot?.rows.find(row => row.kind === selected.kind && row.id === selected.id)} initialTab={detailTab} cloudPreview={snapshot?.cloudPreview ?? true} onClose={() => setSelected(null)} onSaved={refresh} />}
    <WorkspaceDialog open={!!modal} onClose={() => setModal(null)} title={modal === 'payment' ? 'Payment request' : 'Import orders'}>
      {modal === 'import' && <><h2>Import Orders</h2><p className={s.modalIntro}>Bulk import is not connected here. Continue importing orders in the previous workspace.</p><a className={s.primaryButton} href="/application">New application<ArrowRight size={16} /></a></>}
      {modal === 'payment' && <><h2>Payment Request</h2><p className={s.modalIntro}>Open an application’s Payment section to review its recorded amount and payment history. Create new payment links in the previous workspace.</p><button className={s.primaryButton} onClick={() => { setModal(null); changeView('payments'); }}>Choose an application<ArrowRight size={16} /></button></>}
    </WorkspaceDialog>
    {toast && <div className={s.toast} role="status">{toast}<button className={s.iconButton} aria-label="Dismiss notification" onClick={() => setToast('')}><X size={15} /></button></div>}
  </div>;
}
