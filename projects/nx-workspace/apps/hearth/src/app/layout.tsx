import type { Viewport } from 'next';
import './global.css';
import AuthProvider from './providers/auth-provider';
import HomeProvider from './providers/home-provider';
import AppLayout from './components/AppLayout';
import { RootThemeWrapper } from './components/RootThemeWrapper';
import { I18nProvider } from './i18n';
import DemoBanner from './components/DemoBanner';
import FeedbackProvider from './components/FeedbackProvider';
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
                <FeedbackProvider>
                  <AppLayout>{children}</AppLayout>
                </FeedbackProvider>
                {IS_DEMO && <DemoBanner />}
              </I18nProvider>
            </HomeProvider>
          </AuthProvider>
        </RootThemeWrapper>
      </body>
    </html>
  );
}
