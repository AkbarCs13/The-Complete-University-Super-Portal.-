import { cn } from '@/utils/cn';
import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: { value: number; positive: boolean };
  color: 'blue' | 'emerald' | 'purple' | 'amber' | 'rose' | 'cyan';
}

const colorClasses = {
  blue: 'from-blue-500 to-blue-600 shadow-blue-500/25',
  emerald: 'from-emerald-500 to-emerald-600 shadow-emerald-500/25',
  purple: 'from-purple-500 to-purple-600 shadow-purple-500/25',
  amber: 'from-amber-500 to-amber-600 shadow-amber-500/25',
  rose: 'from-rose-500 to-rose-600 shadow-rose-500/25',
  cyan: 'from-cyan-500 to-cyan-600 shadow-cyan-500/25',
};

export function StatsCard({ title, value, icon: Icon, trend, color }: StatsCardProps) {
  return (
    <div className="bg-white/60 dark:bg-slate-800/60 backdrop-blur-xl rounded-2xl p-6 border border-white/20 dark:border-slate-700/50 shadow-xl shadow-black/5 hover:shadow-2xl transition-all duration-300 group">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="text-3xl font-bold text-slate-900 dark:text-white mt-2">{value}</p>
          {trend && (
            <div className="flex items-center gap-1 mt-2">
              <span className={cn(
                'text-sm font-medium',
                trend.positive ? 'text-emerald-600' : 'text-red-600'
              )}>
                {trend.positive ? '+' : ''}{trend.value}%
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">vs last month</span>
            </div>
          )}
        </div>
        <div className={cn(
          'p-3 rounded-xl bg-gradient-to-br shadow-lg',
          colorClasses[color],
          'group-hover:scale-110 transition-transform duration-300'
        )}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}
