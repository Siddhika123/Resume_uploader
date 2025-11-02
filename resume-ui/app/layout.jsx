import { AuthProvider } from '../src/contexts/AuthContext';
import { ThemeProvider } from '../src/contexts/ThemeContext';
import ClientLayout from './ClientLayout';
import Script from 'next/script';
import '../src/index.css';
import '../src/App.css';
import '../src/temp-styles.css';

export const metadata = {
  title: 'Resume Manager',
  description: 'Manage and upload your resumes',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Script 
          src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js" 
          strategy="beforeInteractive"
        />
        <Script 
          id="pdf-worker-config"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined') {
                window.addEventListener('load', function() {
                  if (window.pdfjsLib) {
                    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                  }
                });
              }
            `
          }}
        />
        <ThemeProvider>
          <AuthProvider>
            <ClientLayout>
              {children}
            </ClientLayout>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

