import React, { useState, useEffect } from 'react';
import DashboardChart from '../components/DashboardChart';

// Un componente de ejemplo super rápido para visualizar
export default function Dashboard() {
  const [marketData, setMarketData] = useState({
    AAPL: 149.2,
    SPY: 390.5,
    BTC: 28450.0
  });

  // Simulador de precios tipo "Casi tiempo real" cada 30 segundos
  useEffect(() => {
    const interval = setInterval(() => {
      setMarketData(prev => ({
        AAPL: prev.AAPL + (Math.random() - 0.5),
        SPY: prev.SPY + (Math.random() * 2 - 1),
        BTC: prev.BTC + (Math.random() * 50 - 25)
      }));
    }, 30000); // 30 segundos

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <header className="mb-10">
        <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
          Financial Dashboard
        </h1>
        <p className="text-gray-400 mt-2">Visión general del mercado e inversiones</p>
      </header>

      {/* Market Ticker */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {Object.entries(marketData).map(([symbol, price]) => (
          <div key={symbol} className="bg-gray-800 p-6 rounded-xl border border-gray-700 shadow-md transform hover:scale-105 transition-transform duration-300">
            <h2 className="text-xl font-bold">{symbol}</h2>
            <p className="text-3xl font-semibold mt-2 text-emerald-400">
              ${price.toFixed(2)}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2">
          <DashboardChart symbol="AAPL" />
        </div>
        
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
          <h2 className="text-2xl font-bold mb-4">Feed Anónimo</h2>
          <div className="space-y-4">
            <div className="bg-gray-700 p-4 rounded-lg">
              <p className="text-sm">"Creo que la fed no bajará los tipos pronto. Estoy comprando SPY."</p>
              <div className="flex justify-between items-center mt-3 text-xs text-gray-400">
                <span>Hace 5 min</span>
                <span>👍 12</span>
              </div>
            </div>
            <div className="bg-gray-700 p-4 rounded-lg">
              <p className="text-sm">"Alguien más teniendo problemas con el P&L de BTC?"</p>
              <div className="flex justify-between items-center mt-3 text-xs text-gray-400">
                <span>Hace 12 min</span>
                <span>👍 3</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
