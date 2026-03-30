/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  Shield, 
  Search, 
  Activity, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Download, 
  Terminal,
  Globe,
  Zap,
  Menu,
  X,
  ChevronRight,
  LayoutDashboard,
  History,
  Settings
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface PortResult {
  port: number;
  open: boolean;
  service: string;
  risk: string;
}

interface ScanHistory {
  id: string;
  target: string;
  timestamp: string;
  openCount: number;
  riskLevel: 'Low' | 'Medium' | 'High';
}

export default function App() {
  const [target, setTarget] = useState('');
  const [startPort, setStartPort] = useState(1);
  const [endPort, setEndPort] = useState(1024);
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentPort, setCurrentPort] = useState(0);
  const [results, setResults] = useState<PortResult[]>([]);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'settings'>('dashboard');
  
  const resultsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);

    newSocket.on('scan-progress', (data: { progress: number; currentPort: number }) => {
      setProgress(data.progress);
      setCurrentPort(data.currentPort);
    });

    newSocket.on('port-found', (data: PortResult) => {
      setResults((prev) => [...prev, data]);
    });

    newSocket.on('scan-complete', () => {
      setIsScanning(false);
      setProgress(100);
    });

    return () => {
      newSocket.close();
    };
  }, []);

  useEffect(() => {
    if (resultsEndRef.current) {
      resultsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [results]);

  const startScan = () => {
    if (!target) return;
    setResults([]);
    setProgress(0);
    setIsScanning(true);
    socket?.emit('start-scan', { target, startPort, endPort });
  };

  const riskData = useMemo(() => {
    const high = results.filter(r => r.risk === 'Alto risco').length;
    const medium = results.filter(r => r.risk === 'Médio risco').length;
    const low = results.filter(r => r.risk === 'Baixo risco').length;
    return [
      { name: 'Alto', value: high, color: '#ef4444' },
      { name: 'Médio', value: medium, color: '#f59e0b' },
      { name: 'Baixo', value: low, color: '#10b981' },
    ];
  }, [results]);

  const chartData = useMemo(() => {
    return results.slice(-10).map(r => ({
      port: r.port,
      risk: r.risk === 'Alto risco' ? 3 : r.risk === 'Médio risco' ? 2 : 1
    }));
  }, [results]);

  const downloadReport = () => {
    const content = `CyberScan Pro - Security Report\n` +
      `====================================\n` +
      `Target: ${target}\n` +
      `Ports Scanned: ${startPort} - ${endPort}\n` +
      `Timestamp: ${new Date().toLocaleString()}\n\n` +
      `Open Ports Found:\n` +
      results.map(r => `- Port ${r.port}: ${r.service} (${r.risk})`).join('\n');

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cyberscan_report_${target.replace(/[^a-z0-9]/gi, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col fixed left-0 top-0 bottom-0 w-64 bg-[#09090b] border-r border-zinc-800/50 z-50">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
            <Shield className="text-black w-6 h-6" />
          </div>
          <span className="font-bold text-xl tracking-tight">CyberScan<span className="text-emerald-500">Pro</span></span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
              activeTab === 'dashboard' ? "bg-emerald-500/10 text-emerald-500" : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50"
            )}
          >
            <LayoutDashboard size={20} />
            <span className="font-medium">Dashboard</span>
          </button>
          <button 
            onClick={() => setActiveTab('history')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
              activeTab === 'history' ? "bg-emerald-500/10 text-emerald-500" : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50"
            )}
          >
            <History size={20} />
            <span className="font-medium">History</span>
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
              activeTab === 'settings' ? "bg-emerald-500/10 text-emerald-500" : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50"
            )}
          >
            <Settings size={20} />
            <span className="font-medium">Settings</span>
          </button>
        </nav>

        <div className="p-6 border-t border-zinc-800/50">
          <div className="bg-zinc-900/50 rounded-xl p-4 border border-zinc-800/50">
            <div className="flex items-center gap-2 text-xs text-zinc-500 mb-2 uppercase tracking-wider font-semibold">
              <Activity size={12} className="text-emerald-500" />
              System Status
            </div>
            <div className="text-sm font-medium text-zinc-300">Engine v2.4.0</div>
            <div className="text-[10px] text-emerald-500/70 mt-1 flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Connected to Node
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-[#09090b]/80 backdrop-blur-md border-b border-zinc-800/50 z-50 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="text-emerald-500 w-6 h-6" />
          <span className="font-bold text-lg">CyberScan<span className="text-emerald-500">Pro</span></span>
        </div>
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="p-2 text-zinc-400 hover:text-zinc-100"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 bg-[#09090b] z-[60] pt-20 px-6">
          <nav className="space-y-4">
            <button 
              onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }}
              className="w-full flex items-center gap-4 text-2xl font-bold py-4 border-b border-zinc-800/50"
            >
              <LayoutDashboard size={28} className="text-emerald-500" />
              Dashboard
            </button>
            <button 
              onClick={() => { setActiveTab('history'); setIsMobileMenuOpen(false); }}
              className="w-full flex items-center gap-4 text-2xl font-bold py-4 border-b border-zinc-800/50"
            >
              <History size={28} className="text-emerald-500" />
              History
            </button>
            <button 
              onClick={() => { setActiveTab('settings'); setIsMobileMenuOpen(false); }}
              className="w-full flex items-center gap-4 text-2xl font-bold py-4 border-b border-zinc-800/50"
            >
              <Settings size={28} className="text-emerald-500" />
              Settings
            </button>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="lg:ml-64 pt-20 lg:pt-0 p-4 lg:p-10 min-h-screen">
        <div className="max-w-6xl mx-auto space-y-8">
          
          {/* Hero / Input Section */}
          <section className="relative overflow-hidden rounded-3xl bg-zinc-900/40 border border-zinc-800/50 p-6 lg:p-10">
            <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full" />
            
            <div className="relative z-10">
              <h1 className="text-3xl lg:text-4xl font-bold tracking-tight mb-2">Network Analysis</h1>
              <p className="text-zinc-400 mb-8 max-w-xl">Perform deep port inspection and vulnerability mapping for any IP or domain target.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6 relative">
                  <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={20} />
                  <input 
                    type="text" 
                    placeholder="Domain or IP (e.g. google.com)" 
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                  />
                </div>
                <div className="md:col-span-2">
                  <input 
                    type="number" 
                    placeholder="Start" 
                    value={startPort}
                    onChange={(e) => setStartPort(parseInt(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 px-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                  />
                </div>
                <div className="md:col-span-2">
                  <input 
                    type="number" 
                    placeholder="End" 
                    value={endPort}
                    onChange={(e) => setEndPort(parseInt(e.target.value))}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-2xl py-4 px-4 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                  />
                </div>
                <div className="md:col-span-2">
                  <button 
                    onClick={startScan}
                    disabled={isScanning || !target}
                    className={cn(
                      "w-full h-full rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95",
                      isScanning ? "bg-zinc-800 text-zinc-500 cursor-not-allowed" : "bg-emerald-500 text-black hover:bg-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                    )}
                  >
                    {isScanning ? <Zap className="animate-pulse" size={20} /> : <Search size={20} />}
                    {isScanning ? 'Scanning...' : 'Scan'}
                  </button>
                </div>
              </div>

              {isScanning && (
                <div className="mt-8 space-y-3">
                  <div className="flex justify-between text-sm font-medium">
                    <span className="text-emerald-500 flex items-center gap-2">
                      <Activity size={16} className="animate-spin" />
                      Inspecting Port {currentPort}
                    </span>
                    <span className="text-zinc-500">{progress}% Complete</span>
                  </div>
                  <div className="h-2 w-full bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                    <div 
                      className="h-full bg-emerald-500 transition-all duration-300 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Dashboard Stats */}
          {results.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-3xl p-6 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-zinc-500 text-sm font-semibold uppercase tracking-wider">Open Ports</span>
                  <CheckCircle2 className="text-emerald-500" size={20} />
                </div>
                <div className="text-5xl font-bold">{results.length}</div>
                <div className="text-xs text-zinc-500 mt-2">Detected active services</div>
              </div>
              
              <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-3xl p-6 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-zinc-500 text-sm font-semibold uppercase tracking-wider">High Risk</span>
                  <AlertTriangle className="text-rose-500" size={20} />
                </div>
                <div className="text-5xl font-bold text-rose-500">
                  {results.filter(r => r.risk === 'Alto risco').length}
                </div>
                <div className="text-xs text-zinc-500 mt-2">Critical vulnerabilities found</div>
              </div>

              <div className="bg-zinc-900/40 border border-zinc-800/50 rounded-3xl p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-zinc-500 text-sm font-semibold uppercase tracking-wider">Risk Profile</span>
                  <Activity className="text-amber-500" size={20} />
                </div>
                <div className="h-24 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={riskData}>
                      <Bar dataKey="value">
                        {riskData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* Results Table */}
          <section className="bg-zinc-900/40 border border-zinc-800/50 rounded-3xl overflow-hidden">
            <div className="p-6 border-b border-zinc-800/50 flex items-center justify-between bg-zinc-900/20">
              <div className="flex items-center gap-3">
                <Terminal size={20} className="text-emerald-500" />
                <h2 className="text-xl font-bold">Live Results</h2>
              </div>
              {results.length > 0 && (
                <button 
                  onClick={downloadReport}
                  className="flex items-center gap-2 text-sm font-semibold text-zinc-400 hover:text-emerald-500 transition-colors"
                >
                  <Download size={16} />
                  Export Report
                </button>
              )}
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-950/50 text-zinc-500 text-[10px] uppercase tracking-[0.2em] font-bold">
                    <th className="px-6 py-4">Port</th>
                    <th className="px-6 py-4">Service</th>
                    <th className="px-6 py-4">Risk Level</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/30">
                  {results.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-20 text-center text-zinc-600 italic">
                        {isScanning ? 'Waiting for results...' : 'No scan active. Enter a target to begin.'}
                      </td>
                    </tr>
                  ) : (
                    results.map((res, i) => (
                      <tr key={i} className="hover:bg-zinc-800/20 transition-colors group">
                        <td className="px-6 py-4 font-mono text-emerald-500 font-bold">{res.port}</td>
                        <td className="px-6 py-4 font-medium">{res.service}</td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                            res.risk === 'Alto risco' ? "bg-rose-500/10 text-rose-500 border border-rose-500/20" :
                            res.risk === 'Médio risco' ? "bg-amber-500/10 text-amber-500 border border-amber-500/20" :
                            "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                          )}>
                            <span className={cn(
                              "w-1.5 h-1.5 rounded-full",
                              res.risk === 'Alto risco' ? "bg-rose-500" :
                              res.risk === 'Médio risco' ? "bg-amber-500" :
                              "bg-emerald-500"
                            )} />
                            {res.risk}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-emerald-500 text-xs font-bold">
                            <Activity size={12} className="animate-pulse" />
                            OPEN
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                  <tr ref={resultsEndRef}><td colSpan={4} /></tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Footer Info */}
          <footer className="pt-10 pb-20 lg:pb-10 border-t border-zinc-800/50 flex flex-col md:flex-row items-center justify-between gap-6 text-zinc-500 text-sm">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <Clock size={16} />
                Last Scan: {results.length > 0 ? new Date().toLocaleTimeString() : 'Never'}
              </div>
              <div className="flex items-center gap-2">
                <Activity size={16} />
                Engine: Stable
              </div>
            </div>
            <div className="flex items-center gap-2">
              Developed by <span className="text-zinc-300 font-bold">Viktor Scalisse</span>
            </div>
          </footer>
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#09090b]/80 backdrop-blur-md border-t border-zinc-800/50 z-50 flex items-center justify-around px-6">
        <button 
          onClick={() => setActiveTab('dashboard')}
          className={cn("p-2 transition-colors", activeTab === 'dashboard' ? "text-emerald-500" : "text-zinc-500")}
        >
          <LayoutDashboard size={24} />
        </button>
        <button 
          onClick={() => setActiveTab('history')}
          className={cn("p-2 transition-colors", activeTab === 'history' ? "text-emerald-500" : "text-zinc-500")}
        >
          <History size={24} />
        </button>
        <button 
          onClick={() => setActiveTab('settings')}
          className={cn("p-2 transition-colors", activeTab === 'settings' ? "text-emerald-500" : "text-zinc-500")}
        >
          <Settings size={24} />
        </button>
      </nav>
    </div>
  );
}
