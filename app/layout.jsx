import './globals.css';

export const metadata = {
  title: 'EARTH.ETERNAL.CHRONICLES',
  description: 'Everything is connected. Not everything is seen.',
  applicationName: 'EARTH.ETERNAL.CHRONICLES',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
