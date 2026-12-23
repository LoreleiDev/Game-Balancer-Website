import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Calculator,
  Download,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Skull,
  SlidersHorizontal,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import { auth, googleProvider, testConnection } from './lib/firebase';
import {
  createFullGameProject,
  createSampleGame,
  deleteGameProject,
  fetchGameBundle,
  fetchUserGames,
  removeAbility,
  removeBoss,
  removeItem,
  removeSimulationSnapshot,
  saveAbility,
  saveBoss,
  saveItem,
  saveSimulationSnapshot,
  updateGameProject,
} from './lib/firestoreService';
import {
  ActiveSection,
  BattleItem,
  BossProfile,
  FormulaConfig,
  GameProject,
  MechanicsConfig,
  PlayerAbility,
  PlayerConfig,
  SimulationSnapshot,
} from './types/game';
import { AddGameWizard } from './components/AddGameWizard';
import { OverviewTab } from './components/OverviewTab';
import { AbilitiesTab } from './components/AbilitiesTab';
import { ItemsTab } from './components/ItemsTab';
import { BossesTab } from './components/BossesTab';
import { MechanicsTab } from './components/MechanicsTab';
import { FormulasTab } from './components/FormulasTab';
import { SimulatorTab } from './components/SimulatorTab';

const NAV_ITEMS: { id: ActiveSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'abilities', label: 'Player & Skill', icon: Swords },
  { id: 'items', label: 'Item Battle', icon: Package },
  { id: 'bosses', label: 'Boss & Mekanik', icon: Skull },
  { id: 'mechanics', label: 'Mekanik Game', icon: SlidersHorizontal },
  { id: 'formulas', label: 'Rumus Perhitungan', icon: Calculator },
  { id: 'simulator', label: 'Simulasi Battle', icon: FlaskConical },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [games, setGames] = useState<GameProject[]>([]);
  const [activeGameId, setActiveGameId] = useState<string>('');
  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [loadingGames, setLoadingGames] = useState(false);
  const [loadingBundle, setLoadingBundle] = useState(false);

  const [items, setItems] = useState<BattleItem[]>([]);
  const [bosses, setBosses] = useState<BossProfile[]>([]);
  const [abilities, setAbilities] = useState<PlayerAbility[]>([]);
  const [simulations, setSimulations] = useState<SimulationSnapshot[]>([]);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);

  const showToast = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ text, kind });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadGames = useCallback(
    async (selectId?: string) => {
      if (!auth.currentUser) return;
      setLoadingGames(true);
      try {
        const list = await fetchUserGames();
        setGames(list);
        setActiveGameId((prev) => {
          if (selectId && list.some((g) => g.id === selectId)) return selectId;
          if (prev && list.some((g) => g.id === prev)) return prev;
          return list[0]?.id ?? '';
        });
      } catch (err) {
        showToast('Gagal memuat daftar game.', 'err');
        console.error(err);
      } finally {
        setLoadingGames(false);
      }
    },
    [showToast]
  );

  const loadBundle = useCallback(
    async (gameId: string) => {
      if (!gameId || !auth.currentUser) return;
      setLoadingBundle(true);
      try {
        const bundle = await fetchGameBundle(gameId);
        setItems(bundle.items);
        setBosses(bundle.bosses);
        setAbilities(bundle.abilities);
        setSimulations(bundle.simulations);
      } catch (err) {
        showToast('Gagal memuat detail proyek game.', 'err');
        console.error(err);
      } finally {
        setLoadingBundle(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (authReady && user) {
      loadGames();
    } else if (authReady && !user) {
      setGames([]);
      setActiveGameId('');
      setItems([]);
      setBosses([]);
      setAbilities([]);
      setSimulations([]);
    }
  }, [authReady, user, loadGames]);

  useEffect(() => {
    if (activeGameId && user) {
      loadBundle(activeGameId);
    }
  }, [activeGameId, user, loadBundle]);

  const activeGame = games.find((g) => g.id === activeGameId) ?? null;

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Gagal masuk dengan Google. Coba lagi.'
      );
    }
  };

  const handleCreateGame = async (payload: Parameters<typeof createFullGameProject>[0]) => {
    const newId = await createFullGameProject(payload);
    await loadGames(newId);
    setActiveSection('overview');
    showToast(`Game "${payload.name}" berhasil ditambahkan.`);
  };

  const handleSeedSample = async () => {
    try {
      setLoadingGames(true);
      const id = await createSampleGame();
      await loadGames(id);
      setActiveSection('overview');
      showToast('Contoh game "Ksatria Senja" siap diatur.');
    } catch (err) {
      showToast('Gagal memuat contoh game.', 'err');
      console.error(err);
    } finally {
      setLoadingGames(false);
    }
  };

  const handleDeleteGame = async (gameId: string) => {
    try {
      await deleteGameProject(gameId);
      setConfirmDeleteId(null);
      await loadGames();
      showToast('Game berhasil dihapus.');
    } catch (err) {
      showToast('Gagal menghapus game.', 'err');
      console.error(err);
    }
  };

  const handleSavePlayerConfig = async (cfg: PlayerConfig) => {
    if (!activeGame) return;
    await updateGameProject(activeGame.id, { playerConfig: cfg });
    setGames((prev) =>
      prev.map((g) => (g.id === activeGame.id ? { ...g, playerConfig: cfg } : g))
    );
    showToast('Statistik player diperbarui.');
  };

  const handleSaveFormula = async (cfg: FormulaConfig) => {
    if (!activeGame) return;
    await updateGameProject(activeGame.id, { formulaConfig: cfg });
    setGames((prev) =>
      prev.map((g) => (g.id === activeGame.id ? { ...g, formulaConfig: cfg } : g))
    );
    showToast('Rumus perhitungan berhasil disimpan.');
  };

  const handleSaveMechanics = async (cfg: MechanicsConfig) => {
    if (!activeGame) return;
    await updateGameProject(activeGame.id, { mechanicsConfig: cfg });
    setGames((prev) =>
      prev.map((g) => (g.id === activeGame.id ? { ...g, mechanicsConfig: cfg } : g))
    );
    showToast('Mekanik pertarungan berhasil disimpan.');
  };

  const handleSaveItem = async (
    data: Omit<BattleItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!activeGame) return;
    await saveItem(activeGame.id, data, existingId);
    await loadBundle(activeGame.id);
    showToast(existingId ? 'Item diperbarui.' : 'Item ditambahkan.');
  };

  const handleDeleteItem = async (id: string) => {
    if (!activeGame) return;
    await removeItem(activeGame.id, id);
    setItems((prev) => prev.filter((i) => i.id !== id));
    showToast('Item dihapus.');
  };

  const handleSaveBoss = async (
    data: Omit<BossProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!activeGame) return;
    await saveBoss(activeGame.id, data, existingId);
    await loadBundle(activeGame.id);
    showToast(existingId ? 'Boss diperbarui.' : 'Boss ditambahkan.');
  };

  const handleDeleteBoss = async (id: string) => {
    if (!activeGame) return;
    await removeBoss(activeGame.id, id);
    setBosses((prev) => prev.filter((b) => b.id !== id));
    showToast('Boss dihapus.');
  };

  const handleSaveAbility = async (
    data: Omit<PlayerAbility, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!activeGame) return;
    await saveAbility(activeGame.id, data, existingId);
    await loadBundle(activeGame.id);
    showToast(existingId ? 'Kemampuan diperbarui.' : 'Kemampuan ditambahkan.');
  };

  const handleDeleteAbility = async (id: string) => {
    if (!activeGame) return;
    await removeAbility(activeGame.id, id);
    setAbilities((prev) => prev.filter((a) => a.id !== id));
    showToast('Kemampuan dihapus.');
  };

  const handleSaveSnapshot = async (
    snap: Omit<SimulationSnapshot, 'id' | 'ownerId' | 'createdAt'>
  ) => {
    if (!activeGame) return;
    await saveSimulationSnapshot(activeGame.id, snap);
    await loadBundle(activeGame.id);
    showToast('Hasil simulasi disimpan ke riwayat.');
  };

  const handleDeleteSnapshot = async (id: string) => {
    if (!activeGame) return;
    await removeSimulationSnapshot(activeGame.id, id);
    setSimulations((prev) => prev.filter((s) => s.id !== id));
    showToast('Riwayat simulasi dihapus.');
  };

  const handleExportJson = () => {
    if (!activeGame) return;
    const payload = {
      game: {
        name: activeGame.name,
        genre: activeGame.genre,
        description: activeGame.description,
        playerConfig: activeGame.playerConfig,
        formulaConfig: activeGame.formulaConfig,
        mechanicsConfig: activeGame.mechanicsConfig,
      },
      items: items.map(({ id: _i, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => rest),
      bosses: bosses.map(({ id: _i, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => rest),
      abilities: abilities.map(
        ({ id: _i, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => rest
      ),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeGame.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-balancing.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Data balancing diekspor ke JSON.');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-500">Memuat Timbang Game...</p>
      </div>
    );
  }

  // Unauthenticated Welcome & Sign-in view
  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0">
            Timbang Game
          </span>
          <button
            type="button"
            onClick={handleSignIn}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Masuk dengan Google
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs font-medium text-blue-700">
                Studio Perhitungan & Simulasi Balancing Game
              </p>
              <h1 className="text-4xl lg:text-[42px] font-bold text-slate-900 font-display leading-tight tracking-tight text-balance">
                Atur keseimbangan item, boss, skill, dan rumus dalam satu meja kerja.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Daftarkan game baru beserta daftar item battle, mekanik boss, serangan dasar, skill,
                serta ultimate player. Uji rumus mitigasi kustom dan jalankan simulasi pertarungan
                secara langsung.
              </p>
              {authError && (
                <div className="px-4 py-2.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 max-w-md">
                  {authError}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="px-6 py-3 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                >
                  Masuk dengan Google untuk Mulai
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Semua proyek game, item, boss, dan hasil simulasi tersimpan aman per akun Anda.
              </p>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Apa saja yang bisa diatur?
              </h2>
              <div className="divide-y divide-slate-100 text-sm">
                <div className="py-3">
                  <p className="font-medium text-slate-900">Tambah Game Terpandu</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Input item battle, daftar boss, dan kemampuan player sekaligus dalam 5 langkah.
                  </p>
                </div>
                <div className="py-3">
                  <p className="font-medium text-slate-900">Editor Rumus Perhitungan</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pilih model mitigasi DEF, bonus elemen, crit rate, hingga tulis ekspresi rumus
                    kustom.
                  </p>
                </div>
                <div className="py-3">
                  <p className="font-medium text-slate-900">Simulasi Battle & Pemakaian Item</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Uji kapan potion/buff dipakai selama pertarungan dan pantau kurva HP player vs
                    boss.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white border-r border-slate-200">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <span className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap">
          Timbang Game
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Add Game Action */}
      <div className="p-4 border-b border-slate-200 space-y-3">
        <button
          type="button"
          onClick={() => {
            setWizardOpen(true);
            setMobileMenuOpen(false);
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Tambah Game
        </button>

        {/* Game Switcher List */}
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-slate-500 px-1 pt-1">Daftar Game</p>
          {loadingGames ? (
            <div className="h-8 bg-slate-100 rounded-lg animate-pulse" />
          ) : games.length === 0 ? (
            <p className="text-xs text-slate-400 px-1 py-1.5">Belum ada game tersimpan.</p>
          ) : (
            <div className="max-h-40 overflow-y-auto space-y-0.5">
              {games.map((g) => (
                <div key={g.id} className="flex items-center group">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveGameId(g.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex-1 text-left px-2.5 py-1.5 text-xs rounded-md truncate transition-colors cursor-pointer ${
                      g.id === activeGameId
                        ? 'bg-slate-100 text-slate-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    {g.name}
                  </button>
                  {confirmDeleteId === g.id ? (
                    <button
                      type="button"
                      onClick={() => handleDeleteGame(g.id)}
                      className="px-1.5 py-1 text-[10px] font-medium text-red-700 hover:bg-red-50 rounded cursor-pointer"
                    >
                      Hapus
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(g.id)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-600 rounded transition-opacity cursor-pointer"
                      aria-label={`Hapus ${g.name}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Active Game Navigation */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {activeGame &&
          NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveSection(id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeSection === id
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          ))}
      </nav>

      {/* Bottom Account Actions */}
      <div className="p-4 border-t border-slate-200 space-y-2.5">
        {activeGame && (
          <button
            type="button"
            onClick={handleExportJson}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Ekspor JSON
          </button>
        )}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-900 truncate">
              {user.displayName || 'Pengguna'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            title="Keluar"
            aria-label="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeSection)?.label ?? 'Ringkasan';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-50">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="truncate font-medium text-slate-900">
                {activeGame ? activeGame.name : 'Ruang Kerja'}
              </span>
              {activeGame && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="whitespace-nowrap">{activeNavLabel}</span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWizardOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Game
          </button>
        </header>

        {/* Viewport Body */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {!activeGame ? (
            <div className="min-h-[65vh] flex items-center justify-center">
              <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
                <h1 className="text-xl font-bold text-slate-900 font-display">
                  Mulai Proyek Balancing Game Anda
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Buat game baru untuk menulis daftar item battle, boss, serta serangan/skill/ultimate
                  player, atau muat contoh RPG siap uji untuk langsung mencoba kalkulator dan
                  simulator battle.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setWizardOpen(true)}
                    className="w-full sm:w-auto px-5 py-2.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    Tambah Game Baru
                  </button>
                  <button
                    type="button"
                    onClick={handleSeedSample}
                    disabled={loadingGames}
                    className="w-full sm:w-auto px-5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    Muat Contoh Game RPG
                  </button>
                </div>
              </div>
            </div>
          ) : loadingBundle ? (
            <div className="space-y-4">
              <div className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse" />
              <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {activeSection === 'overview' && (
                <OverviewTab
                  game={activeGame}
                  items={items}
                  bosses={bosses}
                  abilities={abilities}
                  simulations={simulations}
                  onNavigate={setActiveSection}
                />
              )}
              {activeSection === 'abilities' && (
                <AbilitiesTab
                  key={activeGame.id}
                  game={activeGame}
                  abilities={abilities}
                  bosses={bosses}
                  onSavePlayerConfig={handleSavePlayerConfig}
                  onSaveAbility={handleSaveAbility}
                  onDeleteAbility={handleDeleteAbility}
                />
              )}
              {activeSection === 'items' && (
                <ItemsTab
                  game={activeGame}
                  items={items}
                  onSaveItem={handleSaveItem}
                  onDeleteItem={handleDeleteItem}
                />
              )}
              {activeSection === 'bosses' && (
                <BossesTab
                  game={activeGame}
                  bosses={bosses}
                  abilities={abilities}
                  onSaveBoss={handleSaveBoss}
                  onDeleteBoss={handleDeleteBoss}
                />
              )}
              {activeSection === 'mechanics' && (
                <MechanicsTab
                  key={activeGame.id}
                  game={activeGame}
                  onSaveMechanics={handleSaveMechanics}
                />
              )}
              {activeSection === 'formulas' && (
                <FormulasTab
                  key={activeGame.id}
                  game={activeGame}
                  onSaveFormula={handleSaveFormula}
                />
              )}
              {activeSection === 'simulator' && (
                <SimulatorTab
                  game={activeGame}
                  items={items}
                  bosses={bosses}
                  abilities={abilities}
                  simulations={simulations}
                  onSaveSnapshot={handleSaveSnapshot}
                  onDeleteSnapshot={handleDeleteSnapshot}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Add Game Wizard Modal */}
      <AddGameWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onSubmit={handleCreateGame}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg text-xs font-medium border shadow-sm transition-opacity ${
            toast.kind === 'err'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-slate-900 border-slate-800 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
