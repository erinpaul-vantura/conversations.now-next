import { clients, clientPath, homeClient } from '@/site/clients';
import type { Metadata } from 'next';
import App from '@/site/App';
import './globals.css';

export const metadata: Metadata = { metadataBase: new URL('https://www.conversations.now') };

// Only the path and background are needed before React starts.
const backgrounds = Object.fromEntries(clients.map(({ id, color }) => [clientPath(id), color]));
const homePath = homeClient ? clientPath(homeClient.id) : null;
const bootScript = `try{var d=document.documentElement,p="/"+location.pathname.split("/")[1],bg=${JSON.stringify(backgrounds)}[p];if(bg){d.style.setProperty("--vt-client-bg",bg);if(p===${JSON.stringify(homePath)})d.setAttribute("data-vt-booking-shell","")}else{d.setAttribute("data-vt-platform-shell","");var a=localStorage.getItem("vantura-appearance");if(a==="dark"||(a==="system"&&matchMedia("(prefers-color-scheme: dark)").matches)){d.setAttribute("data-vt-boot-dark","");var t=document.querySelector('meta[name="theme-color"]'),c=document.querySelector('meta[name="color-scheme"]');if(t)t.content="#1E1E1E";if(c)c.content="dark"}}}catch(e){}`;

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
