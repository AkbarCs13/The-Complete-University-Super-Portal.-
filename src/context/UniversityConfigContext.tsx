import { createContext, useContext, useState, ReactNode } from 'react';
import { UniversityConfig } from '@/types';

interface UniversityConfigContextType {
  config: UniversityConfig;
  updateConfig: (data: Partial<UniversityConfig>) => void;
}

const defaultConfig: UniversityConfig = {
  name: 'University of Sindh',
  shortName: 'UoS',
  tagline: 'Excellence in Education Since 1951',
  logo: '',
  primaryColor: '#2563eb',
  secondaryColor: '#6366f1',
  address: 'Jamshoro, Sindh, Pakistan',
  phone: '+92-22-9271181',
  email: 'info@usindh.edu.pk',
  website: 'www.usindh.edu.pk',
  establishedYear: 1951,
  currentAcademicYear: '2026-2027',
  currentSemester: 'Spring',
};

const UniversityConfigContext = createContext<UniversityConfigContextType | undefined>(undefined);

export function UniversityConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<UniversityConfig>(() => {
    const saved = localStorage.getItem('university_config');
    return saved ? { ...defaultConfig, ...JSON.parse(saved) } : defaultConfig;
  });

  const updateConfig = (data: Partial<UniversityConfig>) => {
    const newConfig = { ...config, ...data };
    setConfig(newConfig);
    localStorage.setItem('university_config', JSON.stringify(newConfig));
  };

  return (
    <UniversityConfigContext.Provider value={{ config, updateConfig }}>
      {children}
    </UniversityConfigContext.Provider>
  );
}

export function useUniversityConfig() {
  const context = useContext(UniversityConfigContext);
  if (!context) {
    throw new Error('useUniversityConfig must be used within UniversityConfigProvider');
  }
  return context;
}
