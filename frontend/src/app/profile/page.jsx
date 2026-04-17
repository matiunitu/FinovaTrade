"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { User, LayoutDashboard, TrendingUp, TrendingDown, Edit2, Check, X } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ProfilePage() {
  const [userPseudo, setUserPseudo] = useState("");
  const [favorites, setFavorites] = useState([]);
  const [marketData, setMarketData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Edit Name states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    const pseudo = localStorage.getItem('finovatrade_pseudonym');
    const token = localStorage.getItem('finovatrade_token');
    
    if (!pseudo || !token) {
      window.location.href = "/";
      return;
    }
    setUserPseudo(pseudo);

    // Fetch favorites from MongoDB
    const fetchFavs = fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000'}/api/portfolio/favorites`, {
      headers: { 'Authorization': `Bearer ${token}` }
    }).then(r => r.json());

    // Fetch master market data from API
    const fetchMarket = fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000'}/api/market/assets`).then(r => r.json());

    Promise.all([fetchFavs, fetchMarket])
      .then(([favRes, marketRes]) => {
        if (favRes.status === "success") {
          setFavorites(favRes.data);
        }
        if (marketRes.status === "success") {
          // Flatten categories into single array of assets for easy lookup
          const allAssets = [
            ...marketRes.data.Acciones, 
            ...marketRes.data.ETF, 
            ...marketRes.data.Cripto
          ];
          setMarketData(allAssets);
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  if (loading || !marketData) {
    return <div className="h-screen bg-black flex items-center justify-center text-zinc-500 font-bold">Cargando Bóveda Personal...</div>;
  }

  // Filter marketData to only show favorited assets matching the user's symbols
  const favoriteAssetsInfo = marketData.filter(asset => favorites.includes(asset.symbol));

  return (
    <div className="min-h-screen bg-black text-white relative flex flex-col font-sans">
      <div className="absolute inset-0 bg-grid-zinc-800/[0.04] bg-[size:32px_32px]"></div>
      
      {/* HEADER */}
      <div className="relative z-10 flex justify-between items-center p-6 lg:px-12 border-b border-zinc-900 bg-black/50 backdrop-blur-md">
        <div className="flex items-center gap-6">
          <h1 className="text-2xl font-black tracking-tighter text-white">Finova<span className="text-zinc-500">Perfil</span></h1>
          <Link href="/" className="text-zinc-400 hover:text-white flex items-center gap-2 text-sm font-bold bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-full transition-colors">
            <LayoutDashboard size={16} /> Volver al Mercado
          </Link>
        </div>
        
        <div className="flex items-center gap-4 bg-zinc-900 border border-zinc-800 py-2 px-4 rounded-full">
          {isEditing ? (
            <div className="flex items-center gap-2">
              <input 
                type="text" 
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="bg-black border border-zinc-700 text-white rounded px-2 py-1 text-sm outline-none w-28"
                autoFocus
              />
              <button 
                 onClick={async () => {
                   if (!editName) return setIsEditing(false);
                   const token = localStorage.getItem('finovatrade_token');
                   const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000'}/api/auth/profile`, {
                      method: 'PUT',
                      headers: {'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json'},
                      body: JSON.stringify({ pseudonym: editName })
                   }).then(r => r.json());
                   
                   if (res.status === "success") {
                     setUserPseudo(res.pseudonym);
                     localStorage.setItem('finovatrade_pseudonym', res.pseudonym);
                   }
                   setIsEditing(false);
                 }}
                 className="text-emerald-500 hover:text-emerald-400"><Check size={16}/></button>
              <button onClick={() => setIsEditing(false)} className="text-zinc-500 hover:text-red-400"><X size={16}/></button>
            </div>
          ) : (
            <span className="text-sm font-bold flex items-center gap-2">
               <User size={16} /> 
               {userPseudo}
               <button onClick={() => { setEditName(userPseudo); setIsEditing(true); }} className="text-zinc-500 hover:text-white ml-2">
                 <Edit2 size={13} />
               </button>
            </span>
          )}
        </div>
      </div>

      <div className="relative z-10 flex-1 p-8 lg:p-12 max-w-6xl w-full mx-auto">
         <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
            <h2 className="text-5xl font-black tracking-tighter mb-4">Tus Activos Favoritos ⭐</h2>
            <p className="text-zinc-400 text-lg">Monitorea y accede a tus carteras y activos más rentables al instante.</p>
         </motion.div>

         {favoriteAssetsInfo.length === 0 ? (
           <div className="bg-[#09090b] border border-zinc-800/80 rounded-2xl p-16 text-center">
             <h3 className="text-xl font-bold text-zinc-500 mb-2">Bóveda Vacía</h3>
             <p className="text-zinc-600">Aún no tienes activos monitorizados. Ve al mercado y empieza a destacar aquellos que te interesen.</p>
           </div>
         ) : (
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
             {favoriteAssetsInfo.map((asset) => (
                <Link href={`/?asset=${asset.symbol}`} key={asset.symbol}>
                  <motion.div 
                    whileHover={{ y: -5 }}
                    className="bg-[#09090b] border border-zinc-800 rounded-2xl p-6 hover:border-zinc-600 transition-colors cursor-pointer shadow-xl hover:shadow-2xl h-full"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <h3 className="text-2xl font-black text-white">{asset.symbol}</h3>
                        <p className="text-xs text-zinc-500 mt-1">{asset.name}</p>
                      </div>
                      <div className="bg-zinc-900 p-2 rounded-lg border border-zinc-800">
                        ⭐
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-end mt-auto">
                      <p className="text-3xl font-bold tracking-tight text-white mb-0">{formatCurrency(asset.price)}</p>
                      <div className={`text-sm font-bold flex items-center gap-1 ${asset.change >= 0 ? 'text-white' : 'text-zinc-500'}`}>
                        {asset.change >= 0 ? <TrendingUp size={14}/> : <TrendingDown size={14}/>} {Math.abs(asset.change)}%
                      </div>
                    </div>
                  </motion.div>
                </Link>
             ))}
           </div>
         )}
      </div>

    </div>
  );
}
