import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata={title:'Rupiah | Finance Tracker',description:'Kelola keuangan pribadi'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="id"><body>{children}</body></html>}
