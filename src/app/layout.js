import { Manrope } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '../components/ThemeProvider';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata = {
  title: "Product Development App",
  description: "Next.js frontend powered by Tailwind CSS.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={manrope.variable}>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
