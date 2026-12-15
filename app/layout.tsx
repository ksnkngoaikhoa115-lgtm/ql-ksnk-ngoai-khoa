import './globals.css';
import './report-responsive.css';
import './task.css';
import './login.css';
import '@fontsource-variable/inter/index.css';
import './studio.css';
import type { Metadata, Viewport } from 'next';
export const viewport: Viewport={width:'device-width',initialScale:1,userScalable:true};
export const metadata: Metadata={title:'QL KSNK Ngoại Khoa',description:'Quản lý KSNK Ngoại Khoa'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="vi"><body>{children}</body></html>}
