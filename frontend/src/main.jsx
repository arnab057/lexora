import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowDownToLine, ArrowLeft, ArrowRight, AudioLines, Bell, BriefcaseBusiness, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Clock3, FileAudio, FileCheck2, FileText, Folder, Gavel, Headphones, LayoutDashboard, ListChecks, LoaderCircle, LockKeyhole, Menu, Mic, MoreHorizontal, Plus, Search, Settings, ShieldCheck, Sparkles, Trash2, Upload, Users, WandSparkles, X } from 'lucide-react';
import './style.css';

const API = 'http://localhost:8000/api';

const demoCases = [
  {
    id: 'demo-1',
    client_name: 'Aarav Mehta',
    matter: 'Property dispute',
    created_at: '2026-11-27T10:30:00Z',
    status: 'Ready for review',
    summary: 'Boundary and access dispute concerning a residential plot. Client has a registered sale deed and recent survey documents.',
    transcript: 'Client describes a property boundary and access dispute. A registered sale deed and recent survey documents are available.',
    facts: [
      { label: 'Property', value: 'Residential plot; exact survey number to confirm', source: 'Client statement', confidence: 'Medium' },
      { label: 'Documents', value: 'Registered sale deed and survey documents', source: 'Client statement', confidence: 'High' }
    ],
    people: [
      { name: 'Aarav Mehta', role: 'Client', notes: 'Property owner' },
      { name: 'Adjacent landowner', role: 'Other party', notes: 'Name not provided' }
    ],
    timeline: [
      { date: '2024', event: 'Sale deed registered', source: 'Client statement' },
      { date: 'November 2026', event: 'Dispute reported', source: 'Client statement' }
    ],
    missing_information: [
      'Obtain survey number and full property schedule',
      'Confirm location and jurisdiction',
      'Obtain copies of sale deed and survey records'
    ],
    follow_up_tasks: [
      { task: 'Review sale deed and property schedule', priority: 'High', due: 'Before next meeting', done: false },
      { task: 'Obtain latest survey sketch', priority: 'Medium', due: 'This week', done: false }
    ],
    document_checklist: [
      { document: 'Registered sale deed', status: 'Client says available — obtain copy', required: true },
      { document: 'Survey sketch / measurement records', status: 'Client says available — obtain copy', required: true },
      { document: 'Property tax receipts', status: 'Not confirmed', required: false }
    ],
    lawyer_notes: ''
  },
  {
    id: 'demo-2',
    client_name: 'Nisha Kapoor',
    matter: 'Employment matter',
    created_at: '2026-11-25T08:15:00Z',
    status: 'Approved',
    summary: 'Initial consultation regarding delayed salary and separation terms. Employment documents and communications need review.',
    transcript: 'Client reports delayed salary and concerns about separation terms.',
    facts: [
      { label: 'Issue', value: 'Delayed salary and separation terms', source: 'Client statement', confidence: 'Medium' }
    ],
    people: [
      { name: 'Nisha Kapoor', role: 'Client', notes: 'Employee' }
    ],
    timeline: [
      { date: 'October 2026', event: 'Salary reportedly delayed', source: 'Client statement' }
    ],
    missing_information: [
      'Confirm employer entity and employment dates',
      'Obtain employment contract and payslips'
    ],
    follow_up_tasks: [
      { task: 'Collect employment contract and payslips', priority: 'High', due: 'This week', done: true }
    ],
    document_checklist: [
      { document: 'Employment contract', status: 'Requested', required: true },
      { document: 'Payslips and bank statements', status: 'Requested', required: true }
    ],
    lawyer_notes: 'Follow-up scheduled.'
  }
];

const fmtDate = (s) =>
  s
    ? new Date(s).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '—';

async function api(path, options = {}) {
  const r = await fetch(API + path, options);
  if (!r.ok) {
    const d = await r.json().catch(() => ({}));
    throw new Error(d.detail || 'Something went wrong');
  }
  return r.json();
}

function App() {
  const [page, setPage] = useState('Overview');
  const [clients, setClients] = useState([]);
  const [clientForm, setClientForm] = useState(false);
  const [clientName, setClientName] = useState('');

  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [recording, setRecording] = useState(false);
  const [tab, setTab] = useState('Summary');
  const [mobileNav, setMobileNav] = useState(false);
  const [mode, setMode] = useState('demo');

  const mediaRef = useRef(null);
  const chunks = useRef([]);
  const fileRef = useRef(null);

  const show = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  useEffect(() => {
    api('/clients')
      .then((data) => setClients(Array.isArray(data) ? data : []))
      .catch((error) => {
        console.error('Failed to load clients:', error);
      });
  }, []);

  const createClient = async (e) => {
    e.preventDefault();

    if (!clientName.trim()) {
      show('Please enter the client name.');
      return;
    }

    try {
      const created = await api('/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: clientName.trim()
        })
      });

      setClients((prev) => [created, ...prev]);
      setClientName('');
      setClientForm(false);
      show('Client added successfully.');
    } catch (error) {
      show(error.message);
    }
  };

  const refresh = async () => {
    try {
      const [list, h] = await Promise.all([
        api('/consultations'),
        api('/health')
      ]);
      setItems(list);
      setMode(h.mode);
    } catch {
      setMode('offline');
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const allItems = [
    ...items,
    ...demoCases.filter((d) => !items.some((x) => x.id === d.id))
  ];

  const openItem = (item) => {
    if (!item) return;
    setSelected(item);
    setPage('Workspace');
    setTab('Summary');
    setMobileNav(false);
  };

  const upload = async (file) => {
    if (!file) return;

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('client_name', 'New client');
      fd.append('matter', 'New consultation');

      const created = await api('/consultations/upload', {
        method: 'POST',
        body: fd
      });

      show('Audio uploaded. Starting analysis…');

      const processed = await api(`/consultations/${created.id}/process`, {
        method: 'POST'
      });

      await refresh();
      openItem(processed);
    } catch (e) {
      show(e.message + ' — check that the API is running.');
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mediaRef.current = mr;
      chunks.current = [];

      mr.ondataavailable = (e) => {
        if (e.data.size) chunks.current.push(e.data);
      };

      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, {
          type: mr.mimeType || 'audio/webm'
        });
        const file = new File(
          [blob],
          `consultation-${Date.now()}.webm`,
          { type: blob.type }
        );
        upload(file);
      };

      mr.start();
      setRecording(true);
    } catch {
      show('Microphone permission is required to record. You can upload a recording instead.');
    }
  };

  const stopRecording = () => {
    mediaRef.current?.stop();
    setRecording(false);
  };

  const saveItem = async (patch) => {
    if (!selected) return;

    const updated = { ...selected, ...patch };
    setSelected(updated);

    if (!selected.id.startsWith('demo-')) {
      try {
        const saved = await api(`/consultations/${selected.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch)
        });
        setSelected(saved);
        await refresh();
        show('Changes saved.');
      } catch (e) {
        show(e.message);
      }
    } else {
      show('Demo case is read-only in the prototype. Upload a consultation to save edits.');
    }
  };

  const filtered = allItems.filter((x) =>
    `${x.client_name} ${x.matter}`.toLowerCase().includes(query.toLowerCase())
  );

  const nav = [
    ['Overview', LayoutDashboard],
    ['Clients', Users],
    ['Consultations', Headphones],
    ['Case history', Folder]
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'show' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><AudioLines size={21} /></div>
          <span>lexora</span>
          <span className="brand-beta">BETA</span>
        </div>

        <div className="workspace-switch">
          <div className="avatar lawyer">RS</div>
          <div>
            <b>Rao & Shah Legal</b>
            <small>Law firm workspace</small>
          </div>
          <ChevronDown size={15} />
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav>
          {nav.map(([n, I]) => (
            <button
              key={n}
              className={`nav-item ${page === n ? 'active' : ''}`}
              onClick={() => {
                setPage(n);
                setSelected(null);
                setMobileNav(false);
              }}
            >
              <I size={18} />
              {n}
              {n === 'Consultations' && (
                <span className="nav-count">{allItems.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="nav-label tools-label">TOOLS</div>
        <button className="nav-item" onClick={() => show('Document templates are coming soon.')}>
          <FileText size={18} />Document library
        </button>
        <button className="nav-item" onClick={() => show('Settings are coming soon.')}>
          <Settings size={18} />Settings
        </button>

        <div className="sidebar-bottom">
          <div className="privacy-card">
            <div className="privacy-icon"><ShieldCheck size={17} /></div>
            <b>Privacy-first workspace</b>
            <p>Consultation data stays in your local environment in this MVP.</p>
            <span><LockKeyhole size={12} /> Local storage mode</span>
          </div>
          <div className="profile">
            <div className="avatar">RS</div>
            <div><b>Riya Shah</b><small>Advocate</small></div>
            <MoreHorizontal size={18} />
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button
            className="mobile-menu icon-btn"
            onClick={() => setMobileNav(!mobileNav)}
          >
            <Menu size={20} />
          </button>
          <div className="crumb">
            Workspace <ChevronRight size={14} />{' '}
            <b>{page === 'Workspace' ? 'Consultation workspace' : page}</b>
          </div>
          <div className="top-actions">
            <span className={`mode-pill ${mode}`}>
              <span />
              {mode === 'ai'
                ? 'Local AI ready'
                : mode === 'setup'
                  ? 'Local AI setup'
                  : 'API offline'}
            </span>
            <button className="icon-btn" onClick={() => show('You’re all caught up.')}>
              <Bell size={18} />
            </button>
            <div className="top-avatar">RS</div>
          </div>
        </header>

        {page === 'Workspace' && selected ? (
          <Workspace
            item={selected}
            tab={tab}
            setTab={setTab}
            saveItem={saveItem}
            show={show}
            onBack={() => {
              setPage('Case history');
              setSelected(null);
            }}
          />
        ) : page === 'Clients' ? (
          <ClientsPage
            clients={clients}
            clientForm={clientForm}
            setClientForm={setClientForm}
            clientName={clientName}
            setClientName={setClientName}
            createClient={createClient}
          />
        ) : page === 'Case history' || page === 'Consultations' ? (
          <section className="page-content">
            <div className="page-heading">
              <div>
                <div className="eyebrow">YOUR MATTERS</div>
                <h1>{page}</h1>
                <p>All client consultations and their review status in one place.</p>
              </div>
              <button className="primary-btn" onClick={() => fileRef.current?.click()}>
                <Plus size={17} /> New consultation
              </button>
            </div>

            <div className="filter-row">
              <div className="search-box">
                <Search size={17} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search clients or matters…"
                />
              </div>
              <button className="filter-btn">
                <CalendarDays size={16} /> All dates <ChevronDown size={14} />
              </button>
            </div>

            <div className="case-table">
              <div className="table-head">
                <span>CLIENT / MATTER</span>
                <span>CREATED</span>
                <span>STATUS</span>
                <span />
              </div>
              {filtered.map((x) => (
                <button className="case-row" key={x.id} onClick={() => openItem(x)}>
                  <div className="client-cell">
                    <div className="client-avatar">
                      {(x.client_name || 'N').split(' ').map((a) => a[0]).slice(0, 2).join('')}
                    </div>
                    <div><b>{x.client_name}</b><small>{x.matter}</small></div>
                  </div>
                  <span className="date-cell">{fmtDate(x.created_at)}</span>
                  <span><Status status={x.status} /></span>
                  <ChevronRight size={17} className="row-arrow" />
                </button>
              ))}
              {!filtered.length && (
                <div className="empty">No consultations match your search.</div>
              )}
            </div>
          </section>
        ) : (
          <Overview
            items={allItems}
            openItem={openItem}
            onUpload={() => fileRef.current?.click()}
            loading={loading}
          />
        )}
      </main>

      <input
        ref={fileRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.webm,.ogg"
        hidden
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {notice && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {notice}
          <button onClick={() => setNotice('')}><X size={15} /></button>
        </div>
      )}

      {loading && (
        <div className="processing-overlay">
          <div className="processing-card">
            <div className="processing-icon"><WandSparkles size={24} /></div>
            <h3>Preparing your consultation</h3>
            <p>Transcribing audio and organizing key details…</p>
            <div className="progress"><span /></div>
            <small>This may take a moment. Keep this tab open.</small>
          </div>
        </div>
      )}

      {recording && (
        <div className="recording-bar">
          <span className="live-dot" />
          Recording consultation
          <span className="wave"><i /><i /><i /><i /><i /><i /><i /></span>
          <button onClick={stopRecording}>Stop & process</button>
        </div>
      )}
    </div>
  );
}

function ClientsPage({
  clients,
  clientForm,
  setClientForm,
  clientName,
  setClientName,
  createClient
}) {
  return (
    <section className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">CLIENT DIRECTORY</div>
          <h1>Clients</h1>
          <p>Manage your client directory and keep client records organized.</p>
        </div>
        <button
          className="primary-btn"
          onClick={() => setClientForm((value) => !value)}
        >
          <Plus size={17} />
          {clientForm ? 'Cancel' : 'Add client'}
        </button>
      </div>

      {clientForm && (
        <form
          className="panel"
          onSubmit={createClient}
          style={{ padding: 24, marginBottom: 20 }}
        >
          <h2>New client</h2>
          <label htmlFor="client-full-name">Full name</label>
          <input
            id="client-full-name"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Enter client's full name"
            required
            minLength={2}
            maxLength={160}
          />
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button className="primary-btn" type="submit">
              <Check size={16} /> Save client
            </button>
            <button
              className="outline-btn"
              type="button"
              onClick={() => {
                setClientForm(false);
                setClientName('');
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="case-table">
        <div className="table-head">
          <span>CLIENT</span>
          <span>PHONE</span>
          <span>EMAIL</span>
          <span />
        </div>

        {clients.map((client) => (
          <div className="case-row" key={client.id}>
            <div className="client-cell">
              <div className="client-avatar">
                {(client.full_name || '?')
                  .split(' ')
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join('')}
              </div>
              <div>
                <b>{client.full_name}</b>
                <small>{client.address || 'No address added'}</small>
              </div>
            </div>
            <span className="date-cell">{client.phone || '—'}</span>
            <span className="date-cell">{client.email || '—'}</span>
            <span />
          </div>
        ))}

        {!clients.length && (
          <div className="empty">
            No clients yet. Select “Add client” to create your first client.
          </div>
        )}
      </div>
    </section>
  );
}

function Status({ status }) {
  return (
    <span
      className={`status ${
        status === 'Approved'
          ? 'approved'
          : status === 'Ready for review'
            ? 'review'
            : 'draft'
      }`}
    >
      <i />
      {status || 'Draft'}
    </span>
  );
}

function Overview({ items, openItem, onUpload, loading }) {
  return (
    <section className="page-content overview">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">SATURDAY, 28 NOVEMBER 2026</div>
          <h1>Good morning, Riya <span>✦</span></h1>
          <p>Here’s what’s happening across your legal workspace.</p>
        </div>
        <button className="primary-btn" onClick={onUpload} disabled={loading}>
          <Plus size={17} /> New consultation
        </button>
      </div>

      <div className="stat-grid">
        <Stat
          icon={Headphones}
          label="Total consultations"
          value={String(items.length).padStart(2, '0')}
          sub="Across your workspace"
        />
        <Stat
          icon={Clock3}
          label="Awaiting review"
          value={String(items.filter((x) => x.status !== 'Approved').length).padStart(2, '0')}
          sub="AI drafts need your review"
        />
        <Stat
          icon={CheckCircle2}
          label="Reviewed cases"
          value={String(items.filter((x) => x.status === 'Approved').length).padStart(2, '0')}
          sub="Approved by your team"
        />
        <Stat
          icon={ListChecks}
          label="Open follow-ups"
          value={String(items.reduce((n, x) => n + (x.follow_up_tasks || []).filter((t) => !t.done).length, 0)).padStart(2, '0')}
          sub="Tasks across matters"
        />
      </div>

      <div className="content-grid">
        <div className="panel recent-panel">
          <div className="panel-head">
            <div>
              <h2>Recent consultations</h2>
              <p>Your latest client conversations</p>
            </div>
            <button className="text-btn" onClick={() => openItem(items[0])}>
              View all <ArrowRight size={15} />
            </button>
          </div>

          <div className="recent-list">
            {items.slice(0, 4).map((x) => (
              <button className="recent-row" key={x.id} onClick={() => openItem(x)}>
                <div className="client-avatar">
                  {(x.client_name || 'N').split(' ').map((a) => a[0]).slice(0, 2).join('')}
                </div>
                <div className="recent-info">
                  <b>{x.client_name}</b>
                  <small>{x.matter}</small>
                </div>
                <div className="recent-meta">
                  <Status status={x.status} />
                  <small>{fmtDate(x.created_at)}</small>
                </div>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
          {!items.length && <div className="empty">Your consultations will appear here.</div>}
        </div>

        <div className="panel capture-panel">
          <div className="capture-icon"><Mic size={22} /></div>
          <h2>Start a consultation</h2>
          <p>Capture a client conversation or upload an existing recording to create a structured case file.</p>
          <button className="primary-btn full" onClick={onUpload}>
            <Upload size={17} /> Upload audio
          </button>
          <div className="capture-note">
            <ShieldCheck size={15} /> Your audio is stored locally in this MVP
          </div>
          <div className="supported">MP3 · WAV · M4A · WEBM</div>
        </div>
      </div>

      <div className="bottom-note">
        <Sparkles size={15} />
        <span>
          <b>Lexora AI is your drafting assistant.</b> All extracted details are suggestions and must be verified by a qualified lawyer.
        </span>
      </div>
    </section>
  );
}

function Stat({ icon: Icon, label, value, sub }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className="stat-icon"><Icon size={17} /></div>
      </div>
      <strong>{value}</strong>
      <small>{sub}</small>
    </div>
  );
}

function Workspace({ item, tab, setTab, saveItem, show, onBack }) {
  const [summary, setSummary] = useState(item.summary || '');
  const [notes, setNotes] = useState(item.lawyer_notes || '');
  const [facts, setFacts] = useState(item.facts || []);
  const [tasks, setTasks] = useState(item.follow_up_tasks || []);
  const [docs, setDocs] = useState(item.document_checklist || []);
  const [transcript, setTranscript] = useState(item.transcript || '');

  useEffect(() => {
    setSummary(item.summary || '');
    setNotes(item.lawyer_notes || '');
    setFacts(item.facts || []);
    setTasks(item.follow_up_tasks || []);
    setDocs(item.document_checklist || []);
    setTranscript(item.transcript || '');
  }, [item.id]);

  const tabs = ['Summary', 'Key facts', 'Timeline', 'Follow-ups', 'Documents', 'Transcript'];
  const updateFact = (i, v) =>
    setFacts((a) => a.map((x, j) => (j === i ? { ...x, value: v } : x)));

  return (
    <section className="workspace-page">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={16} /> Back to case history
      </button>

      <div className="workspace-title">
        <div>
          <div className="eyebrow">CONSULTATION WORKSPACE</div>
          <h1>{item.client_name}</h1>
          <p>{item.matter} <span>·</span> Created {fmtDate(item.created_at)}</p>
        </div>
        <div className="workspace-actions">
          <Status status={item.status} />
          <button
            className="outline-btn"
            onClick={() => saveItem({
              summary,
              facts,
              follow_up_tasks: tasks,
              document_checklist: docs,
              lawyer_notes: notes,
              transcript
            })}
          >
            <Check size={16} /> Save changes
          </button>
          <button
            className="primary-btn"
            onClick={() => saveItem({
              summary,
              facts,
              follow_up_tasks: tasks,
              document_checklist: docs,
              lawyer_notes: notes,
              transcript,
              status: 'Approved'
            })}
          >
            <ShieldCheck size={16} /> Approve review
          </button>
        </div>
      </div>

      <div className="review-banner">
        <div className="review-banner-icon"><Sparkles size={17} /></div>
        <div>
          <b>AI-generated working draft</b>
          <p>Review every detail against the original conversation and source documents before relying on it.</p>
        </div>
        <span>Lawyer verification required</span>
      </div>

      <div className="workspace-tabs">
        {tabs.map((t) => (
          <button
            key={t}
            className={tab === t ? 'selected' : ''}
            onClick={() => setTab(t)}
          >
            {t}
            {t === 'Follow-ups' && <i>{tasks.filter((x) => !x.done).length}</i>}
          </button>
        ))}
      </div>

      <div className="workspace-content">
        <div className="workspace-main">
          {tab === 'Summary' && (
            <>
              <SectionTitle title="Consultation summary" desc="A neutral overview of the client's account." />
              <textarea
                className="summary-edit"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Summary will appear here…"
              />
              <SectionTitle title="People involved" desc="Individuals and organizations identified in the conversation." />
              {(item.people || []).map((p, i) => (
                <div className="person-row" key={i}>
                  <div className="person-avatar"><Users size={17} /></div>
                  <div><b>{p.name}</b><small>{p.role}</small><p>{p.notes}</p></div>
                </div>
              ))}
              <SectionTitle title="Lawyer's notes" desc="Private working notes for this matter." />
              <textarea
                className="notes-edit"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add your observations, questions or next steps…"
              />
            </>
          )}

          {tab === 'Key facts' && (
            <>
              <SectionTitle title="Extracted key facts" desc="Edit extracted details and verify their source." />
              {facts.map((f, i) => (
                <div className="fact-card" key={i}>
                  <div className="fact-label">{f.label}<span>{f.confidence || 'To verify'} confidence</span></div>
                  <input value={f.value} onChange={(e) => updateFact(i, e.target.value)} />
                  <small>Source: {f.source || 'Not specified'}</small>
                </div>
              ))}
            </>
          )}

          {tab === 'Timeline' && (
            <>
              <SectionTitle title="Case chronology" desc="Events extracted from the client's account. Dates may need verification." />
              <div className="timeline">
                {(item.timeline || []).map((t, i) => (
                  <div className="timeline-item" key={i}>
                    <div className="timeline-marker" />
                    <div><b>{t.event}</b><strong>{t.date}</strong><small>{t.source}</small></div>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'Follow-ups' && (
            <>
              <SectionTitle title="Follow-up tasks" desc="Track information to collect and actions to complete." />
              {tasks.map((t, i) => (
                <div className={`task-row ${t.done ? 'task-done' : ''}`} key={i}>
                  <input
                    type="checkbox"
                    checked={!!t.done}
                    onChange={(e) => setTasks((a) => a.map((x, j) => j === i ? { ...x, done: e.target.checked } : x))}
                  />
                  <div><b>{t.task}</b><small>{t.due || 'No due date'}</small></div>
                  <span className={`priority ${String(t.priority).toLowerCase()}`}>{t.priority}</span>
                </div>
              ))}
              <button
                className="add-row"
                onClick={() => setTasks((a) => [...a, { task: 'New follow-up task', priority: 'Medium', due: 'To be scheduled', done: false }])}
              >
                <Plus size={16} /> Add task
              </button>
              <SectionTitle title="Missing information" desc="Questions to clarify with the client." />
              {(item.missing_information || []).map((q, i) => (
                <div className="missing-row" key={i}><CircleHelp size={16} />{q}</div>
              ))}
            </>
          )}

          {tab === 'Documents' && (
            <>
              <SectionTitle title="Document checklist" desc="Documents mentioned or potentially needed for lawyer review." />
              {docs.map((d, i) => (
                <div className="doc-row" key={i}>
                  <div className="doc-icon"><FileText size={18} /></div>
                  <div><b>{d.document}</b><small>{d.status}</small></div>
                  <span className={d.required ? 'required-tag' : 'optional-tag'}>{d.required ? 'Required' : 'Optional'}</span>
                  <button
                    className="icon-btn"
                    onClick={() => setDocs((a) => a.map((x, j) => j === i ? { ...x, status: x.status.includes('Received') ? 'Requested' : 'Received — verify copy' } : x))}
                  >
                    <Check size={16} />
                  </button>
                </div>
              ))}
              <button
                className="add-row"
                onClick={() => setDocs((a) => [...a, { document: 'New document', status: 'Not requested', required: false }])}
              >
                <Plus size={16} /> Add document
              </button>
            </>
          )}

          {tab === 'Transcript' && (
            <>
              <SectionTitle title="Conversation transcript" desc="Original transcription. Correct errors before approving the consultation." />
              <textarea
                className="transcript-edit"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
              />
              <div className="transcript-foot">
                <FileAudio size={15} /> Transcript generated from consultation audio
                <span>Editable draft</span>
              </div>
            </>
          )}
        </div>

        <aside className="workspace-side">
          <div className="side-card">
            <div className="side-card-head"><h3>Review checklist</h3><ListChecks size={17} /></div>
            {[
              ['Summary reviewed', !!summary],
              ['Facts verified', false],
              ['Timeline checked', false],
              ['Tasks assigned', tasks.length > 0],
              ['Documents requested', docs.length > 0]
            ].map(([t, v]) => (
              <div className="review-check" key={t}>
                <span className={v ? 'checked' : ''}>{v && <Check size={11} />}</span>
                {t}
              </div>
            ))}
            <div className="side-divider" />
            <p className="side-hint">This checklist is a reminder only. Approval remains the lawyer's responsibility.</p>
          </div>

          <div className="side-card">
            <h3>Consultation details</h3>
            <div className="detail-line"><span>Client</span><b>{item.client_name}</b></div>
            <div className="detail-line"><span>Matter</span><b>{item.matter}</b></div>
            <div className="detail-line"><span>Created</span><b>{fmtDate(item.created_at)}</b></div>
            <div className="detail-line"><span>Status</span><Status status={item.status} /></div>
          </div>

          <div className="side-security">
            <LockKeyhole size={16} />
            <div><b>Confidential workspace</b><small>Handle client data in accordance with your firm's policies.</small></div>
          </div>
        </aside>
      </div>
    </section>
  );
}

function SectionTitle({ title, desc }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      <p>{desc}</p>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
