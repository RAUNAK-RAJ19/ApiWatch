import { useEffect, useMemo, useState } from 'react';
import {
  Avatar,
  Button,
  FluentProvider,
  Tab,
  TabList,
  Text,
  Toolbar,
  createDarkTheme,
  createLightTheme,
  type BrandVariants,
  type Theme,
} from '@fluentui/react-components';
import {
  DataBarVerticalRegular,
  WeatherMoonRegular,
  WeatherSunnyRegular,
} from '@fluentui/react-icons';
import { MotionConfig, motion } from 'framer-motion';
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';
import { EndpointDetail } from './pages/EndpointDetail';

type ThemePreference = 'system' | 'light' | 'dark';

const brandRamp: BrandVariants = {
  10: '#020305',
  20: '#091126',
  30: '#0E1D42',
  40: '#122A5E',
  50: '#173779',
  60: '#1B4495',
  70: '#2051B1',
  80: '#2563EB',
  90: '#3F75ED',
  100: '#5987EF',
  110: '#7399F2',
  120: '#8DABF4',
  130: '#A7BDF6',
  140: '#C1CFF9',
  150: '#DBE1FB',
  160: '#F5F7FE',
};

function makeTheme(dark: boolean): Theme {
  const base = dark ? createDarkTheme(brandRamp) : createLightTheme(brandRamp);
  return {
    ...base,
    colorBrandBackground: '#2563EB',
    colorBrandBackgroundHover: '#1D4ED8',
    colorBrandForeground1: '#2563EB',
    colorNeutralBackground1: dark ? '#172033' : '#FFFFFF',
    colorNeutralBackground2: dark ? '#202C42' : '#F5F7FB',
    colorNeutralBackground3: dark ? '#25334A' : '#EEF2F8',
    colorNeutralForeground1: dark ? '#F3F6FC' : '#172033',
    colorNeutralForeground2: dark ? '#AFBCD0' : '#64748B',
    colorNeutralStroke1: dark ? '#34445F' : '#DCE3EE',
  };
}

function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const [preference, setPreference] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem('app-theme');
    return saved === 'light' || saved === 'dark' ? saved : 'system';
  });
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const dark = preference === 'system' ? systemDark : preference === 'dark';
  const theme = useMemo(() => makeTheme(dark), [dark]);
  const isDashboard = location.pathname === '/';

  function toggleTheme() {
    const next: ThemePreference = dark ? 'light' : 'dark';
    setPreference(next);
    localStorage.setItem('app-theme', next);
  }

  return (
    <FluentProvider theme={theme} className="app-provider">
      <MotionConfig reducedMotion="user">
        <div className="app-shell" data-theme={dark ? 'dark' : 'light'}>
          <header className="app-header">
            <Toolbar className="header-toolbar">
              <Link to="/" className="brand-lockup" aria-label="APIWatch home">
                <span className="brand-mark"><DataBarVerticalRegular /></span>
                <Text as="span" size={500} weight="semibold">APIWatch</Text>
              </Link>
              <div className="header-spacer" />
              <span className="refresh-indicator">
                <span className="live-dot" /> Monitoring live
              </span>
              <Button
                appearance="subtle"
                icon={dark ? <WeatherSunnyRegular /> : <WeatherMoonRegular />}
                aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
                title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
                onClick={toggleTheme}
              />
              <Avatar name="API Operations" color="brand" size={32} />
            </Toolbar>
          </header>

          <nav className="app-nav" aria-label="Main navigation">
            <TabList
              selectedValue={isDashboard ? 'dashboard' : undefined}
              onTabSelect={() => navigate('/')}
            >
              <Tab value="dashboard" icon={<DataBarVerticalRegular />}>Dashboard</Tab>
            </TabList>
            <div className="nav-meta"><span className="nav-meta-dot" /> Health telemetry active</div>
          </nav>

          <main className="app-main">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            >
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/endpoints/:id" element={<EndpointDetail />} />
                <Route path="*" element={<Dashboard />} />
              </Routes>
            </motion.div>
          </main>
        </div>
      </MotionConfig>
    </FluentProvider>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
