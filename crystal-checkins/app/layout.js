import './globals.css';

export const metadata = { title: 'Crystal Group Check-ins', description: 'Monthly performance check-ins' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
