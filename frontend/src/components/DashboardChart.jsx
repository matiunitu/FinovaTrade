import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const data = [
  { time: '09:30', price: 145.2 },
  { time: '10:00', price: 146.5 },
  { time: '10:30', price: 146.1 },
  { time: '11:00', price: 147.8 },
  { time: '11:30', price: 148.0 },
  { time: '12:00', price: 147.4 },
  { time: '12:30', price: 148.9 },
  { time: '13:00', price: 149.2 }
];

export default function DashboardChart({ symbol = "AAPL" }) {
  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg w-full h-[400px]">
      <h3 className="text-white text-xl mb-4 font-semibold">{symbol} - Intraday Performance</h3>
      <ResponsiveContainer width="100%" height="80%">
        <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
          <XAxis dataKey="time" stroke="#9CA3AF" />
          <YAxis stroke="#9CA3AF" domain={['dataMin - 1', 'dataMax + 1']} />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
          />
          <Line 
            type="monotone" 
            dataKey="price" 
            stroke="#10B981" 
            strokeWidth={3} 
            dot={false}
            activeDot={{ r: 8 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
