import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Check, Wallet, CalendarDays, Target, RotateCcw, CircleHelp, X, ChevronLeft, ChevronRight } from 'lucide-react';
import './style.css';

const STORAGE_KEY = '365-days-savings-v1';
const ALL_AMOUNTS = Array.from({ length: 365 }, (_, i) => i + 1);
const currency = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

const localDate = (date = new Date()) => {
  const y = date.getFullYear(), m = String(date.getMonth() + 1).padStart(2, '0'), d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};
const dateLabel = value => new Date(`${value}T12:00:00`).toLocaleDateString('en-IN', {day:'numeric',month:'short',year:'numeric'});

function readSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    // The previous MVP stored ISO timestamps. Keep those entries intact and
    // normalize only malformed/missing dates to a usable calendar date.
    return Array.isArray(saved) ? saved.filter(e => e && Number.isInteger(e.amount) && e.amount >= 1 && e.amount <= 365).map(e => ({...e, date: e.date || new Date().toISOString()})) : [];
  }
  catch { return []; }
}

function App() {
  const [entries, setEntries] = useState(readSaved);
  const [selected, setSelected] = useState(null);
  const [depositDate, setDepositDate] = useState(() => localDate());
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [showReset, setShowReset] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const savedSet = useMemo(() => new Set(entries.map(e => e.amount)), [entries]);
  const occupiedDates = useMemo(() => new Set(entries.map(e => localDate(new Date(e.date)))), [entries]);
  const today = localDate();
  const totalSaved = entries.reduce((sum, e) => sum + e.amount, 0);
  const completed = entries.length;
  const remainingTotal = 66795 - totalSaved;
  const progress = (completed / 365) * 100;

  function persist(next) {
    setEntries(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function confirmDeposit() {
    if (!selected || savedSet.has(selected) || occupiedDates.has(depositDate) || depositDate > today) return;
    persist([...entries, { amount: selected, date: `${depositDate}T12:00:00` }]);
    setSelected(null);
  }

  function undoEntry(amount) {
    persist(entries.filter(e => e.amount !== amount));
  }

  function resetChallenge() {
    persist([]);
    setSelected(null);
    setShowReset(false);
  }

  const history = [...entries].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-icon"><Wallet size={19}/></span><span>little by little<span className="brand-dot">.</span></span></a>
        <button className="icon-button" aria-label="How it works" onClick={() => setShowInfo(true)}><CircleHelp size={19}/></button>
      </header>

      <section className="intro">
        <div className="eyebrow"><span className="live-dot"/> YOUR YEAR, YOUR PACE</div>
        <h1>365 days.<br/><em>One better habit.</em></h1>
        <p>Pick an amount, save it, and cross it off. Any order. No pressure. Just progress.</p>
      </section>

      <section className="stats">
        <article className="stat-card primary-stat">
          <div className="stat-label"><Wallet size={15}/> TOTAL SAVED</div>
          <div className="stat-value">{currency(totalSaved)}</div>
          <div className="stat-foot">out of {currency(66795)} goal</div>
          <div className="progress-track"><div className="progress-fill" style={{width: `${Math.min(progress,100)}%`}}/></div>
        </article>
        <article className="stat-card">
          <div className="stat-label"><CalendarDays size={15}/> AMOUNTS COMPLETED</div>
          <div className="stat-value">{completed}<span className="muted"> / 365</span></div>
          <div className="stat-foot">{(100-progress).toFixed(1)}% of your challenge left</div>
        </article>
        <article className="stat-card">
          <div className="stat-label"><Target size={15}/> LEFT TO SAVE</div>
          <div className="stat-value">{currency(remainingTotal)}</div>
          <div className="stat-foot">across {365-completed} amounts</div>
        </article>
      </section>

      <section className="challenge-section">
        <div className="section-heading">
          <div><div className="eyebrow">THE CHALLENGE</div><h2>Choose your amount</h2><p>Tap any available number from ₹1 to ₹365.</p></div>
          <div className="legend"><span className="legend-dot done"/> Saved <span className="legend-dot available"/> Available</div>
        </div>
        <div className="number-grid">
          {ALL_AMOUNTS.map(amount => {
            const done = savedSet.has(amount);
            return <button key={amount} className={`amount ${done ? 'done' : ''} ${selected === amount ? 'selected' : ''}`} disabled={done} onClick={() => setSelected(amount)} aria-label={`₹${amount}${done ? ', saved' : ''}`}>
              {done ? <Check size={15}/> : amount}
            </button>;
          })}
        </div>
      </section>

      <aside className="side-column">
        <section className="deposit-card">
          <div className="eyebrow">YOUR NEXT DEPOSIT</div>
          {selected ? <>
            <div className="chosen-amount">{currency(selected)}</div>
            <p>Transfer this amount to your savings account, then confirm below.</p>
            <label className="date-label" htmlFor="deposit-date">Deposit date</label>
            <input id="deposit-date" className="date-input" type="date" value={depositDate} max={today} onChange={e => setDepositDate(e.target.value)} />
            {occupiedDates.has(depositDate) && <small className="date-error">A deposit is already recorded for this date.</small>}
            <button className="primary-button" disabled={occupiedDates.has(depositDate)} onClick={confirmDeposit}><Check size={17}/> Mark as deposited</button>
            <button className="text-button" onClick={() => setSelected(null)}>Cancel selection</button>
          </> : <>
            <div className="empty-selection"><Wallet size={23}/></div>
            <h3>No amount selected</h3>
            <p>Choose any available number in the grid to get started.</p>
          </>}
          <div className="note"><span>i</span> This app tracks your savings manually. It does not move money or connect to your bank.</div>
        </section>

        <section className="calendar-card">
          <div className="history-heading"><h3>Deposit calendar</h3><span>{month.toLocaleDateString('en-IN', {month:'long',year:'numeric'})}</span></div>
          <div className="calendar-nav"><button aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={17}/></button><strong>{month.toLocaleDateString('en-IN', {month:'long',year:'numeric'})}</strong><button aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={17}/></button></div>
          <div className="calendar-grid calendar-weekdays">{'SMTWTFS'.split('').map((d, i) => <span key={i}>{d}</span>)}</div>
          <div className="calendar-grid">{Array.from({length:firstDay}, (_, i) => <span key={`blank-${i}`} />)}{Array.from({length:daysInMonth}, (_, i) => {
            const day = i + 1, date = `${month.getFullYear()}-${String(month.getMonth()+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
            return <button key={date} className={`calendar-day ${occupiedDates.has(date) ? 'calendar-done' : ''} ${date === today ? 'calendar-today' : ''} ${date === depositDate ? 'calendar-selected' : ''}`} aria-label={`${dateLabel(date)}${occupiedDates.has(date) ? ', deposit completed' : ''}`} onClick={() => setDepositDate(date)} disabled={date > today}>{day}</button>;
          })}</div>
          <div className="calendar-legend"><span className="legend-dot done"/> Completed <span className="today-key"/> Today</div>
        </section>

        <section className="history-card">
          <div className="history-heading"><h3>Recent deposits</h3><span>{completed} total</span></div>
          {history.length ? <div className="history-list">{history.map(item => <div className="history-row" key={item.amount}>
            <span className="history-check"><Check size={14}/></span><div className="history-info"><strong>{currency(item.amount)}</strong><small>{dateLabel(localDate(new Date(item.date)))}</small></div>
            <button className="undo-button" title="Undo this entry" onClick={() => undoEntry(item.amount)}><RotateCcw size={14}/></button>
          </div>)}</div> : <p className="no-history">Your completed deposits will appear here.</p>}
          <button className="reset-button" onClick={() => setShowReset(true)}><RotateCcw size={14}/> Reset challenge</button>
        </section>
      </aside>

      {showInfo && <div className="modal-backdrop" onClick={() => setShowInfo(false)}><div className="modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setShowInfo(false)}><X size={18}/></button><div className="eyebrow">HOW IT WORKS</div><h2>Save at your own pace.</h2><ol><li>Choose any amount from ₹1 to ₹365.</li><li>Deposit that amount into your bank account.</li><li>Tap “Mark as deposited” to record it.</li><li>Each amount can only be completed once.</li></ol><p>Your progress is saved in this browser using local storage.</p></div></div>}
      {showReset && <div className="modal-backdrop" onClick={() => setShowReset(false)}><div className="modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setShowReset(false)}><X size={18}/></button><div className="eyebrow">START OVER</div><h2>Reset your challenge?</h2><p>This clears all recorded deposits from this browser. This action cannot be undone.</p><div className="modal-actions"><button className="text-button" onClick={() => setShowReset(false)}>Keep progress</button><button className="danger-button" onClick={resetChallenge}>Reset everything</button></div></div></div>}
      <footer>Built for consistency, not perfection. <span>365 × 366 ÷ 2 = ₹66,795</span></footer>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
