import React, { useState, useEffect } from 'react';
import { Shield, LayoutDashboard, Search, MessageSquare, Menu, X, Github, Activity, Wrench, Archive, UserCircle } from 'lucide-react';
import Dashboard from './components/Dashboard';
import Scanner from './components/Scanner';
import ChatInterface from './components/ChatInterface';
import AnalysisReport from './components/AnalysisReport';
import RemediationPanel from './components/RemediationPanel';
import ResolvedPanel from './components/ResolvedPanel';
import ProfilePanel from './components/ProfilePanel';
import { AnalysisResult, AnalysisType, ThreatLevel, AnalysisStatus, ActionLog, UserProfile } from './types';
import { analyzeContent } from './services/gemini';

enum View {
  DASHBOARD = 'DASHBOARD',
  SCANNER = 'SCANNER',
  REMEDIATION = 'REMEDIATION',
  RESOLVED = 'RESOLVED',
  CHAT = 'CHAT',
  PROFILE = 'PROFILE'
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [results, setResults] = useState<AnalysisResult[]>([]);
  const [actionLogs, setActionLogs] = useState<ActionLog[]>([]);
  const [selectedResult, setSelectedResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Profile State with LocalStorage persistence
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const saved = localStorage.getItem('jvp_user_profile');
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      name: 'Admin User',
      email: 'admin@jvp-security.com',
      role: 'Lead Security Analyst',
      organization: 'JVP Operations Command',
      lastLogin: Date.now()
    };
  });

  const handleSaveProfile = (updated: UserProfile) => {
    setUserProfile(updated);
    localStorage.setItem('jvp_user_profile', JSON.stringify(updated));
  };

  const handleAnalysis = async (content: string, type: AnalysisType, fileName?: string) => {
    setIsAnalyzing(true);
    
    const result = await analyzeContent(content, type, fileName);
    
    setResults(prev => [result, ...prev]);
    setIsAnalyzing(false);
    setSelectedResult(result); // Show report immediately
  };

  const handleRemediate = (id: string, action: ActionLog['action'], details: string) => {
    // Update threat status
    setResults(prev => prev.map(r => {
      if (r.id === id) {
        return { 
          ...r, 
          status: action === 'RESOLVE' ? AnalysisStatus.RESOLVED : 
                  action === 'QUARANTINE' ? AnalysisStatus.QUARANTINED : 
                  AnalysisStatus.IGNORED 
        };
      }
      return r;
    }));

    // Add log
    const threat = results.find(r => r.id === id);
    if (threat) {
      const log: ActionLog = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        threatId: id,
        threatName: threat.fileName || threat.type,
        action,
        details
      };
      setActionLogs(prev => [log, ...prev]);
    }
  };

  const generateDemoData = () => {
    const newLogs: ActionLog[] = [];
    const demoData: AnalysisResult[] = Array.from({ length: 15 }).map((_, i) => {
      const type = Math.random() > 0.5 ? AnalysisType.FILE : AnalysisType.LOG;
      const isSafe = Math.random() > 0.4;
      const isSuspicious = !isSafe && Math.random() > 0.5;
      
      let threatLevel = ThreatLevel.SAFE;
      if (!isSafe) threatLevel = isSuspicious ? ThreatLevel.SUSPICIOUS : ThreatLevel.MALICIOUS;
      
      const score = threatLevel === ThreatLevel.SAFE ? Math.floor(Math.random() * 20) :
                    threatLevel === ThreatLevel.SUSPICIOUS ? Math.floor(Math.random() * 40 + 40) :
                    Math.floor(Math.random() * 30 + 70);

      // Random status for demo data
      const status = threatLevel === ThreatLevel.SAFE ? AnalysisStatus.RESOLVED : 
                     Math.random() > 0.7 ? AnalysisStatus.RESOLVED : AnalysisStatus.ACTIVE;
      
      const id = crypto.randomUUID();
      const fileName = type === AnalysisType.FILE ? `scan_sample_${i+1}.${Math.random() > 0.5 ? 'js' : 'exe'}` : `system_log_${100+i}`;

      // If resolved, create a fake log
      if (status === AnalysisStatus.RESOLVED && threatLevel !== ThreatLevel.SAFE) {
        newLogs.push({
          id: crypto.randomUUID(),
          timestamp: Date.now() - Math.floor(Math.random() * 5000000),
          threatId: id,
          threatName: fileName,
          action: 'RESOLVE',
          details: Math.random() > 0.5 ? 'Executed script: auto_fix_v2.sh' : 'Manual file deletion confirmed'
        });
      }

      return {
        id,
        timestamp: Date.now() - Math.floor(Math.random() * 100000000), // Random time in last day or so
        type,
        fileName,
        threatLevel,
        score,
        summary: "Demo analysis result generated for visualization testing.",
        details: ["Demo finding 1", "Demo finding 2"],
        remediation: ["Demo remediation step"],
        status,
        technicalData: { detectedLanguages: ["DemoLang"] }
      };
    }).sort((a, b) => b.timestamp - a.timestamp);

    setResults(demoData);
    
    // Add fake logs and one initial log
    setActionLogs([
      ...newLogs,
      {
        id: 'log1',
        timestamp: Date.now() - 1000000,
        threatId: 'demo',
        threatName: 'scan_sample_old.exe',
        action: 'QUARANTINE',
        details: 'Automated quarantine during nightly scan'
      }
    ]);
  };

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const NavItem = ({ view, icon: Icon, label }: { view: View, icon: any, label: string }) => (
    <button
      onClick={() => {
        setCurrentView(view);
        setIsSidebarOpen(false);
      }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
        currentView === view 
          ? 'bg-cyber-accent/10 text-cyber-accent border-r-2 border-cyber-accent' 
          : 'text-gray-400 hover:bg-cyber-800 hover:text-gray-200'
      }`}
    >
      <Icon className="w-5 h-5" />
      <span className="font-mono text-sm tracking-wide">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-cyber-900 text-gray-200 flex overflow-hidden">
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 lg:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30 w-64 bg-cyber-900 border-r border-cyber-800 transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-cyber-800 flex items-center gap-3">
            <div className="relative">
              <Shield className="w-8 h-8 text-cyber-accent" />
              <div className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full animate-ping" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-white tracking-wider">JVP <span className="text-cyber-accent">SYSTEM</span></h1>
              <p className="text-[10px] text-gray-500 font-mono">MALWARE DETECTION</p>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-2">
            <NavItem view={View.DASHBOARD} icon={LayoutDashboard} label="DASHBOARD" />
            <NavItem view={View.SCANNER} icon={Search} label="THREAT_SCANNER" />
            <NavItem view={View.REMEDIATION} icon={Wrench} label="REMEDIATION" />
            <NavItem view={View.RESOLVED} icon={Archive} label="ARCHIVE" />
            <NavItem view={View.CHAT} icon={MessageSquare} label="ANALYST_CHAT" />
          </nav>

          <div className="p-4 border-t border-cyber-800 space-y-4">
            <button
              onClick={() => setCurrentView(View.PROFILE)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                currentView === View.PROFILE ? 'bg-cyber-800 text-white' : 'hover:bg-cyber-800/50 text-gray-400'
              }`}
            >
              <div className="w-8 h-8 rounded-full bg-cyber-accent/20 flex items-center justify-center border border-cyber-accent/50 text-cyber-accent">
                <UserCircle className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="text-xs font-bold text-gray-200 truncate max-w-[120px]">{userProfile.name}</p>
                <p className="text-[10px] text-gray-500 font-mono">View Profile</p>
              </div>
            </button>
            
            <div className="flex items-center gap-2 text-xs text-gray-500 font-mono justify-center pt-2 border-t border-cyber-800/50">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              SYSTEM ONLINE
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Top Bar (Mobile) */}
        <header className="lg:hidden h-16 border-b border-cyber-800 flex items-center justify-between px-4 bg-cyber-900 z-10">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6 text-cyber-accent" />
            <span className="font-bold text-white">JVP SYSTEM</span>
          </div>
          <button onClick={toggleSidebar} className="p-2 text-gray-400">
            {isSidebarOpen ? <X /> : <Menu />}
          </button>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-auto bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyber-800 via-cyber-900 to-black">
          {/* Header decoration */}
          <div className="h-48 w-full absolute top-0 left-0 bg-gradient-to-b from-cyber-accent/5 to-transparent pointer-events-none" />
          
          <div className="relative z-0 max-w-7xl mx-auto p-4 lg:p-8 h-full">
            <header className="mb-8 flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-2xl font-bold text-white mb-1">
                  {currentView === View.DASHBOARD && 'Operational Overview'}
                  {currentView === View.SCANNER && 'Heuristic Analysis'}
                  {currentView === View.REMEDIATION && 'Remediation Center'}
                  {currentView === View.RESOLVED && 'Threat Archive'}
                  {currentView === View.CHAT && 'Live Diagnostic Channel'}
                  {currentView === View.PROFILE && 'User Profile Configuration'}
                </h2>
                <p className="text-sm text-gray-500 font-mono">
                  {currentView === View.DASHBOARD && 'Monitoring active threats and scan history.'}
                  {currentView === View.SCANNER && 'Upload artifacts or logs for deep neural inspection.'}
                  {currentView === View.REMEDIATION && 'Apply fixes and neutralize active threats.'}
                  {currentView === View.RESOLVED && 'Review history of neutralized and quarantined threats.'}
                  {currentView === View.CHAT && 'Consult with the AI security core.'}
                  {currentView === View.PROFILE && 'Manage identity, organization, and access credentials.'}
                </p>
              </div>
            </header>

            <div className="h-[calc(100%-120px)] overflow-y-auto custom-scrollbar pb-10">
              {currentView === View.DASHBOARD && (
                <Dashboard results={results} onGenerateDemo={generateDemoData} />
              )}
              {currentView === View.SCANNER && (
                <Scanner onAnalyze={handleAnalysis} isAnalyzing={isAnalyzing} />
              )}
              {currentView === View.REMEDIATION && (
                <RemediationPanel threats={results} logs={actionLogs} onRemediate={handleRemediate} />
              )}
              {currentView === View.RESOLVED && (
                <ResolvedPanel results={results} logs={actionLogs} />
              )}
              {currentView === View.CHAT && (
                <div className="max-w-4xl mx-auto">
                  <ChatInterface />
                </div>
              )}
              {currentView === View.PROFILE && (
                <ProfilePanel 
                  profile={userProfile} 
                  stats={{
                    totalScans: results.length,
                    threatsResolved: actionLogs.filter(l => l.action === 'RESOLVE' || l.action === 'QUARANTINE').length
                  }}
                  onSave={handleSaveProfile}
                />
              )}
            </div>
          </div>
        </div>

        {/* Report Modal */}
        {selectedResult && (
          <AnalysisReport 
            result={selectedResult} 
            onClose={() => setSelectedResult(null)} 
          />
        )}
      </main>
    </div>
  );
};

export default App;