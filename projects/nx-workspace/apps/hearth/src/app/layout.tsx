import type { Viewport } from 'next';
import './global.css';
import AuthProvider from './providers/auth-provider';
import HomeProvider from './providers/home-provider';
import AppLayout from './components/AppLayout';
import { RootThemeWrapper } from './components/RootThemeWrapper';
import { I18nProvider } from './i18n';
import DemoBanner from './components/DemoBanner';
import FeedbackWidget from './components/FeedbackWidget';
import { IS_DEMO } from '../../libs/demo/demo-mode';

export const metadata = {
  title: 'Home | Hearth',
  description: 'Shared life for homes, communes, and communities.',
};

export const viewport: Viewport = {
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <RootThemeWrapper>
          <AuthProvider>
            <HomeProvider>
              <I18nProvider>
                <AppLayout>{children}</AppLayout>
                {IS_DEMO && <DemoBanner />}
                <FeedbackWidget />
              </I18nProvider>
            </HomeProvider>
          </AuthProvider>
        </RootThemeWrapper>
      </body>
    </html>
  );
}
