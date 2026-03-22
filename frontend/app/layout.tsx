import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Meal Planner — персональный план питания',
  description: 'Сгенерируйте план питания и список покупок с ценами и ссылками',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
