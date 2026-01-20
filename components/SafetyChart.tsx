import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const SafetyChart: React.FC = () => {
  const data = useMemo(() => {
    const currentHour = new Date().getHours();
    const result = [];
    
    // Generate data for the next 5 hours
    for (let i = 0; i < 6; i++) {
        const h = (currentHour + i) % 24;
        const hourLabel = `${h}:00`;
        
        // Simulate score: Night (20-05) is lower, Day is higher
        let baseScore = 90;
        if (h >= 20 || h <= 5) baseScore = 55;
        else if (h >= 18) baseScore = 75;
        
        // Add some random variation
        const score = Math.min(100, Math.max(0, baseScore + Math.floor(Math.random() * 15 - 5)));
        
        result.push({ time: hourLabel, score });
    }
    return result;
  }, []);

  return (
    <div className="h-56 w-full bg-white dark:bg-dark-800 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-dark-700">
      <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 mb-6 uppercase tracking-wider">Area Safety Forecast (Next 5 Hrs)</h3>
      <div className="h-32 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" strokeOpacity={0.2} />
            <XAxis 
                dataKey="time" 
                axisLine={false} 
                tickLine={false} 
                tick={{fontSize: 10, fill: '#9ca3af', fontWeight: 500}} 
                dy={10}
            />
            <YAxis hide domain={[0, 100]} />
            <Tooltip 
              contentStyle={{ 
                  borderRadius: '12px', 
                  border: 'none', 
                  backgroundColor: '#1e293b', 
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  color: '#fff' 
              }}
              itemStyle={{ color: '#818cf8', fontWeight: 600 }}
              cursor={{stroke: '#6366f1', strokeWidth: 1, strokeDasharray: '4 4'}}
            />
            <Area 
                type="monotone" 
                dataKey="score" 
                stroke="#6366f1" 
                strokeWidth={3} 
                fillOpacity={1} 
                fill="url(#colorScore)" 
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};