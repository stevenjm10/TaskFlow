import './globals.css';
import Providers from './providers';

export const metadata = {
  title: { default: 'TaskFlow', template: '%s · TaskFlow' },
  description: 'Project management web application',
};

export const viewport = { width: 'device-width', initialScale: 1 };

// Applies the saved theme before the first paint (avoids a light/dark flash).
const themeScript = `try{var s=JSON.parse(localStorage.getItem('taskflow-ui'));if(s&&s.state&&s.state.theme==='dark')document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-black">
          Skip to main content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
