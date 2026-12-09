import './styles.css';
import siteConfig from '../site.config';

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: `${siteConfig.businessName} | Fresh Milk & Dairy Products`,
  description: siteConfig.tagline,
  formatDetection: { telephone: false }, // phones would turn the plain-text numbers into call links
  openGraph: {
    title: siteConfig.businessName,
    description: siteConfig.tagline,
    type: 'website',
    images: [{ url: '/logo.webp', width: 760, height: 615, alt: siteConfig.businessName }],
  },
};

export const viewport = { themeColor: '#0d3318' };

// Runs before first paint: .js gates the splash; .intro-off skips it (already seen this session, reduced motion,
// storage blocked) and doubles as the failsafe that clears the splash if the app never hydrates.
const introScript = `(function(){var d=document.documentElement;d.classList.add('js');try{if(sessionStorage.getItem('svd-splash')||matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('intro-off')}catch(e){d.classList.add('intro-off')}setTimeout(function(){d.classList.add('intro-off')},8000)})()`;

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: siteConfig.businessName,
  description: siteConfig.tagline,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        <link rel="preload" as="image" href="/logo.webp" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Playfair+Display:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
