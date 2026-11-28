import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  buildRoomsFromTemplate,
  createNewProject,
  createSample3BHKProject,
} from './data/catalog';
import { EstimateProject, FloorPlanType } from './types/furniture';
import { calculateProjectSummary } from './utils/pricing';
import { generateEstimatePdf } from './utils/pdfExport';
import {
  deleteProjectFromCloud,
  saveProjectToCloud,
  signInWithGoogle,
  signOutFirebase,
  subscribeAuthState,
  subscribeUserProjects,
  testFirestoreConnection,
} from './lib/firebase';
import { AllCustomersView } from './components/AllCustomersView';
import { CustomerSetupView } from './components/CustomerSetupView';
import { StudioWorkspace } from './components/StudioWorkspace';
import { LiveEstimateView } from './components/LiveEstimateView';
import { RateCardView } from './components/RateCardView';
import { ShareModal } from './components/ShareModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { Viewport3DHandle } from './components/Viewport3D';

type AppTab = 'customers' | 'setup' | 'studio' | 'estimate' | 'rates';

const STORAGE_KEY = 'moducraft_saved_projects_v1';
const ACTIVE_ID_KEY = 'moducraft_active_project_id_v1';

function loadInitialProjects(): { projects: EstimateProject[]; activeId: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as EstimateProject[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const storedActiveId = localStorage.getItem(ACTIVE_ID_KEY);
        const validActive = parsed.find((p) => p.id === storedActiveId)?.id || parsed[0].id;
        return { projects: parsed, activeId: validActive };
      }
    }
  } catch {
    // Ignore storage read errors
  }
  const sample = createSample3BHKProject();
  return { projects: [sample], activeId: sample.id };
}

export default function App() {
  const initial = useMemo(() => loadInitialProjects(), []);
  const [projects, setProjects] = useState<EstimateProject[]>(initial.projects);
  const [activeProjectId, setActiveProjectId] = useState<string>(initial.activeId);
  const [activeTab, setActiveTab] = useState<AppTab>('setup');
  const [activeRoomId, setActiveRoomId] = useState<string>(
    () => initial.projects.find((p) => p.id === initial.activeId)?.rooms[0]?.id || '',
  );
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudStatus, setCloudStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [cloudError, setCloudError] = useState<string | null>(null);

  const viewportRef = useRef<Viewport3DHandle | null>(null);
  const lastSnapshotRef = useRef<string | null>(null);
  const syncTimerRef = useRef<number | null>(null);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId],
  );

  const summary = useMemo(() => calculateProjectSummary(activeProject), [activeProject]);

  // Verify Firestore connection once on mount & listen for auth changes
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = subscribeAuthState((user) => {
      setFirebaseUser(user);
      if (!user) {
        setCloudStatus('local');
        setCloudError(null);
      }
    });
    return () => unsub();
  }, []);

  // Subscribe to signed-in user's Firestore projects
  useEffect(() => {
    if (!firebaseUser) return;
    setCloudStatus('syncing');
    setCloudError(null);
    const unsub = subscribeUserProjects(
      firebaseUser.uid,
      (cloudProjects) => {
        setCloudStatus('synced');
        if (cloudProjects.length > 0) {
          setProjects((localList) => {
            const merged = new Map<string, EstimateProject>();
            for (const lp of localList) merged.set(lp.id, lp);
            for (const cp of cloudProjects) merged.set(cp.id, cp);
            return Array.from(merged.values()).sort((a, b) =>
              (b.updatedAt || '').localeCompare(a.updatedAt || ''),
            );
          });
        }
      },
      (errMsg) => {
        setCloudStatus('error');
        setCloudError(errMsg);
      },
    );
    return () => unsub();
  }, [firebaseUser]);

  // Keep activeRoomId valid when switching projects or floor plans
  useEffect(() => {
    if (!activeProject.rooms.some((r) => r.id === activeRoomId)) {
      setActiveRoomId(activeProject.rooms[0]?.id || '');
      setSelectedItemId(null);
    }
  }, [activeProject, activeRoomId]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
      localStorage.setItem(ACTIVE_ID_KEY, activeProjectId);
    } catch {
      // Ignore quota errors
    }
  }, [projects, activeProjectId]);

  // Debounced cloud auto-save for active project when signed in
  useEffect(() => {
    if (!firebaseUser || cloudStatus === 'error') return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      saveProjectToCloud(firebaseUser.uid, activeProject).catch((err) => {
        setCloudStatus('error');
        setCloudError(err instanceof Error ? err.message : 'Failed to sync');
      });
    }, 900);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [activeProject, firebaseUser, cloudStatus]);

  const handleUpdateProject = (updater: (prev: EstimateProject) => EstimateProject) => {
    setProjects((prevList) =>
      prevList.map((p) =>
        p.id === activeProject.id
          ? { ...updater(p), updatedAt: new Date().toISOString() }
          : p,
      ),
    );
  };

  const handleSelectFloorPlan = (planType: FloorPlanType) => {
    const newRooms = buildRoomsFromTemplate(planType);
    handleUpdateProject((prev) => ({
      ...prev,
      floorPlanType: planType,
      rooms: newRooms,
      items: prev.items.map((it) => {
        const oldIdx = prev.rooms.findIndex((r) => r.id === it.roomId);
        const mappedRoom = newRooms[oldIdx] || newRooms[0];
        return { ...it, roomId: mappedRoom.id };
      }),
    }));
    setActiveRoomId(newRooms[0]?.id || '');
    setSelectedItemId(null);
  };

  const handleCreateNewProject = () => {
    const fresh = createNewProject('3bhk');
    setProjects((prev) => [fresh, ...prev]);
    setActiveProjectId(fresh.id);
    setActiveRoomId(fresh.rooms[0]?.id || '');
    setSelectedItemId(null);
    setActiveTab('setup');
  };

  const handleLoadSample3BHK = () => {
    const sample = createSample3BHKProject();
    setProjects((prev) => [sample, ...prev]);
    setActiveProjectId(sample.id);
    setActiveRoomId(sample.rooms[0]?.id || '');
    setSelectedItemId(null);
  };

  const handleLoadProject = (projId: string) => {
    const target = projects.find((p) => p.id === projId);
    if (!target) return;
    setActiveProjectId(projId);
    setActiveRoomId(target.rooms[0]?.id || '');
    setSelectedItemId(null);
  };

  const handleDeleteSavedProject = (projId: string) => {
    setProjects((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((p) => p.id !== projId);
      if (projId === activeProjectId) {
        setActiveProjectId(next[0].id);
        setActiveRoomId(next[0].rooms[0]?.id || '');
        setSelectedItemId(null);
      }
      return next;
    });
    if (firebaseUser) {
      deleteProjectFromCloud(projId).catch(() => {
        // Handled via structured console error inside deleteProjectFromCloud
      });
    }
  };

  const handleDownloadPdf = (targetProj: EstimateProject = activeProject) => {
    const targetSummary =
      targetProj.id === activeProject.id ? summary : calculateProjectSummary(targetProj);
    const snap =
      targetProj.id === activeProject.id
        ? viewportRef.current?.captureSnapshot() || lastSnapshotRef.current
        : null;
    if (snap && targetProj.id === activeProject.id) lastSnapshotRef.current = snap;
    generateEstimatePdf(targetProj, targetSummary, snap);
  };

  const handleSwitchTab = (tab: AppTab) => {
    if (activeTab === 'studio' && tab !== 'studio') {
      const snap = viewportRef.current?.captureSnapshot();
      if (snap) lastSnapshotRef.current = snap;
    }
    setActiveTab(tab);
  };

  const handleSignIn = async () => {
    try {
      setCloudError(null);
      await signInWithGoogle();
    } catch (err) {
      setCloudStatus('error');
      setCloudError(err instanceof Error ? err.message : 'Google sign-in failed');
    }
  };

  const handleSyncAllToCloud = async () => {
    if (!firebaseUser) return;
    setCloudStatus('syncing');
    setCloudError(null);
    try {
      await Promise.all(projects.map((p) => saveProjectToCloud(firebaseUser.uid, p)));
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      setCloudError(err instanceof Error ? err.message : 'Cloud sync failed');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F0] text-zinc-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-zinc-200 px-6 py-3 flex items-center justify-between gap-8 shrink-0 z-20">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSwitchTab('customers')}
          className="font-display text-lg font-bold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 text-left"
        >
          ModuCraft 3D Studio+ Estimate
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="flex items-center gap-6 text-sm font-medium text-zinc-600 overflow-x-auto">
          {(
            [
              { id: 'customers', label: 'All Customers' },
              { id: 'setup', label: 'Customer Setup' },
              { id: 'studio', label: '3D Drawing' },
              { id: 'estimate', label: 'Live Estimate' },
              { id: 'rates', label: 'Rate Card' },
            ] as const
          ).map((nav) => {
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => handleSwitchTab(nav.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-amber-700 text-zinc-950 font-semibold'
                    : 'border-transparent hover:text-zinc-950'
                }`}
              >
                {nav.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => handleDownloadPdf(activeProject)}
            className="px-4 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
          >
            Export PDF
          </button>
        </div>
      </header>

      {/* Active Workspace */}
      <div className="flex-1 min-h-0">
        {activeTab === 'customers' && (
          <AllCustomersView
            projects={projects}
            activeProjectId={activeProject.id}
            firebaseUser={firebaseUser}
            cloudStatus={cloudStatus}
            cloudError={cloudError}
            onSignIn={handleSignIn}
            onSignOut={() => void signOutFirebase()}
            onSyncAllToCloud={() => void handleSyncAllToCloud()}
            onOpenDrawing={(projId) => {
              handleLoadProject(projId);
              handleSwitchTab('studio');
            }}
            onOpenEstimate={(projId) => {
              handleLoadProject(projId);
              handleSwitchTab('estimate');
            }}
            onOpenSetup={(projId) => {
              handleLoadProject(projId);
              handleSwitchTab('setup');
            }}
            onDownloadProjectPdf={(proj) => handleDownloadPdf(proj)}
            onDeleteProject={handleDeleteSavedProject}
            onCreateNewProject={handleCreateNewProject}
          />
        )}

        {activeTab === 'setup' && (
          <CustomerSetupView
            project={activeProject}
            savedProjects={projects}
            onUpdateProject={handleUpdateProject}
            onSelectFloorPlan={handleSelectFloorPlan}
            onLoadProject={handleLoadProject}
            onDeleteSavedProject={handleDeleteSavedProject}
            onCreateNewProject={handleCreateNewProject}
            onLoadSample3BHK={handleLoadSample3BHK}
            onProceedToStudio={() => handleSwitchTab('studio')}
          />
        )}

        {activeTab === 'studio' && (
          <StudioWorkspace
            project={activeProject}
            summary={summary}
            activeRoomId={activeRoomId}
            selectedItemId={selectedItemId}
            viewportRef={viewportRef}
            onSelectRoom={(rid) => setActiveRoomId(rid)}
            onSelectItem={(iid) => setSelectedItemId(iid)}
            onUpdateProject={handleUpdateProject}
            onOpenFullEstimate={() => handleSwitchTab('estimate')}
            onDownloadPdf={() => handleDownloadPdf(activeProject)}
            onOpenShare={() => setShareOpen(true)}
          />
        )}

        {activeTab === 'estimate' && (
          <LiveEstimateView
            project={activeProject}
            summary={summary}
            onUpdateProject={handleUpdateProject}
            onEditItemInStudio={(rid, iid) => {
              setActiveRoomId(rid);
              setSelectedItemId(iid);
              handleSwitchTab('studio');
            }}
            onBackToStudio={() => handleSwitchTab('studio')}
            onDownloadPdf={() => handleDownloadPdf(activeProject)}
            onOpenShare={() => setShareOpen(true)}
          />
        )}

        {activeTab === 'rates' && (
          <RateCardView project={activeProject} onUpdateProject={handleUpdateProject} />
        )}
      </div>

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        project={activeProject}
        summary={summary}
        onDownloadPdf={() => handleDownloadPdf(activeProject)}
      />

      <OfflineIndicator />
    </div>
  );
}
