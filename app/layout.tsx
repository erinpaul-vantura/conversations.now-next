import type { Metadata } from 'next';
import App from '@/site/App';
import './globals.css';

export const metadata: Metadata = { metadataBase: new URL('https://www.conversations.now') };

// Runs before first paint. The booking home starts navy. Platform pages (directory, /about, ...) start
// white, or dark when the saved appearance asks for it; Live Wide pages keep the brown boot canvas.
const bootScript = `try{var d=document.documentElement,p=location.pathname;if(p==="/")d.setAttribute("data-vt-booking-shell","");else if(p!=="/live-wide"&&p.indexOf("/live-wide/")!==0){d.setAttribute("data-vt-platform-shell","");var a=localStorage.getItem("vantura-appearance");if(a==="dark"||(a==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)){d.setAttribute("data-vt-boot-dark","");var t=document.querySelector('meta[name="theme-color"]'),c=document.querySelector('meta[name="color-scheme"]');if(t)t.content="#1E1E1E";if(c)c.content="dark"}}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // The boot script sets data attributes on <html> before hydration.
    <html suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        <div id="app"><App /></div>
        {children}
      </body>
    </html>
  );
}
