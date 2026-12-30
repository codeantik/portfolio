import { preload } from 'react-dom';
import { Grenze, Grenze_Gotisch } from 'next/font/google';
import Footer from './components/footer';
import AnimeStage from './components/helper/anime-stage';
import Eclipse from './components/helper/eclipse';
import Secrets from './components/helper/secrets';
import MotionRoot from './components/helper/motion-root';
import Lantern from './components/helper/lantern';
import { recovery } from './components/helper/recover';
import ScrollToTop from './components/helper/scroll-to-top';
import Navbar from './components/navbar';
import { SITE } from '@/utils/site';
import { still } from '@/utils/still';
import './css/globals.css';

const text = Grenze({ subsets: ['latin'], weight: ['400', '600'] });
const gotisch = Grenze_Gotisch({ subsets: ['latin'], variable: '--font-gotisch' });

const title = 'Ankit Singh (codeantik) | Lead Full Stack AI Engineer';
const description = 'Portfolio of Ankit Singh (codeantik), Lead Full Stack AI Engineer. Production LLM agents and RAG with TypeScript and Python, plus live projects you can try.';

export const metadata = {
  metadataBase: new URL(SITE),
  title: { default: title, template: '%s | Ankit Singh' },
  description,
  applicationName: 'Ankit Singh',
  other: { 'google-adsense-account': 'ca-pub-5512892550897636' },
  authors: [{ name: 'Ankit Singh', url: SITE }],
  creator: 'Ankit Singh',
  publisher: 'Ankit Singh',
  category: 'technology',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  openGraph: { type: 'profile', firstName: 'Ankit', lastName: 'Singh', username: 'codeantik', siteName: 'codeantik', locale: 'en_US', url: '/', title, description },
  twitter: { card: 'summary_large_image', title, description },
  formatDetection: { telephone: false },
};

export const viewport = { themeColor: '#150c18', colorScheme: 'dark' };

export default function RootLayout({ children }) {
  preload(still.src, { as: 'image', imageSrcSet: still.srcSet, imageSizes: still.sizes, fetchPriority: 'high' });
  return (
    <html lang="en" className={gotisch.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: recovery }} />
      </head>
      <body className={text.className}>
        {/* Content waits invisibly for its entrance; without scripts it simply shows. */}
        <noscript><style>{'[style*="opacity:0"] { opacity: 1 !important; transform: none !important; }'}</style></noscript>
        <MotionRoot>
        <AnimeStage />
        <Lantern />
        <Eclipse />
        <main className="min-h-screen relative mx-auto px-6 sm:px-12 lg:max-w-[70rem] xl:max-w-[76rem] 2xl:max-w-[92rem] text-paper">
          <Navbar />
          {children}
          <ScrollToTop />
        </main>
        <Footer />
        <Secrets /> {/* last, so crawlers meet the name first and the hidden card at the end */}
        </MotionRoot>
      </body>
    </html>
  );
}
