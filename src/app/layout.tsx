import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Detección de Objetos en Video',
  description: 'Analiza videos con AWS Rekognition para detectar objetos y visualizar su uso',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-4">
              <h1 className="text-2xl font-bold text-gray-900">
                🎥 Detección de Objetos en Video
              </h1>
              <p className="text-sm text-gray-600">
                Powered by AWS Rekognition
              </p>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}