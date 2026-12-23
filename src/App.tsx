import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  Blocks, CalendarDays, CalendarCheck2, Check, CheckCircle2, ChevronLeft,
  ChevronRight, Circle, Clock3, GripVertical, LogOut, Menu, MoreHorizontal,
  Plus, Trash2, UserRound, X, Coffee, AlertCircle
} from 'lucide-react';

type Status = 'todo' | 'doing' | 'done';
type Priority = 'low' | 'medium' | 'high';
type Block = 'Morning' | 'Afternoon' | 'Evening' | 'Anytime';

type Task = {
  id: string;
  user_id?: string;
  title: string;
  notes: string;
  block: Block;
  start_time: string;
  end_time: string;
  status: Status;
  priority: Priority;
  task_date: string;
  position: number;
  is_break: boolean;
};

type Draft = Omit<Task, 'id' | 'user_id'> & { id?: string };

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const supabase: SupabaseClient | null =
  url && key ? createClient(url, key) : null;

const blocks: Block[] = ['Morning', 'Afternoon', 'Evening', 'Anytime'];

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const dateISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const fromISO = (s: string) => new Date(`${s}T12:00:00`);

const prettyDate = (s: string) =>
  fromISO(s).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });

const timeLabel = (s: string) => {
  if (!s) return 'Flexible';

  const [h, m] = s.split(':').map(Number);

  return new Date(2000, 0, 1, h, m)
    .toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit'
    })
    .replace(':00', '');
};

const minutes = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return h * 60 + m;
};

const blank = (date: string): Draft => ({
  title: '',
  notes: '',
  block: 'Morning',
  start_time: '09:00',
  end_time: '10:00',
  status: 'todo',
  priority: 'medium',
  task_date: date,
  position: 0,
  is_break: false
});

const demoTasks = (date: string): Task[] => [
  {
    id: 'demo1',
    title: 'Review lecture notes',
    notes: '',
    block: 'Morning',
    start_time: '09:00',
    end_time: '10:00',
    status: 'done',
    priority: 'low',
    task_date: date,
    position: 0,
    is_break: false
  },
  {
    id: 'demo2',
    title: 'Build the dashboard flow',
    notes: 'Focus on the quick-add experience.',
    block: 'Morning',
    start_time: '10:00',
    end_time: '11:30',
    status: 'doing',
    priority: 'high',
    task_date: date,
    position: 1,
    is_break: false
  },
  {
    id: 'demo3',
    title: 'Reply to internship emails',
    notes: '',
    block: 'Afternoon',
    start_time: '13:00',
    end_time: '13:30',
    status: 'todo',
    priority: 'medium',
    task_date: date,
    position: 2,
    is_break: false
  },
  {
    id: 'demo4',
    title: 'Walk + reset',
    notes: '',
    block: 'Evening',
    start_time: '18:00',
    end_time: '18:30',
    status: 'todo',
    priority: 'low',
    task_date: date,
    position: 3,
    is_break: false
  }
];

function App() {
  const [session, setSession] = useState<any>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [authReady, setAuthReady] = useState(!supabase);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authMessage, setAuthMessage] = useState('');

  const [date, setDate] = useState(todayISO());
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);

  const [modal, setModal] = useState(false);
  const [draft, setDraft] = useState<Draft>(blank(todayISO()));
  const [editing, setEditing] = useState(false);

  const [dragId, setDragId] = useState<string | null>(null);

  const [toast, setToast] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [search, setSearch] = useState('');

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [profileName, setProfileName] = useState('');
  const [profileDraft, setProfileDraft] = useState('');
  const [profileEditing, setProfileEditing] = useState(false);

  const notify = (message: string, isError = false) => {
    setToast(message);
    setErrorMessage(isError ? message : '');

    window.setTimeout(() => {
      setToast('');
      setErrorMessage('');
    }, 3200);
  };

  const loadTasks = useCallback(async (targetDate: string) => {
    if (demoMode) {
      setTasks(demoTasks(targetDate));
      return;
    }

    if (!session?.user || !supabase) {
      setTasks([]);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', session.user.id)
      .eq('task_date', targetDate)
      .order('start_time', { ascending: true })
      .order('position', { ascending: true });

    if (error) {
      notify(`Couldn't load tasks: ${error.message}`, true);
      setTasks([]);
    } else {
      setTasks(
        (data || []).map((row: any) => ({
          ...row,
          is_break: Boolean(row.is_break)
        })) as Task[]
      );
    }

    setLoading(false);
  }, [session, demoMode]);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setAuthMessage(error.message);

      setSession(data.session);
      setAuthReady(true);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) {
      const metadataName = session.user.user_metadata?.display_name;

      setProfileName(
        metadataName ||
        session.user.email?.split('@')[0] ||
        'Your profile'
      );
    }

    loadTasks(date);
  }, [session, date, demoMode, loadTasks]);

  const openNew = (block: Block = 'Morning') => {
    setDraft({
      ...blank(date),
      block,
      position: tasks.length
    });

    setEditing(false);
    setModal(true);
  };

  const openEdit = (task: Task) => {
    setDraft({ ...task });
    setEditing(true);
    setModal(true);
  };

  const validateDraft = async (): Promise<string | null> => {
    if (!draft.title.trim()) {
      return 'Add a task name first.';
    }

    if (draft.is_break && draft.block === 'Anytime') {
      return 'Place a break in a timed block so its duration can be tracked.';
    }

    if (draft.block === 'Anytime') {
      return null;
    }

    const start = minutes(draft.start_time);
    const end = minutes(draft.end_time);
    const duration = end - start;

    if (duration <= 0) {
      return 'End time must be later than start time.';
    }

    if (draft.is_break) {
      if (duration < 5) {
        return 'A break must be at least 5 minutes.';
      }

      if (duration > 15) {
        return 'Keep breaks between 5 and 15 minutes.';
      }
    } else if (duration < 15) {
      return 'Regular tasks need at least 15 minutes. Choose Break for a shorter slot.';
    }

    let dayTasks = tasks;

    if (
      !demoMode &&
      session?.user &&
      supabase &&
      draft.task_date !== date
    ) {
      const { data, error } = await supabase
        .from('tasks')
        .select('id,title,block,start_time,end_time,task_date')
        .eq('user_id', session.user.id)
        .eq('task_date', draft.task_date);

      if (error) {
        return `Couldn't validate this date: ${error.message}`;
      }

      dayTasks = (data || []) as Task[];
    }

    const conflict = dayTasks.find(task =>
      task.id !== draft.id &&
      task.task_date === draft.task_date &&
      task.block !== 'Anytime' &&
      start < minutes(task.end_time) &&
      end > minutes(task.start_time)
    );

    if (conflict) {
      return `This overlaps with “${conflict.title}” (${timeLabel(conflict.start_time)}–${timeLabel(conflict.end_time)}).`;
    }

    return null;
  };

  const save = async () => {
    const validation = await validateDraft();

    if (validation) {
      notify(validation, true);
      return;
    }

    if (demoMode) {
      const localItem = {
        ...draft,
        id: draft.id || `demo-${Date.now()}`
      } as Task;

      setTasks(current =>
        editing
          ? current.map(t => t.id === localItem.id ? localItem : t)
          : [...current, localItem]
      );

      setModal(false);
      notify(editing ? 'Task updated in preview' : 'Task added in preview');
      return;
    }

    if (!session?.user || !supabase) {
      notify('Sign in to save tasks to your account.', true);
      return;
    }

    const payload = {
      user_id: session.user.id,
      title: draft.title.trim(),
      notes: draft.notes || '',
      block: draft.block,
      start_time: draft.block === 'Anytime' ? '00:00' : draft.start_time,
      end_time: draft.block === 'Anytime' ? '00:00' : draft.end_time,
      status: draft.status,
      priority: draft.priority,
      task_date: draft.task_date,
      position: draft.position,
      is_break: draft.is_break
    };

    const result = editing && draft.id
      ? await supabase
          .from('tasks')
          .update(payload)
          .eq('id', draft.id)
          .eq('user_id', session.user.id)
          .select()
          .single()
      : await supabase
          .from('tasks')
          .insert(payload)
          .select()
          .single();

    if (result.error || !result.data) {
      notify(
        `Save failed: ${result.error?.message || 'No task was returned by the database.'}`,
        true
      );
      return;
    }

    setModal(false);

    if (draft.task_date !== date) {
      setDate(draft.task_date);
    } else {
      await loadTasks(date);
    }

    notify(editing ? 'Task updated' : 'Task saved');
  };

  const remove = async (task: Task | Draft) => {
    if (!task.id || !confirm(`Delete “${task.title}”?`)) return;

    if (demoMode) {
      setTasks(current => current.filter(t => t.id !== task.id));
      notify('Task deleted');
      return;
    }

    if (!supabase || !session?.user) return;

    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', task.id)
      .eq('user_id', session.user.id);

    if (error) {
      notify(`Delete failed: ${error.message}`, true);
      return;
    }

    setTasks(current => current.filter(t => t.id !== task.id));
    notify('Task deleted');
  };

  const updateTask = async (
    task: Task,
    changes: Partial<Task>,
    successMessage?: string
  ) => {
    const updated = { ...task, ...changes };

    if (demoMode) {
      setTasks(current =>
        current.map(t => t.id === task.id ? updated : t)
      );
      return;
    }

    if (!supabase || !session?.user) return;

    const { error } = await supabase
      .from('tasks')
      .update(changes)
      .eq('id', task.id)
      .eq('user_id', session.user.id);

    if (error) {
      notify(`Update failed: ${error.message}`, true);
      return;
    }

    setTasks(current =>
      current.map(t => t.id === task.id ? updated : t)
    );

    if (successMessage) notify(successMessage);
  };

  const moveStatus = (task: Task, status: Status) =>
    updateTask(task, { status });

  const moveBlock = (id: string, block: Block) => {
    const task = tasks.find(t => t.id === id);

    if (!task || task.block === block) return;

    if (block !== 'Anytime' && task.block !== 'Anytime') {
      const conflict = tasks.find(t =>
        t.id !== task.id &&
        t.block !== 'Anytime' &&
        minutes(task.start_time) < minutes(t.end_time) &&
        minutes(task.end_time) > minutes(t.start_time)
      );

      if (conflict) {
        notify(`Can't move: overlaps with “${conflict.title}”.`, true);
        return;
      }
    }

    updateTask(task, { block }, `Moved to ${block.toLowerCase()}`);
  };

  const changeDay = (amount: number) => {
    const next = fromISO(date);
    next.setDate(next.getDate() + amount);
    setDate(dateISO(next));
  };

  const dateStrip = useMemo(() => {
    const center = fromISO(date);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(center);
      d.setDate(d.getDate() + i - 3);

      return {
        value: dateISO(d),
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        day: d.getDate()
      };
    });
  }, [date]);

  const filtered = useMemo(
    () => tasks.filter(t =>
      t.title.toLowerCase().includes(search.toLowerCase())
    ),
    [tasks, search]
  );

  const done = tasks.filter(t => t.status === 'done').length;
  const progress = tasks.length
    ? Math.round(done / tasks.length * 100)
    : 0;

  const submitAuth = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!supabase) {
      setAuthMessage(
        'Supabase is not configured. Add the Vercel/local environment variables first.'
      );
      return;
    }

    setAuthMessage('');

    const result = authMode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });

    if (result.error) {
      setAuthMessage(result.error.message);
    } else if (authMode === 'signup') {
      setAuthMessage('Check your email to confirm your account.');
    }
  };

  const signOut = async () => {
    if (session && supabase) {
      await supabase.auth.signOut();
    }

    setSession(null);
    setDemoMode(false);
    setSidebarOpen(false);
  };

  const saveProfile = async () => {
    const name = profileDraft.trim();

    if (!name) {
      notify('Display name cannot be empty.', true);
      return;
    }

    if (!supabase || !session?.user) return;

    const { data, error } = await supabase.auth.updateUser({
      data: { display_name: name }
    });

    if (error) {
      notify(`Profile update failed: ${error.message}`, true);
      return;
    }

    setProfileName(data.user.user_metadata?.display_name || name);
    setProfileEditing(false);
    notify('Profile updated');
  };

  if (!authReady) {
    return (
      <div className="center">
        <div className="loader" />
        Getting your workspace ready…
      </div>
    );
  }

  if (!session && !demoMode) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="brand">
            <div className="brand-mark"><Blocks size={19} /></div>
            <span>flowblock</span>
          </div>

          <div className="auth-copy">
            <p className="eyebrow">DO FIRST. TRACK LATER.</p>
            <h1>Your day, <em>uncluttered.</em></h1>
            <p>
              Keep a gentle pulse on what you're doing, what's next,
              and what can wait.
            </p>
          </div>

          <form onSubmit={submitAuth} className="auth-form">
            <label>
              Email address
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                minLength={6}
                required
              />
            </label>

            <button className="primary full" type="submit">
              {authMode === 'login' ? 'Sign in' : 'Create account'}
              <ChevronRight size={17} />
            </button>
          </form>

          {authMessage && (
            <p className="auth-message">{authMessage}</p>
          )}

          <p className="switch-auth">
            {authMode === 'login'
              ? 'New to Flowblock?'
              : 'Already have an account?'}
            {' '}
            <button
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'signup' : 'login');
                setAuthMessage('');
              }}
            >
              {authMode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>

          <button
            className="secondary full"
            onClick={() => setDemoMode(true)}
          >
            Explore the demo workspace
          </button>

          <div className="demo-note">
            <span className="demo-dot" />
            Preview mode is temporary. Sign in to keep your activities synced.
          </div>
        </div>

        <div className="auth-side">
          <div className="side-orbit orbit-one" />
          <div className="side-orbit orbit-two" />

          <div className="side-quote">
            <span>“</span>
            <h2>Progress is a rhythm, not a race.</h2>
            <p>Make room for the work. Let the rest breathe.</p>
            <div className="side-lines">
              <i />
              <i />
              <i />
            </div>
          </div>

          <span className="side-foot">
            A calmer way to move through your day.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          className="sidebar-scrim"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-topline">
          <div className="brand">
            <div className="brand-mark"><Blocks size={18} /></div>
            <span>flowblock</span>
          </div>

          <button
            className="icon-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="side-label">WORKSPACE</div>

        <button className="nav-active">
          <CalendarDays size={17} />
          My day
        </button>

        <div className="profile-panel">
          <div className="profile-avatar">
            <UserRound size={19} />
          </div>

          {profileEditing ? (
            <div className="profile-edit">
              <input
                value={profileDraft}
                onChange={e => setProfileDraft(e.target.value)}
                maxLength={60}
                placeholder="Your name"
              />

              <div>
                <button onClick={() => setProfileEditing(false)}>
                  Cancel
                </button>
                <button onClick={saveProfile}>Save</button>
              </div>
            </div>
          ) : (
            <div className="user-info">
              <b>{profileName || 'Your profile'}</b>
              <small>{session?.user?.email || 'Preview workspace'}</small>

              <button
                className="profile-edit-link"
                onClick={() => {
                  setProfileDraft(profileName);
                  setProfileEditing(true);
                }}
              >
                Edit profile
              </button>
            </div>
          )}
        </div>

        <div className="sidebar-bottom">
          <button className="logout-link" onClick={signOut}>
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-btn menu-trigger"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={19} />
            </button>

            <div>
              <span className="eyebrow">YOUR PERSONAL SPACE</span>
              <div className="top-date">{prettyDate(date)}</div>
            </div>
          </div>

          <div className="top-actions">
            <div className="search-box">
              <span>⌕</span>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Find a task…"
              />
            </div>

            <button className="primary" onClick={() => openNew()}>
              <Plus size={17} />
              Add task
            </button>
          </div>
        </header>

        <section className="welcome">
          <div>
            <p className="eyebrow">A FRESH PAGE</p>
            <h1>Make today <em>count.</em></h1>
            <p className="welcome-sub">
              A plan is just a starting point. Adjust as you go.
            </p>
          </div>

          <div className="progress-card">
            <div className="progress-top">
              <span>Daily progress</span>
              <b>{progress}%</b>
            </div>

            <div className="progress-track">
              <i style={{ width: `${progress}%` }} />
            </div>

            <small>{done} of {tasks.length} activities complete</small>
          </div>
        </section>

        <section className="day-tools">
          <div className="date-nav">
            <button
              className="icon-btn"
              onClick={() => changeDay(-1)}
              aria-label="Previous day"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              className="today-btn"
              onClick={() => setDate(todayISO())}
            >
              Today
            </button>

            <button
              className="tomorrow-btn"
              onClick={() => setDate(
                dateISO(
                  new Date(
                    fromISO(todayISO()).setDate(
                      fromISO(todayISO()).getDate() + 1
                    )
                  )
                )
              )}
            >
              Tomorrow
            </button>

            <button
              className="icon-btn"
              onClick={() => changeDay(1)}
              aria-label="Next day"
            >
              <ChevronRight size={18} />
            </button>

            <input
              className="calendar-input"
              type="date"
              value={date}
              onChange={e => e.target.value && setDate(e.target.value)}
              aria-label="Choose date"
            />
          </div>

          <div className="legend">
            <span><i className="dot high" /> High</span>
            <span><i className="dot medium" /> Medium</span>
            <span><i className="dot low" /> Low</span>
          </div>
        </section>

        <nav className="date-strip" aria-label="Choose day">
          {dateStrip.map(day => (
            <button
              key={day.value}
              className={
                day.value === date
                  ? 'date-chip selected'
                  : 'date-chip'
              }
              onClick={() => setDate(day.value)}
            >
              <small>{day.weekday}</small>
              <b>{day.day}</b>
            </button>
          ))}
        </nav>

        {loading ? (
          <div className="loading-inline">
            <div className="loader" />
            Loading activities…
          </div>
        ) : (
          <section className="board">
            {blocks.map((block, i) => {
              const list = filtered
                .filter(t => t.block === block)
                .sort((a, b) => a.start_time.localeCompare(b.start_time));

              return (
                <div
                  className={`block-column ${dragId ? 'dragging' : ''}`}
                  key={block}
                  onDragOver={event => event.preventDefault()}
                  onDrop={event => {
                    event.preventDefault();

                    if (dragId) moveBlock(dragId, block);

                    setDragId(null);
                  }}
                >
                  <div className="block-heading">
                    <div className={`block-icon block-${i}`}>
                      <Clock3 size={16} />
                    </div>

                    <div>
                      <h3>{block}</h3>
                      <small>
                        {[
                          '08:00 – 12:00',
                          '12:00 – 17:00',
                          '17:00 onwards',
                          'No fixed time'
                        ][i]}
                      </small>
                    </div>

                    <span className="task-count">{list.length}</span>

                    <button
                      className="icon-btn add-small"
                      title={`Add to ${block}`}
                      onClick={() => openNew(block)}
                    >
                      <Plus size={17} />
                    </button>
                  </div>

                  <div className="task-list">
                    {list.map(task => (
                      <article
                        className={`task-card ${task.status === 'done' ? 'is-done' : ''} ${task.is_break ? 'break-card' : ''}`}
                        key={task.id}
                        draggable
                        onDragStart={() => setDragId(task.id)}
                        onDragEnd={() => setDragId(null)}
                      >
                        <div
                          className={`priority-stripe ${task.is_break ? 'break' : task.priority}`}
                        />

                        <div className="task-main">
                          <div className="task-meta">
                            <span
                              className={`priority-tag ${task.is_break ? 'break' : task.priority}`}
                            >
                              {task.is_break ? 'Break' : task.priority}
                            </span>

                            <span className="task-time">
                              {task.block === 'Anytime'
                                ? 'Flexible'
                                : `${timeLabel(task.start_time)} – ${timeLabel(task.end_time)}`}
                            </span>

                            <button
                              className="icon-btn task-menu"
                              title="Edit task"
                              onClick={() => openEdit(task)}
                            >
                              <MoreHorizontal size={17} />
                            </button>
                          </div>

                          <button
                            className="task-title"
                            onClick={() => openEdit(task)}
                          >
                            {task.title}
                          </button>

                          {task.notes && (
                            <p className="task-notes">{task.notes}</p>
                          )}

                          <div className="task-footer">
                            <button
                              className={`status-pill ${task.status}`}
                              onClick={() => moveStatus(
                                task,
                                task.status === 'todo'
                                  ? 'doing'
                                  : task.status === 'doing'
                                    ? 'done'
                                    : 'todo'
                              )}
                            >
                              {task.status === 'done' ? (
                                <CheckCircle2 size={13} />
                              ) : task.status === 'doing' ? (
                                <span className="doing-dot" />
                              ) : (
                                <Circle size={13} />
                              )}

                              {task.status === 'todo'
                                ? 'To do'
                                : task.status === 'doing'
                                  ? 'Doing'
                                  : 'Done'}
                            </button>

                            <div className="task-actions">
                              <button
                                title="Edit / reschedule"
                                onClick={() => openEdit(task)}
                              >
                                <CalendarDays size={14} />
                              </button>

                              <button
                                title="Delete"
                                onClick={() => remove(task)}
                              >
                                <Trash2 size={14} />
                              </button>

                              <GripVertical size={15} className="grip" />
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}

                    {list.length === 0 && (
                      <div className="empty-slot">
                        <span><Plus size={16} /></span>
                        <p>Nothing here yet.</p>
                        <button onClick={() => openNew(block)}>
                          Add an activity
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    className="add-inline"
                    onClick={() => openNew(block)}
                  >
                    <Plus size={15} />
                    Add an activity
                  </button>
                </div>
              );
            })}
          </section>
        )}

        <footer className="footer-note">
          <CalendarCheck2 size={14} />
          Do first. Track later.
        </footer>
      </main>

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setModal(false);
            }
          }}
        >
          <div className="modal">
            <div className="modal-head">
              <div>
                <span className="eyebrow">
                  {editing ? 'MAKE A CHANGE' : 'A NEW BLOCK'}
                </span>
                <h2>
                  {editing ? 'Edit activity' : 'What are you up to?'}
                </h2>
              </div>

              <button
                className="icon-btn"
                onClick={() => setModal(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="modal-body">
              <label>
                Activity
                <input
                  autoFocus
                  maxLength={180}
                  value={draft.title}
                  onChange={e => setDraft({
                    ...draft,
                    title: e.target.value
                  })}
                  placeholder="e.g. Work on my portfolio"
                  onKeyDown={e => {
                    if (e.key === 'Enter') save();
                  }}
                />
              </label>

              <label>
                Notes <span className="optional">optional</span>
                <textarea
                  rows={2}
                  value={draft.notes}
                  onChange={e => setDraft({
                    ...draft,
                    notes: e.target.value
                  })}
                  placeholder="A little context, if helpful…"
                />
              </label>

              <div className="field-row">
                <label>
                  Time block
                  <select
                    value={draft.block}
                    onChange={e => {
                      const block = e.target.value as Block;

                      setDraft({
                        ...draft,
                        block,
                        start_time:
                          block !== 'Anytime' && draft.block === 'Anytime'
                            ? '09:00'
                            : draft.start_time,
                        end_time:
                          block !== 'Anytime' && draft.block === 'Anytime'
                            ? '10:00'
                            : draft.end_time,
                        is_break:
                          block === 'Anytime' ? false : draft.is_break
                      });
                    }}
                  >
                    {blocks.map(block => (
                      <option key={block}>{block}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Date
                  <input
                    type="date"
                    value={draft.task_date}
                    onChange={e => setDraft({
                      ...draft,
                      task_date: e.target.value
                    })}
                  />
                </label>
              </div>

              {draft.block !== 'Anytime' && (
                <div className="field-row">
                  <label>
                    Start
                    <input
                      type="time"
                      value={draft.start_time}
                      onChange={e => setDraft({
                        ...draft,
                        start_time: e.target.value
                      })}
                    />
                  </label>

                  <label>
                    End
                    <input
                      type="time"
                      value={draft.end_time}
                      onChange={e => setDraft({
                        ...draft,
                        end_time: e.target.value
                      })}
                    />
                  </label>
                </div>
              )}

              <label className="break-toggle">
                <input
                  type="checkbox"
                  checked={draft.is_break}
                  onChange={e => setDraft({
                    ...draft,
                    is_break: e.target.checked,
                    block:
                      e.target.checked && draft.block === 'Anytime'
                        ? 'Morning'
                        : draft.block,
                    start_time:
                      e.target.checked && draft.block === 'Anytime'
                        ? '09:00'
                        : draft.start_time,
                    end_time:
                      e.target.checked && draft.block === 'Anytime'
                        ? '09:05'
                        : draft.end_time
                  })}
                />

                <span>
                  <Coffee size={15} />
                  This is a short break (5–15 minutes)
                </span>
              </label>

              <p className="duration-hint">
                {draft.is_break
                  ? 'Breaks can be 5 to 15 minutes.'
                  : 'Regular scheduled activities need at least 15 minutes. Anytime activities can be unscheduled.'}
              </p>

              <div className="field-row">
                <label>
                  Priority
                  <select
                    value={draft.priority}
                    onChange={e => setDraft({
                      ...draft,
                      priority: e.target.value as Priority
                    })}
                  >
                    <option value="low">Low priority</option>
                    <option value="medium">Medium priority</option>
                    <option value="high">High priority</option>
                  </select>
                </label>

                <label>
                  Status
                  <select
                    value={draft.status}
                    onChange={e => setDraft({
                      ...draft,
                      status: e.target.value as Status
                    })}
                  >
                    <option value="todo">To do</option>
                    <option value="doing">Doing</option>
                    <option value="done">Done</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="modal-foot">
              {editing && (
                <button
                  className="delete-btn"
                  onClick={() => remove(draft)}
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              )}

              <div className="modal-spacer" />

              <button
                className="secondary"
                onClick={() => setModal(false)}
              >
                Cancel
              </button>

              <button
                className="primary"
                disabled={!draft.title.trim()}
                onClick={save}
              >
                {editing ? 'Save changes' : 'Add activity'}
                <Check size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${errorMessage ? 'toast-error' : ''}`}>
          {errorMessage
            ? <AlertCircle size={16} />
            : <CheckCircle2 size={16} />}
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;