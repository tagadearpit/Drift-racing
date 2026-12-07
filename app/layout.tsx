import type {Metadata} from 'next';
import './globals.css'; // Global styles

export const metadata: Metadata = {
  title: 'Apex Hypercar: Exotic Sports Car Simulator',
  description: 'Experience smooth precision driving in a luxury exotic sports car across a vibrant stylized open world with circuit tracks, drift plazas, stunt ramps, and realistic telemetry.',
  openGraph: {
    title: 'Apex Hypercar: Exotic Sports Car Simulator',
    description: 'Experience smooth precision driving in a luxury exotic sports car across a vibrant stylized open world with circuit tracks, drift plazas, stunt ramps, and realistic telemetry.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Apex Hypercar: Exotic Sports Car Simulator',
    description: 'Experience smooth precision driving in a luxury exotic sports car across a vibrant stylized open world with circuit tracks, drift plazas, stunt ramps, and realistic telemetry.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
