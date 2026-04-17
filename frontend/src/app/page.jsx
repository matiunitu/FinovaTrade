"use client";
import React, { useState, useEffect } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts';
import { Search, TrendingUp, TrendingDown, Activity, Wallet, ChevronRight, BarChart3, User, LogOut, BarChart2, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import LoginModal from '../components/LoginModal';

const ASSET_CATEGORIES = ["Acciones", "ETF", "Cripto"];
const TIME_RANGES = ["1D", "1W", "1M", "1Y"];

export default function Dashboard() {
  const [activeCategory, setActiveCategory] = useState("Acciones");
  const [marketData, setMarketData] = useState(null);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  
  // History & Chart States
  const [timeRange, setTimeRange] = useState("1Y");
  const [chartData, setChartData] = useState([]);
  const [loadingChart, setLoadingChart] = useState(false);
  const [errorObj, setErrorObj] = useState(null);

  // Login & Context States
  const [showLogin, setShowLogin] = useState(false);
  const [userPseudo, setUserPseudo] = useState("");
  const [userFavorites, setUserFavorites] = useState([]);

  // Cargar usuario y favoritos al iniciar
  const fetchFavorites = (token) => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000'}/api/portfolio/favorites`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(r => r.json())
    .then(json => {
      if (json.status === "success") setUserFavorites(json.data);
    }).catch(e => console.error(e));
  };

  useEffect(() => {
    const cachedPseudo = localStorage.getItem('finovatrade_pseudonym');
    const token = localStorage.getItem('finovatrade_token');
    if (cachedPseudo && token) {
      setUserPseudo(cachedPseudo);
      fetchFavorites(token);
    }

    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000'}/api/market/assets`)
      .then(res => res.json())
      .then(json => {
        if (json.status === "success") {
          setMarketData(json.data);
          
          // Revisa si hay un '?asset=AAPL' en la URL
          const params = new URLSearchParams(window.location.search);
          const urlAsset = params.get("asset");
          let initialAsset = json.data["Acciones"][0];
          
          if (urlAsset) {
            const allAssets = [...json.data.Acciones, ...json.data.ETF, ...json.data.Cripto];
            const foundReq = allAssets.find(a => a.symbol === urlAsset);
            if (foundReq) {
              initialAsset = foundReq;
              // Ajustar Categoria si cargó de otra
              if (json.data.ETF.find(a => a.symbol === urlAsset)) setActiveCategory("ETF");
              if (json.data.Cripto.find(a => a.symbol === urlAsset)) setActiveCategory("Cripto");
            }
          }
          
          setSelectedAsset(initialAsset);
        } else {
          setErrorObj(`Error del servidor: ${json.message}`);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error("Error al conectar con la API de Python:", err);
        setErrorObj("No se pudo conectar al Backend local (Puerto 5000). Asegúrate de que Python está corriendo.");
        setLoading(false);
      });
  }, []);

  // Fetch granular history when Time Range or Selected Asset changes
  useEffect(() => {
    if (!selectedAsset) return;
    setLoadingChart(true);
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000'}/api/market/history/$\{selectedAsset.symbol}?range=$\{timeRange}`)
      .then(res => res.json())
      .then(json => {
        if (json.status === "success" && Array.isArray(json.data)) {
          setChartData(json.data);
        } else {
          setChartData([]);
        }
        setLoadingChart(false);
      })
      .catch(err => {
        console.error("Error fetching history:", err);
        setChartData([]);
        setLoadingChart(false);
      });
  }, [selectedAsset, timeRange]);

  const toggleFavorite = async () => {
    if (!userPseudo || !selectedAsset) {
      setShowLogin(true);
      return;
    }
    
    const token = localStorage.getItem('finovatrade_token');
    const isFavorited = userFavorites.includes(selectedAsset.symbol);
    const method = isFavorited ? 'DELETE' : 'POST';
    const url = isFavorited 
      ? `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000'}/api/portfolio/favorites/$\{selectedAsset.symbol}`
      : `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000'}/api/portfolio/favorites`;

    try {
      const res = await fetch(url, {
        method,
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: isFavorited ? null : JSON.stringify({ symbol: selectedAsset.symbol })
      });
      const data = await res.json();
      if (data.status === "success") {
        fetchFavorites(token); // Refresca lista instantáneamente
      }
    } catch(err) { console.error(err); }
  };

  if (errorObj) {
    return (
      <div className="h-screen w-full bg-black flex flex-col items-center justify-center text-red-500">
        <Activity size={50} className="mb-4 text-red-500" />
        <h2 className="text-xl font-bold tracking-widest text-center mb-2">ERROR DE SINCRONIZACIÓN</h2>
        <p className="max-w-md text-center text-zinc-400">{errorObj}</p>
        <button onClick={() => window.location.reload()} className="mt-6 border border-zinc-700 px-6 py-2 rounded-md text-white hover:bg-zinc-800 transition">Reintentar</button>
      </div>
    );
  }

  if (loading || !marketData || !selectedAsset) {
    return (
      <div className="h-screen w-full bg-black flex flex-col items-center justify-center text-zinc-100">
        <Activity size={50} className="animate-bounce mb-4 text-zinc-400" />
        <h2 className="text-xl font-bold tracking-widest text-center">
          SINCRONIZANDO MERCADO...
        </h2>
      </div>
    );
  }

  const filteredAssets = marketData[activeCategory].filter(asset => 
    asset.symbol.toLowerCase().includes(searchQuery.toLowerCase()) || 
    asset.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  // Stats calculate using real highly-granular fetched data if available
  const currentHistory = chartData.length > 0 ? chartData : selectedAsset.history;
  const periodHigh = Math.max(...currentHistory.map(d => d.price));
  const periodLow = Math.min(...currentHistory.map(d => d.price));
  const averageVolume = currentHistory.reduce((acc, d) => acc + d.volume, 0) / (currentHistory.length || 1);

  const isPositive = selectedAsset.change >= 0;
  
  // High Contrast Monochrome Palette
  const brandColor = isPositive ? '#ffffff' : '#71717a'; // White vs Zinc-500

  return (
    <div className="flex h-full w-full bg-black text-zinc-100 selection:bg-zinc-800 font-sans">
      
      {/* BARRA LATERAL (Listado de Activos) */}
      <div className="w-80 bg-[#09090b] border-r border-zinc-800/80 flex flex-col z-10 shadow-2xl">
        <div className="p-6 pb-2">
          <div className="flex items-center gap-3 mb-8">
             <div className="bg-white p-2 rounded-lg shadow-lg">
               <BarChart2 size={22} className="text-black" />
             </div>
             <h1 className="text-2xl font-black text-white tracking-tighter">FinovaTrade</h1>
          </div>

          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
            <input 
              type="text" 
              placeholder="Buscar símbolo..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#18181b] border border-zinc-800 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-zinc-500 transition-colors placeholder:text-zinc-500 text-white"
            />
          </div>

          <div className="flex bg-[#18181b] p-1 rounded-lg mb-4">
            {ASSET_CATEGORIES.map(cat => (
              <button 
                key={cat}
                onClick={() => { setActiveCategory(cat); setSearchQuery(""); }}
                className={`flex-1 text-sm py-1.5 rounded-md font-bold transition-all duration-300 ${activeCategory === cat ? 'bg-zinc-800 text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-1.5 mt-2 custom-scrollbar">
          {filteredAssets.map((asset) => (
            <motion.div 
              key={asset.symbol}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => setSelectedAsset(asset)}
              className={`p-3 rounded-lg cursor-pointer border transition-all duration-300 flex items-center justify-between
                ${selectedAsset.symbol === asset.symbol 
                  ? 'bg-zinc-800/80 border-zinc-600 shadow-md' 
                  : 'bg-transparent border-transparent hover:bg-zinc-900'}`}
            >
              <div>
                <h3 className="font-bold text-white flex items-center gap-2 text-[15px]">
                  {asset.symbol}
                </h3>
                <p className="text-xs text-zinc-500 truncate w-24">{asset.name}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-white tracking-tight">{formatCurrency(asset.price)}</p>
                <div className={`text-xs font-bold flex items-center justify-end gap-1 px-1.5 rounded py-0.5 mt-1 ${asset.change >= 0 ? 'bg-zinc-800 text-white' : 'bg-zinc-900 text-zinc-400'}`}>
                  {asset.change >= 0 ? <TrendingUp size={12}/> : <TrendingDown size={12}/>}
                  {Math.abs(asset.change)}%
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* PANEL PRINCIPAL */}
      <div className="flex-1 overflow-y-auto relative bg-black">
        <div className="absolute inset-0 bg-grid-zinc-800/[0.04] bg-[size:32px_32px]"></div>

        {/* ENCABEZADO Y LOGIN SUPERIOR */}
        <div className="absolute top-4 right-8 z-50">
          {userPseudo ? (
            <div className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 py-2 px-4 rounded-full shadow-lg">
              <Link href="/profile" className="text-sm font-bold flex items-center gap-2 hover:text-white text-zinc-300 transition-colors mr-2">
                <User size={16} /> Perfil: {userPseudo}
              </Link>
              <div className="w-px h-4 bg-zinc-700"></div>
              <button 
                onClick={() => { localStorage.clear(); setUserPseudo(""); setUserFavorites([]); }}
                className="text-xs text-zinc-500 hover:text-zinc-300 transition"
                title="Cerrar Sesión"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => setShowLogin(true)}
              className="flex items-center gap-2 text-sm font-bold bg-white text-black border border-white py-2 px-6 rounded-full hover:bg-zinc-300 transition-all duration-300 shadow-xl"
            >
              <User size={16} /> Entrar
            </button>
          )}
        </div>

        <div className="p-8 lg:p-12 max-w-7xl mx-auto relative z-10 pt-20">
          <AnimatePresence mode="wait">
            <motion.div 
              key={selectedAsset.symbol}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              
              {/* Encabezado Principal */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <span className="bg-zinc-900 text-zinc-300 text-xs font-bold px-3 py-1 rounded-md uppercase tracking-widest border border-zinc-800">
                      {activeCategory}
                    </span>
                    <h2 className="text-4xl md:text-6xl font-black text-white tracking-tighter">{selectedAsset.symbol}</h2>
                  </div>
                  <p className="text-zinc-500 text-xl font-medium tracking-tight">{selectedAsset.name}</p>
                </div>

                <div className="text-left md:text-right">
                  <p className="text-5xl md:text-6xl font-bold text-white tracking-tighter mb-3">
                    {formatCurrency(selectedAsset.price)}
                  </p>
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-bold ${isPositive ? 'bg-zinc-800 text-white' : 'bg-transparent border border-zinc-800 text-zinc-400'}`}>
                    {isPositive ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                    {isPositive ? '+' : ''}{selectedAsset.change}% Hoy
                  </div>
                </div>
              </div>

              {/* Contenedor Principal: Gráfico & Historial */}
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
                
                {/* Gráfico */}
                <div className="lg:col-span-3 bg-[#09090b] border border-zinc-800/80 rounded-2xl p-6 relative overflow-hidden">
                  
                  <div className="flex justify-between items-center mb-6 relative z-10">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <BarChart3 className="text-zinc-400" />
                      Evolución del Precio
                    </h3>
                    
                    {/* Botones de Tiempo Estilo TradingView */}
                    <div className="flex bg-[#18181b] p-1 rounded-lg border border-zinc-800">
                      {TIME_RANGES.map(t => (
                         <button 
                           key={t}
                           onClick={() => setTimeRange(t)}
                           className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${timeRange === t ? 'bg-white text-black shadow-sm' : 'text-zinc-500 hover:text-zinc-300'}`}
                         >
                           {t}
                         </button>
                      ))}
                    </div>
                  </div>

                  <div className="h-[420px] w-full relative z-10">
                    {loadingChart ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-[#09090b]/80 z-20 backdrop-blur-sm">
                        <Activity className="animate-spin text-white" size={32} />
                      </div>
                    ) : null}
                    
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={brandColor} stopOpacity={0.15}/>
                            <stop offset="95%" stopColor={brandColor} stopOpacity={0.0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
                        <XAxis dataKey="name" stroke="#52525b" tick={{fill: '#52525b', fontSize: 11, fontWeight: 'bold'}} tickLine={false} axisLine={false} minTickGap={30} />
                        <YAxis stroke="#52525b" tick={{fill: '#52525b', fontSize: 11, fontWeight: 'bold'}} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} domain={['auto', 'auto']} />
                        <RechartsTooltip 
                          contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '12px', color: '#fff', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)' }}
                          itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                          formatter={(value) => [formatCurrency(value), "Precio"]}
                          labelStyle={{ color: '#a1a1aa', fontWeight: 'bold', marginBottom: '4px' }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="price" 
                          stroke={brandColor} 
                          strokeWidth={2.5}
                          fillOpacity={1} 
                          fill="url(#colorPrice)" 
                          activeDot={{ r: 6, fill: '#000', stroke: brandColor, strokeWidth: 2 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Panel lateral derecho (Métricas Monocromaticas) */}
                <div className="flex flex-col gap-4">
                  <div className="bg-[#09090b] border border-zinc-800/80 rounded-2xl p-5 flex-1 hover:border-zinc-700 transition-all flex flex-col justify-center">
                    <div className="flex items-center gap-3 text-zinc-400 mb-2">
                      <TrendingUp size={18} className="text-white" />
                      <span className="text-xs font-bold uppercase tracking-wider">Máximo ({timeRange})</span>
                    </div>
                    <p className="text-2xl font-black text-white">{formatCurrency(periodHigh)}</p>
                  </div>

                  <div className="bg-[#09090b] border border-zinc-800/80 rounded-2xl p-5 flex-1 hover:border-zinc-700 transition-all flex flex-col justify-center">
                    <div className="flex items-center gap-3 text-zinc-400 mb-2">
                      <TrendingDown size={18} className="text-zinc-500" />
                      <span className="text-xs font-bold uppercase tracking-wider">Mínimo ({timeRange})</span>
                    </div>
                    <p className="text-2xl font-black text-white">{formatCurrency(periodLow)}</p>
                  </div>

                  <div className="bg-[#09090b] border border-zinc-800/80 rounded-2xl p-5 flex-1 hover:border-zinc-700 transition-all flex flex-col justify-center">
                    <div className="flex items-center gap-3 text-zinc-400 mb-2">
                      <Activity size={18} className="text-white" />
                      <span className="text-xs font-bold uppercase tracking-wider">Volumen Promedio</span>
                    </div>
                    <p className="text-2xl font-black text-white">{averageVolume ? new Intl.NumberFormat('en-US', { notation: "compact", compactDisplay: "short" }).format(averageVolume) : 'N/A'}</p>
                  </div>
                  
                  {/* Call to Action - Favoritos Pronto */}
                  <div 
                    onClick={toggleFavorite}
                    className={`mt-2 p-[1px] rounded-2xl cursor-pointer transition-colors ${userFavorites.includes(selectedAsset.symbol) ? 'bg-zinc-600' : 'bg-zinc-800 hover:bg-zinc-700'}`}>
                    <div className="bg-black rounded-2xl p-5 h-full flex flex-col items-center justify-center text-center group">
                      {userFavorites.includes(selectedAsset.symbol) ? (
                        <Star size={24} className="text-white mb-2 fill-white group-hover:scale-110 transition-transform" />
                      ) : (
                        <Wallet size={24} className="text-white mb-2 group-hover:scale-110 transition-transform" />
                      )}
                      
                      <p className="text-white font-bold inline-flex items-center gap-1 text-sm tracking-tight">
                        {userFavorites.includes(selectedAsset.symbol) 
                          ? "Quitar de Favoritos" 
                          : (!userPseudo ? "Loguéate para Favoritos" : "Añadir a Favoritos")
                        } 
                      </p>
                    </div>
                  </div>
                </div>

              </div>

            </motion.div>
          </AnimatePresence>

        </div>
      </div>

      <LoginModal 
        isOpen={showLogin} 
        onClose={() => setShowLogin(false)} 
        onLoginSuccess={(pseudo) => setUserPseudo(pseudo)} 
      />
    </div>
  );
}
