import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowDownToLine, ArrowLeft, ArrowRight, AudioLines, Bell, BriefcaseBusiness, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Clock3, FileAudio, FileCheck2, FileText, Folder, Gavel, Headphones, LayoutDashboard, ListChecks, LoaderCircle, LockKeyhole, Menu, Mic, MoreHorizontal, Plus, Search, Settings, ShieldCheck, Sparkles, Square, Trash2, Upload, Users, WandSparkles, X } from 'lucide-react';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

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
    legal_clues: [
      {
        area_of_law: 'Property & Possession',
        relevant_provisions: 'Specific Relief Act, 1963 (Sec. 5, 6, 38); Transfer of Property Act, 1882',
        clue: 'Verify whether the client seeks recovery of possession or perpetual injunction against boundary encroachment, and check possession continuity.',
        verification_note: 'Confirm survey measurements and registered sale deed schedule against municipal/revenue records.'
      },
      {
        area_of_law: 'Limitation & Jurisdiction',
        relevant_provisions: 'Limitation Act, 1963 (Art. 64–65); CPC (Sec. 16)',
        clue: 'Check date of alleged encroachment or dispossession to confirm suit limitation and pecuniary/territorial jurisdiction of the civil court.',
        verification_note: 'Verify exact date of dispossession/obstruction and valuation of the suit property.'
      }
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
    legal_clues: [
      {
        area_of_law: 'Labour & Employment',
        relevant_provisions: 'Payment of Wages Act, 1936 / Code on Wages, 2019; Indian Contract Act, 1872 (Sec. 73)',
        clue: 'Check whether the client qualifies as a "workman" under industrial law or is governed strictly by the employment contract for civil recovery.',
        verification_note: 'Review designation, salary threshold, and notice/termination clauses in the signed contract.'
      }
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

const appendSpeech = (prev, spoken) => {
  const clean = (spoken || '').trim();
  if (!clean) return prev;
  return prev ? `${prev.trimEnd()} ${clean}` : clean;
};

function VoiceInputButton({ onTranscript, onError, label = 'Voice input' }) {
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const recRef = useRef(null);
  const chunksRef = useRef([]);

  const toggle = async () => {
    if (busy) return;
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      recRef.current = mr;
      chunksRef.current = [];

      mr.ondataavailable = (e) => {
        if (e.data.size) chunksRef.current.push(e.data);
      };

      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' });
        if (!blob.size) return;
        setBusy(true);
        try {
          const fd = new FormData();
          fd.append('file', new File([blob], `dictation-${Date.now()}.webm`, { type: blob.type }));
          const res = await api('/transcribe', { method: 'POST', body: fd });
          if (res?.text) onTranscript(res.text);
        } catch (err) {
          onError?.(err.message || 'Voice transcription failed.');
        } finally {
          setBusy(false);
        }
      };

      mr.start();
      setListening(true);
    } catch {
      onError?.('Microphone permission is required for voice input.');
    }
  };

  return (
    <button
      type="button"
      className={`voice-btn ${listening ? 'listening' : ''} ${busy ? 'busy' : ''}`}
      onClick={toggle}
      disabled={busy}
      title={listening ? 'Stop voice input' : busy ? 'Transcribing…' : label}
      aria-label={listening ? 'Stop voice input' : label}
    >
      {busy ? <LoaderCircle size={15} className="spin" /> : listening ? <Square size={13} /> : <Mic size={15} />}
    </button>
  );
}

function App() {
  const [page, setPage] = useState('Overview');
  const [clients, setClients] = useState([]);
  const [clientForm, setClientForm] = useState(false);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');

  const [intakeOpen, setIntakeOpen] = useState(false);
  const [intakeClientId, setIntakeClientId] = useState('');
  const [intakeClientName, setIntakeClientName] = useState('');
  const [intakeMatter, setIntakeMatter] = useState('');
  const [intakeMatters, setIntakeMatters] = useState([]);
  const [intakeMatterId, setIntakeMatterId] = useState('');
  const intakeRef = useRef({ clientId: '', clientName: '', matterId: '', matter: '' });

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
          full_name: clientName.trim(),
          phone: clientPhone.trim(),
          email: clientEmail.trim(),
          address: clientAddress.trim()
        })
      });

      setClients((prev) => [created, ...prev]);
      setClientName('');
      setClientPhone('');
      setClientEmail('');
      setClientAddress('');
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

  const openIntake = () => {
    setIntakeOpen(true);
  };

  useEffect(() => {
    intakeRef.current = {
      clientId: intakeClientId,
      clientName: intakeClientName,
      matterId: intakeMatterId,
      matter: intakeMatter
    };
  }, [intakeClientId, intakeClientName, intakeMatterId, intakeMatter]);

  useEffect(() => {
    if (!intakeClientId) {
      setIntakeMatters([]);
      setIntakeMatterId('');
      return;
    }
    api(`/clients/${intakeClientId}/matters`)
      .then((rows) => setIntakeMatters(Array.isArray(rows) ? rows : []))
      .catch(() => setIntakeMatters([]));
  }, [intakeClientId]);

  const upload = async (file) => {
    if (!file) return;

    setIntakeOpen(false);
    setLoading(true);
    try {
      const meta = intakeRef.current;
      const fd = new FormData();
      fd.append('file', file);
      fd.append('client_name', (meta.clientName || '').trim() || 'New client');
      fd.append('matter', (meta.matter || '').trim() || 'General consultation');
      if (meta.clientId) fd.append('client_id', meta.clientId);
      if (meta.matterId) fd.append('matter_id', meta.matterId);

      const created = await api('/consultations/upload', {
        method: 'POST',
        body: fd
      });

      show('Audio uploaded. Starting analysis…');

      const processed = await api(`/consultations/${created.id}/process`, {
        method: 'POST'
      });

      setIntakeClientId('');
      setIntakeClientName('');
      setIntakeMatterId('');
      setIntakeMatter('');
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

  const deleteItem = async (id) => {
    if (!id) return;
    if (id.startsWith('demo-')) {
      show('Demo case cannot be deleted.');
      return;
    }
    if (!window.confirm('Delete this consultation and its local audio file?')) return;
    try {
      await api(`/consultations/${id}`, { method: 'DELETE' });
      setSelected(null);
      setPage('Consultations');
      await refresh();
      show('Consultation deleted.');
    } catch (e) {
      show(e.message);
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
        <button
          className={`nav-item ${page === 'Document library' ? 'active' : ''}`}
          onClick={() => {
            setPage('Document library');
            setSelected(null);
            setMobileNav(false);
          }}
        >
          <FileText size={18} />Document library
        </button>
        <button
          className={`nav-item ${page === 'Settings' ? 'active' : ''}`}
          onClick={() => {
            setPage('Settings');
            setSelected(null);
            setMobileNav(false);
          }}
        >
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
            deleteItem={deleteItem}
            show={show}
            onBack={() => {
              setPage('Case history');
              setSelected(null);
            }}
          />
        ) : page === 'Document library' ? (
          <DocumentLibraryPage
            items={allItems}
            openItem={(item) => {
              openItem(item);
              setTab('Documents');
            }}
            show={show}
          />
        ) : page === 'Settings' ? (
          <SettingsPage show={show} onRefresh={refresh} />
        ) : page === 'Clients' ? (
          <ClientsPage
            clients={clients}
            clientForm={clientForm}
            setClientForm={setClientForm}
            clientName={clientName}
            setClientName={setClientName}
            clientPhone={clientPhone}
            setClientPhone={setClientPhone}
            clientEmail={clientEmail}
            setClientEmail={setClientEmail}
            clientAddress={clientAddress}
            setClientAddress={setClientAddress}
            createClient={createClient}
            show={show}
          />
        ) : page === 'Case history' || page === 'Consultations' ? (
          <section className="page-content">
            <div className="page-heading">
              <div>
                <div className="eyebrow">YOUR MATTERS</div>
                <h1>{page}</h1>
                <p>All client consultations and their review status in one place.</p>
              </div>
              <button className="primary-btn" onClick={openIntake}>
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
                <VoiceInputButton
                  onTranscript={(t) => setQuery((prev) => appendSpeech(prev, t))}
                  onError={show}
                  label="Voice search"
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
            onUpload={openIntake}
            onRecord={() => {
              setIntakeOpen(false);
              startRecording();
            }}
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

      {intakeOpen && (
        <div className="modal-backdrop" onClick={() => setIntakeOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <div className="eyebrow">NEW CONSULTATION</div>
                <h2>Attach client &amp; matter</h2>
              </div>
              <button className="icon-btn" onClick={() => setIntakeOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <label htmlFor="intake-client-select">Existing client (optional)</label>
              <select
                id="intake-client-select"
                value={intakeClientId}
                onChange={(e) => {
                  const id = e.target.value;
                  setIntakeClientId(id);
                  const found = clients.find((c) => c.id === id);
                  if (found) setIntakeClientName(found.full_name || '');
                }}
              >
                <option value="">— Enter client name manually —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.full_name}</option>
                ))}
              </select>

              <label htmlFor="intake-client-name">Client name</label>
              <div className="voice-field">
                <input
                  id="intake-client-name"
                  value={intakeClientName}
                  onChange={(e) => setIntakeClientName(e.target.value)}
                  placeholder="e.g., Aarav Mehta (or leave blank for New client)"
                />
                <VoiceInputButton
                  onTranscript={(t) => setIntakeClientName((prev) => appendSpeech(prev, t))}
                  onError={show}
                  label="Dictate client name"
                />
              </div>

              {intakeMatters.length > 0 && (
                <>
                  <label htmlFor="intake-matter-select">Existing matter (optional)</label>
                  <select
                    id="intake-matter-select"
                    value={intakeMatterId}
                    onChange={(e) => {
                      const mid = e.target.value;
                      setIntakeMatterId(mid);
                      const found = intakeMatters.find((m) => m.id === mid);
                      if (found) setIntakeMatter(found.title || '');
                    }}
                  >
                    <option value="">— Enter matter manually —</option>
                    {intakeMatters.map((m) => (
                      <option key={m.id} value={m.id}>{m.title}</option>
                    ))}
                  </select>
                </>
              )}

              <label htmlFor="intake-matter">Matter / topic</label>
              <div className="voice-field">
                <input
                  id="intake-matter"
                  value={intakeMatter}
                  onChange={(e) => setIntakeMatter(e.target.value)}
                  placeholder="e.g., Property boundary dispute"
                />
                <VoiceInputButton
                  onTranscript={(t) => setIntakeMatter((prev) => appendSpeech(prev, t))}
                  onError={show}
                  label="Dictate matter topic"
                />
              </div>
            </div>

            <div className="modal-actions">
              <button
                className="outline-btn"
                type="button"
                onClick={() => {
                  setIntakeOpen(false);
                  startRecording();
                }}
              >
                <Mic size={16} /> Record audio
              </button>
              <button
                className="primary-btn"
                type="button"
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={16} /> Choose audio file
              </button>
            </div>
          </div>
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
  clientPhone,
  setClientPhone,
  clientEmail,
  setClientEmail,
  clientAddress,
  setClientAddress,
  createClient,
  show
}) {
  const [activeClient, setActiveClient] = useState(null);
  const [matters, setMatters] = useState([]);
  const [matterTitle, setMatterTitle] = useState('');
  const [matterCategory, setMatterCategory] = useState('Civil');

  const openClient = async (client) => {
    if (activeClient?.id === client.id) {
      setActiveClient(null);
      return;
    }
    setActiveClient(client);
    try {
      const rows = await api(`/clients/${client.id}/matters`);
      setMatters(Array.isArray(rows) ? rows : []);
    } catch (e) {
      setMatters([]);
      show(e.message || 'Could not load matters.');
    }
  };

  const addMatter = async (e) => {
    e.preventDefault();
    if (!activeClient || !matterTitle.trim()) return;
    try {
      const created = await api(`/clients/${activeClient.id}/matters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: matterTitle.trim(),
          category: matterCategory
        })
      });
      setMatters((prev) => [created, ...prev]);
      setMatterTitle('');
      show('Matter added.');
    } catch (err) {
      show(err.message);
    }
  };

  const toggleMatterStatus = async (m) => {
    const next = m.status === 'Closed' ? 'Open' : 'Closed';
    try {
      const updated = await api(`/matters/${m.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next })
      });
      setMatters((prev) => prev.map((x) => (x.id === m.id ? updated : x)));
      show(`Matter marked ${next}.`);
    } catch (err) {
      show(err.message);
    }
  };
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
          <div className="voice-field">
            <input
              id="client-full-name"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Enter client's full name"
              required
              minLength={2}
              maxLength={160}
            />
            <VoiceInputButton
              onTranscript={(t) => setClientName((prev) => appendSpeech(prev, t))}
              onError={show}
              label="Dictate client name"
            />
          </div>
          <div className="form-grid-2">
            <div>
              <label htmlFor="client-phone">Phone (optional)</label>
              <div className="voice-field">
                <input
                  id="client-phone"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="e.g., 9876543210"
                  maxLength={40}
                />
                <VoiceInputButton
                  onTranscript={(t) => setClientPhone((prev) => appendSpeech(prev, t))}
                  onError={show}
                  label="Dictate phone number"
                />
              </div>
            </div>
            <div>
              <label htmlFor="client-email">Email (optional)</label>
              <div className="voice-field">
                <input
                  id="client-email"
                  type="email"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="e.g., client@example.test"
                  maxLength={254}
                />
                <VoiceInputButton
                  onTranscript={(t) => setClientEmail((prev) => (prev ? `${prev}${t}` : t).replace(/\s+/g, '').toLowerCase())}
                  onError={show}
                  label="Dictate email"
                />
              </div>
            </div>
          </div>
          <label htmlFor="client-address">Address (optional)</label>
          <div className="voice-field">
            <input
              id="client-address"
              value={clientAddress}
              onChange={(e) => setClientAddress(e.target.value)}
              placeholder="City or street address"
              maxLength={500}
            />
            <VoiceInputButton
              onTranscript={(t) => setClientAddress((prev) => appendSpeech(prev, t))}
              onError={show}
              label="Dictate address"
            />
          </div>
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
          <button
            type="button"
            className="case-row"
            key={client.id}
            onClick={() => openClient(client)}
          >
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
            <ChevronRight size={17} className="row-arrow" />
          </button>
        ))}

        {!clients.length && (
          <div className="empty">
            No clients yet. Select “Add client” to create your first client.
          </div>
        )}
      </div>

      {activeClient && (
        <div className="panel recent-panel" style={{ marginTop: 20 }}>
          <div className="panel-head">
            <div>
              <div className="eyebrow">CLIENT MATTERS</div>
              <h2>{activeClient.full_name}</h2>
              <p>{activeClient.phone || 'No phone'} · {activeClient.email || 'No email'}</p>
            </div>
            <button className="icon-btn" type="button" onClick={() => setActiveClient(null)}>
              <X size={18} />
            </button>
          </div>

          <form onSubmit={addMatter} className="filter-row" style={{ marginBottom: 16 }}>
            <div className="search-box" style={{ maxWidth: 460 }}>
              <BriefcaseBusiness size={16} />
              <input
                value={matterTitle}
                onChange={(e) => setMatterTitle(e.target.value)}
                placeholder="New matter title (e.g., Commercial lease dispute)"
                required
                minLength={2}
              />
              <VoiceInputButton
                onTranscript={(t) => setMatterTitle((prev) => appendSpeech(prev, t))}
                onError={show}
                label="Dictate matter title"
              />
            </div>
            <select
              value={matterCategory}
              onChange={(e) => setMatterCategory(e.target.value)}
              style={{ width: 150, padding: '8px 10px', borderRadius: 9, border: '1px solid var(--border-strong)' }}
            >
              <option value="Civil">Civil</option>
              <option value="Property">Property</option>
              <option value="Employment">Employment</option>
              <option value="Commercial">Commercial</option>
              <option value="Criminal">Criminal</option>
              <option value="Consumer">Consumer</option>
            </select>
            <button className="primary-btn" type="submit">
              <Plus size={16} /> Add matter
            </button>
          </form>

          <div className="recent-list">
            {matters.map((m) => (
              <div className="recent-row" key={m.id}>
                <div className="doc-icon"><BriefcaseBusiness size={16} /></div>
                <div className="recent-info">
                  <b>{m.title}</b>
                  <small>{m.category} · Created {fmtDate(m.created_at)}</small>
                </div>
                <button
                  type="button"
                  className={`status ${m.status === 'Closed' ? 'approved' : 'review'}`}
                  onClick={() => toggleMatterStatus(m)}
                  title="Click to toggle Open / Closed"
                >
                  <i />
                  {m.status || 'Open'}
                </button>
              </div>
            ))}
            {!matters.length && (
              <div className="empty">No matters yet for {activeClient.full_name}. Add one above.</div>
            )}
          </div>
        </div>
      )}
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

function Overview({ items, openItem, onUpload, onRecord, loading }) {
  const todayLabel = new Date()
    .toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .toUpperCase();
  return (
    <section className="page-content overview">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">{todayLabel}</div>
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
          <div className="capture-actions">
            <button className="primary-btn full" onClick={onUpload} disabled={loading}>
              <Upload size={17} /> Upload audio
            </button>
            <button className="outline-btn full" onClick={onRecord} disabled={loading}>
              <Mic size={17} /> Record audio
            </button>
          </div>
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

function Workspace({ item, tab, setTab, saveItem, deleteItem, show, onBack }) {
  const [summary, setSummary] = useState(item.summary || '');
  const [notes, setNotes] = useState(item.lawyer_notes || '');
  const [facts, setFacts] = useState(item.facts || []);
  const [tasks, setTasks] = useState(item.follow_up_tasks || []);
  const [docs, setDocs] = useState(item.document_checklist || []);
  const [legalClues, setLegalClues] = useState(item.legal_clues || []);
  const [cluesLoading, setCluesLoading] = useState(false);
  const [transcript, setTranscript] = useState(item.transcript || '');

  useEffect(() => {
    setSummary(item.summary || '');
    setNotes(item.lawyer_notes || '');
    setFacts(item.facts || []);
    setTasks(item.follow_up_tasks || []);
    setDocs(item.document_checklist || []);
    setLegalClues(item.legal_clues || []);
    setTranscript(item.transcript || '');
  }, [item.id]);

  const tabs = ['Summary', 'Key facts', 'Timeline', 'Follow-ups', 'Documents', 'Legal clues', 'Transcript'];
  const updateFact = (i, v) =>
    setFacts((a) => a.map((x, j) => (j === i ? { ...x, value: v } : x)));
  const updateClue = (i, field, v) =>
    setLegalClues((a) => a.map((x, j) => (j === i ? { ...x, [field]: v } : x)));

  const refreshLegalClues = async () => {
    if (item.id.startsWith('demo-')) {
      show('Demo case already includes sample legal clues. Upload a consultation to generate live AI clues.');
      return;
    }
    setCluesLoading(true);
    try {
      const updated = await api(`/consultations/${item.id}/legal-clues`, { method: 'POST' });
      setLegalClues(updated.legal_clues || []);
      show('Legal clues generated from consultation.');
    } catch (e) {
      show(e.message || 'Could not generate legal clues.');
    } finally {
      setCluesLoading(false);
    }
  };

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
              legal_clues: legalClues,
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
              legal_clues: legalClues,
              lawyer_notes: notes,
              transcript,
              status: 'Approved'
            })}
          >
            <ShieldCheck size={16} /> Approve review
          </button>
          <button
            className="icon-btn danger-btn"
            title="Delete consultation"
            onClick={() => deleteItem(item.id)}
          >
            <Trash2 size={16} />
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
            {t === 'Legal clues' && <i>{legalClues.length}</i>}
          </button>
        ))}
      </div>

      <div className="workspace-content">
        <div className="workspace-main">
          {tab === 'Summary' && (
            <>
              <SectionTitle title="Consultation summary" desc="A neutral overview of the client's account." />
              <div className="voice-textarea-wrap">
                <textarea
                  className="summary-edit"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Summary will appear here…"
                />
                <VoiceInputButton
                  onTranscript={(t) => setSummary((prev) => appendSpeech(prev, t))}
                  onError={show}
                  label="Dictate summary"
                />
              </div>
              <SectionTitle title="People involved" desc="Individuals and organizations identified in the conversation." />
              {(item.people || []).map((p, i) => (
                <div className="person-row" key={i}>
                  <div className="person-avatar"><Users size={17} /></div>
                  <div><b>{p.name}</b><small>{p.role}</small><p>{p.notes}</p></div>
                </div>
              ))}
              <SectionTitle title="Lawyer's notes" desc="Private working notes for this matter." />
              <div className="voice-textarea-wrap">
                <textarea
                  className="notes-edit"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add your observations, questions or next steps…"
                />
                <VoiceInputButton
                  onTranscript={(t) => setNotes((prev) => appendSpeech(prev, t))}
                  onError={show}
                  label="Dictate lawyer's notes"
                />
              </div>
            </>
          )}

          {tab === 'Key facts' && (
            <>
              <SectionTitle title="Extracted key facts" desc="Edit extracted details and verify their source." />
              {facts.map((f, i) => (
                <div className="fact-card" key={i}>
                  <div className="fact-label">{f.label}<span>{f.confidence || 'To verify'} confidence</span></div>
                  <div className="voice-field">
                    <input value={f.value} onChange={(e) => updateFact(i, e.target.value)} />
                    <VoiceInputButton
                      onTranscript={(t) => updateFact(i, appendSpeech(f.value, t))}
                      onError={show}
                      label={`Dictate ${f.label}`}
                    />
                  </div>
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

          {tab === 'Legal clues' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
                <SectionTitle
                  title="Legal clues & statutory pointers"
                  desc="Preliminary Indian legal research clues for advocate verification — not legal advice."
                />
                <button
                  className="outline-btn"
                  type="button"
                  onClick={refreshLegalClues}
                  disabled={cluesLoading}
                >
                  <Gavel size={15} /> {cluesLoading ? 'Analyzing…' : 'Generate / refresh clues'}
                </button>
              </div>

              {legalClues.map((c, i) => (
                <div className="fact-card" key={i}>
                  <div className="fact-label">
                    {c.area_of_law || 'Legal research clue'}
                    <span>Verify against Bare Act</span>
                  </div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--ink-soft)', margin: '4px 0 4px' }}>
                    Potentially relevant provisions
                  </label>
                  <div className="voice-field" style={{ marginBottom: 8 }}>
                    <input
                      value={c.relevant_provisions || ''}
                      onChange={(e) => updateClue(i, 'relevant_provisions', e.target.value)}
                      placeholder="e.g., Specific Relief Act, 1963; CPC"
                    />
                    <VoiceInputButton
                      onTranscript={(t) => updateClue(i, 'relevant_provisions', appendSpeech(c.relevant_provisions || '', t))}
                      onError={show}
                      label="Dictate provisions"
                    />
                  </div>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--ink-soft)', margin: '4px 0 4px' }}>
                    Research clue for advocate
                  </label>
                  <div className="voice-textarea-wrap">
                    <textarea
                      className="notes-edit"
                      style={{ minHeight: 72 }}
                      value={c.clue || ''}
                      onChange={(e) => updateClue(i, 'clue', e.target.value)}
                      placeholder="Procedural, limitation, jurisdiction, or evidentiary clue…"
                    />
                    <VoiceInputButton
                      onTranscript={(t) => updateClue(i, 'clue', appendSpeech(c.clue || '', t))}
                      onError={show}
                      label="Dictate legal clue"
                    />
                  </div>
                  {c.verification_note && (
                    <small style={{ display: 'block', marginTop: 8, color: 'var(--ink-muted)' }}>
                      <b>Verify:</b> {c.verification_note}
                    </small>
                  )}
                </div>
              ))}

              {!legalClues.length && (
                <div className="empty">
                  No legal clues yet. Click “Generate / refresh clues” or add your own research note below.
                </div>
              )}

              <button
                className="add-row"
                type="button"
                onClick={() =>
                  setLegalClues((a) => [
                    ...a,
                    {
                      area_of_law: 'Advocate note',
                      relevant_provisions: '',
                      clue: '',
                      verification_note: 'Verify applicable statute and limitation period.'
                    }
                  ])
                }
              >
                <Plus size={16} /> Add legal clue
              </button>
            </>
          )}

          {tab === 'Transcript' && (
            <>
              <SectionTitle title="Conversation transcript" desc="Original transcription. Replay the audio and correct errors before approving." />
              {!item.id.startsWith('demo-') && item.audio_filename && (
                <div style={{ marginBottom: 14, padding: '10px 14px', background: 'var(--surface-muted)', border: '1px solid var(--border)', borderRadius: 10 }}>
                  <audio
                    controls
                    preload="metadata"
                    src={`${API}/consultations/${item.id}/audio`}
                    style={{ width: '100%', height: 36 }}
                  />
                </div>
              )}
              <div className="voice-textarea-wrap">
                <textarea
                  className="transcript-edit"
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                />
                <VoiceInputButton
                  onTranscript={(t) => setTranscript((prev) => appendSpeech(prev, t))}
                  onError={show}
                  label="Dictate transcript"
                />
              </div>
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

const LEGAL_TEMPLATES = [
  {
    id: 'tpl-vakalatnama',
    title: 'Client Intake & Vakalatnama Checklist',
    category: 'General Litigation',
    body: `CLIENT INTAKE & VAKALATNAMA CHECKLIST\n\n1. Client Identity & Address Proof (Aadhaar / PAN / Passport)\n2. Signed Vakalatnama\n3. Fee Engagement & Retainer Letter\n4. Chronological Statement of Facts\n5. Copies of All Prior Notices / Correspondence\n6. List of Witnesses & Opposite Parties`
  },
  {
    id: 'tpl-property',
    title: 'Property & Boundary Dispute Document Request',
    category: 'Property Law',
    body: `PROPERTY DISPUTE DOCUMENT REQUEST\n\n1. Registered Sale Deed / Title Deed\n2. Encumbrance Certificate (EC)\n3. Mutation / Khata / 7-12 Extract / Jamabandi\n4. Approved Survey Sketch & Boundary Measurements\n5. Latest Property Tax Receipts\n6. Photographs / Site Inspection Notes`
  },
  {
    id: 'tpl-employment',
    title: 'Employment & Delayed Salary Checklist',
    category: 'Labour & Employment',
    body: `EMPLOYMENT MATTER DOCUMENT REQUEST\n\n1. Appointment / Offer Letter & Employment Contract\n2. Salary Slips & Bank Statements (last 6–12 months)\n3. Termination / Separation / Relieving Correspondence\n4. HR Emails, Appraisal Records, and Company Policy\n5. Form 16 / PF & Gratuity Statements`
  },
  {
    id: 'tpl-notice',
    title: 'Pre-Litigation Legal Notice Preparation',
    category: 'Civil & Commercial',
    body: `LEGAL NOTICE PREPARATION CHECKLIST\n\n1. Exact Legal Name & Registered Address of Noticee(s)\n2. Underlying Contract / Agreement / Invoice Copies\n3. Proof of Default / Breach & Dates\n4. Computation of Claim / Relief Sought\n5. Cure Period & Mode of Dispatch (RPAD / Speed Post / Email)`
  }
];

function DocumentLibraryPage({ items, openItem, show }) {
  const [docQuery, setDocQuery] = useState('');

  const allDocs = items.flatMap((c) =>
    (c.document_checklist || []).map((d, idx) => ({
      ...d,
      key: `${c.id}-${idx}`,
      consultation: c
    }))
  );

  const q = docQuery.trim().toLowerCase();
  const filteredTemplates = LEGAL_TEMPLATES.filter(
    (t) => !q || `${t.title} ${t.category} ${t.body}`.toLowerCase().includes(q)
  );
  const filteredDocs = allDocs.filter(
    (d) =>
      !q ||
      `${d.document} ${d.status} ${d.consultation.client_name} ${d.consultation.matter}`
        .toLowerCase()
        .includes(q)
  );

  const downloadTemplate = (tpl) => {
    const blob = new Blob([tpl.body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tpl.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    show(`Downloaded ${tpl.title}.`);
  };

  const copyTemplate = async (tpl) => {
    try {
      await navigator.clipboard.writeText(tpl.body);
      show(`Copied ${tpl.title} to clipboard.`);
    } catch {
      show('Could not copy to clipboard.');
    }
  };

  return (
    <section className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">DOCUMENT LIBRARY</div>
          <h1>Templates &amp; matter documents</h1>
          <p>Reusable Indian legal intake checklists and documents tracked across your consultations.</p>
        </div>
      </div>

      <div className="filter-row">
        <div className="search-box">
          <Search size={17} />
          <input
            value={docQuery}
            onChange={(e) => setDocQuery(e.target.value)}
            placeholder="Search templates or case documents…"
          />
          <VoiceInputButton
            onTranscript={(t) => setDocQuery((prev) => appendSpeech(prev, t))}
            onError={show}
            label="Voice search documents"
          />
        </div>
      </div>

      <div className="content-grid">
        <div className="panel recent-panel">
          <div className="panel-head">
            <div>
              <h2>Documents across matters ({filteredDocs.length})</h2>
              <p>Click any row to open that consultation’s Documents tab</p>
            </div>
          </div>

          <div className="recent-list">
            {filteredDocs.map((d) => (
              <button
                className="recent-row"
                key={d.key}
                onClick={() => openItem(d.consultation)}
              >
                <div className="doc-icon"><FileText size={17} /></div>
                <div className="recent-info">
                  <b>{d.document}</b>
                  <small>{d.consultation.client_name} · {d.consultation.matter}</small>
                </div>
                <span className={d.required ? 'required-tag' : 'optional-tag'}>
                  {d.required ? 'Required' : 'Optional'}
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
            {!filteredDocs.length && (
              <div className="empty">No matter documents match your search.</div>
            )}
          </div>
        </div>

        <div className="panel recent-panel">
          <div className="panel-head">
            <div>
              <h2>Standard intake templates</h2>
              <p>Offline-ready checklists for client meetings</p>
            </div>
          </div>
          <div className="recent-list">
            {filteredTemplates.map((tpl) => (
              <div className="fact-card" key={tpl.id} style={{ marginBottom: 12 }}>
                <div className="fact-label">
                  {tpl.title}
                  <span>{tpl.category}</span>
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button
                    className="outline-btn"
                    type="button"
                    style={{ padding: '7px 11px', fontSize: 11 }}
                    onClick={() => copyTemplate(tpl)}
                  >
                    Copy
                  </button>
                  <button
                    className="primary-btn"
                    type="button"
                    style={{ padding: '7px 11px', fontSize: 11 }}
                    onClick={() => downloadTemplate(tpl)}
                  >
                    <ArrowDownToLine size={14} /> Download .txt
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function SettingsPage({ show, onRefresh }) {
  const [cfg, setCfg] = useState(null);
  const [health, setHealth] = useState(null);
  const [ollamaModel, setOllamaModel] = useState('');
  const [whisperModel, setWhisperModel] = useState('small');
  const [saving, setSaving] = useState(false);

  const loadSettings = async () => {
    try {
      const [s, h] = await Promise.all([api('/settings'), api('/health')]);
      setCfg(s);
      setHealth(h);
      setOllamaModel(s.ollama_model || '');
      setWhisperModel(s.whisper_model || 'small');
    } catch (e) {
      show(e.message || 'Could not load settings.');
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const saveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api('/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ollama_model: ollamaModel,
          whisper_model: whisperModel
        })
      });
      setCfg(updated);
      await loadSettings();
      await onRefresh?.();
      show('Local AI settings saved.');
    } catch (err) {
      show(err.message);
    } finally {
      setSaving(false);
    }
  };

  const models = cfg?.installed_ollama_models || [];

  return (
    <section className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">WORKSPACE SETTINGS</div>
          <h1>Local AI &amp; privacy configuration</h1>
          <p>Manage local speech recognition, Ollama extraction model, and storage diagnostics.</p>
        </div>
        <button
          className="outline-btn"
          type="button"
          onClick={() => {
            loadSettings();
            onRefresh?.();
            show('Diagnostics refreshed.');
          }}
        >
          <Activity size={16} /> Re-check health
        </button>
      </div>

      <div className="content-grid">
        <form className="panel recent-panel" onSubmit={saveSettings}>
          <h2>Local AI models</h2>
          <p style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 0 }}>
            All inference runs strictly on localhost. Changes are saved to backend/.env.
          </p>

          <label htmlFor="settings-ollama">Ollama extraction model</label>
          {models.length > 0 ? (
            <select
              id="settings-ollama"
              value={ollamaModel}
              onChange={(e) => setOllamaModel(e.target.value)}
            >
              {!models.includes(ollamaModel) && ollamaModel && (
                <option value={ollamaModel}>{ollamaModel} (configured)</option>
              )}
              {models.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          ) : (
            <input
              id="settings-ollama"
              value={ollamaModel}
              onChange={(e) => setOllamaModel(e.target.value)}
              placeholder="e.g., qwen2.5:3b"
            />
          )}

          <label htmlFor="settings-whisper">Whisper speech-to-text model (CPU int8)</label>
          <select
            id="settings-whisper"
            value={whisperModel}
            onChange={(e) => setWhisperModel(e.target.value)}
          >
            <option value="tiny">tiny (fastest, basic accuracy)</option>
            <option value="base">base (fast)</option>
            <option value="small">small (recommended for 16 GB CPU)</option>
            <option value="medium">medium (slower on CPU, higher accuracy)</option>
            <option value="large-v3-turbo">large-v3-turbo (best accuracy, heavy)</option>
          </select>

          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="primary-btn" type="submit" disabled={saving}>
              <Check size={16} /> {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </form>

        <div className="panel recent-panel">
          <h2>System diagnostics</h2>
          <div className="detail-line">
            <span>Privacy mode</span>
            <b>{cfg?.privacy || 'local-only'}</b>
          </div>
          <div className="detail-line">
            <span>Ollama endpoint</span>
            <b>{cfg?.ollama_base_url || 'http://127.0.0.1:11434'}</b>
          </div>
          <div className="detail-line">
            <span>Ollama reachable</span>
            <b>{health?.ollama_reachable ? 'Yes' : 'No'}</b>
          </div>
          <div className="detail-line">
            <span>Whisper installed</span>
            <b>{health?.whisper_installed ? 'Yes' : 'No'}</b>
          </div>
          <div className="detail-line">
            <span>Compute type</span>
            <b>{cfg?.whisper_compute_type || 'int8'}</b>
          </div>
          <div className="detail-line" style={{ alignItems: 'flex-start' }}>
            <span>Local data dir</span>
            <b style={{ wordBreak: 'break-all' }}>{cfg?.data_dir || '—'}</b>
          </div>
        </div>
      </div>
    </section>
  );
}

createRoot(document.getElementById('root')).render(<App />);
